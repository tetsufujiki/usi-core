import { mkdir, readFile, rename, writeFile } from "node:fs/promises"
import { join, resolve } from "node:path"
import { setTimeout as pause } from "node:timers/promises"
import { inspectImage, originalKey, displayImages, sha256 } from "./cms-media-file.mjs"
import { assertObjectKey, authenticatedFetch, conditionalCreate, verifyPublic } from "./cms-r2-transport.mjs"

const [, , mode, arg1, arg2, arg3, arg4] = process.argv
const readJson = async file => JSON.parse(await readFile(file, "utf8"))
async function save(path,value) {
  const temp = `${path}.writing`
  await writeFile(temp, JSON.stringify(value, null, 2) + "\n", {mode:0o600})
  await rename(temp, path)
}

// Approvals are exact path + audited digest, not an instruction on the source site.
async function prepare(auditDir, ledgerPath, approvalPath, outputDir) {
  const [audit,ledger,approvals] = await Promise.all([readJson(join(auditDir,"audit.json")),readJson(ledgerPath),readJson(approvalPath)])
  if (approvals.version !== 1 || !Array.isArray(approvals.approved) || !approvals.approved.length || approvals.approved.length > 30) throw Error("An explicit approved batch of 1–30 source records is required")
  const records=new Map(ledger.records.map(r=>[r.legacyPath,r]))
  const objects=new Map(), assets={}
  const jobs=join(outputDir,"objects")
  await mkdir(jobs,{recursive:true,mode:0o700})
  async function stash(object,data) {
    assertObjectKey(object)
    const file=join(jobs,object.sha256)
    try { await writeFile(file,data,{flag:"wx",mode:0o600}) } catch(e) {
      if(e.code!=="EEXIST" || sha256(await readFile(file))!==object.sha256) throw e
    }
    objects.set(object.key,object)
  }
  for (const {path,digest,reviewedMetadataFlags=[]} of approvals.approved) {
    const evidence=audit.results[path], record=records.get(path)
    if (!record?.restListed || !Object.keys(record.coreReferences).length || !evidence || evidence.status!==200 || evidence.sha256!==digest || record.restBytes!==evidence.bytes || record.mime!==evidence.mime || !["candidate-verified","hold-metadata"].includes(evidence.state)) throw Error(`Source not verified for this approval: ${path}`)
    if (Object.hasOwn(assets,path)) throw Error(`Duplicate approval: ${path}`)
    const source=await readFile(join(auditDir,"objects",digest))
    const inspected=await inspectImage(source,evidence.mime)
    if(inspected.sha256!==digest || JSON.stringify(inspected.metadataFlags)!==JSON.stringify([...reviewedMetadataFlags].sort())) throw Error(`Source or metadata differs from approved review: ${path}`)
    const original={ ...inspected,key:originalKey(inspected) }
    await stash(original,source)
    const display=[]
    for (const {data,...object} of await displayImages(source,inspected,Object.keys(record.coreReferences))) {
      await stash(object,data)
      display.push(object)
    }
    assets[path]={original,display}
  }
  await save(join(outputDir,"plan.json"),{schemaVersion:1,objects:[...objects.values()],assets})
  console.log(`Prepared ${Object.keys(assets).length} paths and ${objects.size} unique objects without publishing.`)
}

async function deploy(batchDir, limit, onlySourcePath) {
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 15) throw Error("Limit each run to at most 15 new object attempts")
  const plan=await readJson(join(batchDir,"plan.json"))
  if(plan.schemaVersion!==1 || !plan.objects?.length) throw Error("No validated plan")
  let selected=plan.objects
  if(onlySourcePath!==undefined){
    if(!Object.hasOwn(plan.assets,onlySourcePath)) throw Error("Source path is not in this reviewed plan")
    const row=plan.assets[onlySourcePath]
    const keys=new Set([row.original,...row.display].map(o=>o.key))
    selected=plan.objects.filter(o=>keys.has(o.key))
    if(selected.length!==keys.size) throw Error("Source path does not match the reviewed object list")
  }
  const planHash = sha256(Buffer.from(JSON.stringify(plan)))
  const journalFile=join(batchDir,"upload-journal.json")
  const verifiedFile=join(batchDir,"verified-registry-additions.json")
  let journal
  try { journal=await readJson(journalFile) } catch(e) { if(e.code!=="ENOENT") throw e; journal={planHash,objects:{}} }
  if(journal.planHash!==planHash) throw Error("Batch plan changed; start an independent batch")
  const s3=authenticatedFetch()
  let attempted=0
  for(const object of selected){
    assertObjectKey(object)
    const seen=journal.objects[object.key]
    if(seen?.state==="verified") continue
    if(attempted>=limit) break
    attempted++
    if(seen?.state!=="written"){
      const bytes=await readFile(join(batchDir,"objects",object.sha256))
      const outcome=await conditionalCreate(object,bytes,s3)
      journal.objects[object.key]={state:"written",outcome}
      await save(journalFile,journal)
    }
    const evidence=await verifyPublic(object)
    journal.objects[object.key]={...journal.objects[object.key],state:"verified",evidence}
    await save(journalFile,journal)
    await pause(750)
  }
  const assets=Object.fromEntries(Object.entries(plan.assets).filter(([,r])=>[r.original,...r.display].every(o=>journal.objects[o.key]?.state==="verified")).map(([key,r])=>[key,{status:"verified-public",original:r.original,display:r.display}]))
  await save(verifiedFile,{schemaVersion:1,assets})
  console.log(`Verified ${Object.values(journal.objects).filter(x=>x.state==="verified").length}/${plan.objects.length}; ${Object.keys(assets).length} paths ready for a separate local registry update.`)
}

if (mode==="prepare" && arg4) await prepare(resolve(arg1),resolve(arg2),resolve(arg3),resolve(arg4))
else if(mode==="upload" && arg1) await deploy(resolve(arg1),Number(arg2 ?? 6),arg3)
else throw Error("Usage: migrate-cms-media.mjs prepare AUDIT_DIR LEDGER APPROVAL_JSON BATCH_DIR | upload BATCH_DIR MAX_ATTEMPTS [ONLY_SOURCE_PATH]")
