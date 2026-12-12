import { mkdir, readFile, rename, writeFile } from "node:fs/promises"
import { join, resolve } from "node:path"
import { setTimeout as pause } from "node:timers/promises"
import { inspectImage, MAX_BYTES, originalKey } from "./cms-media-file.mjs"

const [, , ledgerPath, auditPathArg, maxNewArg = "310"] = process.argv
const maxNew = Number(maxNewArg)
if (!ledgerPath || !auditPathArg || !Number.isSafeInteger(maxNew) || maxNew < 1 || maxNew > 310) throw Error("Usage: node scripts/news/audit-cms-media.mjs INPUT_LEDGER AUDIT_FOLDER [MAX_NEW_REQUESTS <= 310]")
const auditPath = resolve(auditPathArg)
const ledger = JSON.parse(await readFile(ledgerPath, "utf8"))
const bucketPath = join(auditPath, "objects")
const cms = "https://cms.united-studio.com"
await mkdir(bucketPath, { recursive: true, mode: 0o700 })
const indexPath = join(auditPath, "audit.json")
let audit
try { audit = JSON.parse(await readFile(indexPath,"utf8")) } catch (e) { if (e.code !== "ENOENT") throw e; audit = { schemaVersion: 1, attempts: 0, results: {} } }
const save = async () => {
  const temp = `${indexPath}.writing`
  await writeFile(temp, JSON.stringify(audit,null,2) + "\n", { mode: 0o600 })
  await rename(temp, indexPath)
}

async function readBounded(response) {
  if (Number(response.headers.get("content-length")) > MAX_BYTES) { await response.body?.cancel(); throw new Error("response too large") }
  let total = 0
  const chunks = []
  for await (const chunk of response.body) {
    total += chunk.length
    if (total > MAX_BYTES) throw Error("response too large")
    chunks.push(chunk)
  }
  return Buffer.concat(chunks,total)
}

// Prioritize publicly referenced Core records. REST absence is not publication approval.
const candidates = ledger.records.filter(r => r.restListed && Object.keys(r.coreReferences).length).sort((a,b) =>
  Math.max(...Object.values(b.coreReferences).flat()) - Math.max(...Object.values(a.coreReferences).flat()))
let requests = 0
for (const item of candidates) {
  if (requests === maxNew) break
  if (Object.hasOwn(audit.results, item.legacyPath)) continue
  const path = item.legacyPath
  const url = new URL(item.sourceUrl)
  if (url.origin !== cms || url.username || url.password || url.search || url.hash || url.pathname !== path || !/^\/wp-content\/uploads\/\d{4}\/\d{2}\/[^/]+$/.test(path) || /%(?:2f|5c|00)|\\/i.test(path)) {
    audit.results[path] = { state: "hold-unsafe-path" }; await save(); continue
  }
  requests++
  audit.attempts++
  let response, inspected, bytes
  try {
    response = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(15_000) })
    if (response.status === 429 || response.status === 503) {
      await response.body?.cancel()
      audit.lastPause = { status: response.status, path, at: new Date().toISOString() }
      await save()
      console.log(`Stopped at CMS HTTP ${response.status}; no immediate retry.`)
      break
    }
    if (response.status !== 200) {
      await response.body?.cancel()
      audit.results[path] = { state: "hold-http", status: response.status }; await save(); await pause(1400); continue
    }
    const mime = response.headers.get("content-type")?.split(";")[0]
    const cache = response.headers.get("cache-control") ?? ""
    if (!mime?.startsWith("image/") || /(?:private|no-store)/i.test(cache)) {
      await response.body?.cancel(); audit.results[path] = { state: "hold-content-type-or-private", mime, cache }; await save(); await pause(1400); continue
    }
    bytes = await readBounded(response)
    inspected = await inspectImage(bytes, mime)
    const state = inspected.metadataFlags.length ? "hold-metadata" : item.restBytes !== inspected.bytes ? "hold-inventory-size" : item.mime !== inspected.mime ? "hold-inventory-mime" : "candidate-verified"
    if (state === "candidate-verified") {
      try { await writeFile(join(bucketPath, inspected.sha256), bytes, { flag: "wx", mode: 0o600 }) } catch (e) { if (e.code !== "EEXIST") throw e }
    }
    audit.results[path] = { ...inspected, state, status: response.status, restBytes: item.restBytes, candidateKey: originalKey(inspected), checkedAt: new Date().toISOString() }
  } catch (e) {
    audit.results[path] = { state: "hold-unverified", status: response?.status ?? null, reason: String(e.message).slice(0,180) }
  }
  await save()
  if (requests % 25 === 0) console.log(`${requests} requests this run; journal saved.`)
  await pause(1400)
}
console.log(JSON.stringify({ requests, checked: Object.keys(audit.results).length, byState:Object.values(audit.results).reduce((a,r)=>(a[r.state]=(a[r.state]??0)+1,a),{}) }))
