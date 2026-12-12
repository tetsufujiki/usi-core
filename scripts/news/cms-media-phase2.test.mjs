import assert from "node:assert/strict"
import { test } from "node:test"
import sharp from "sharp"
import { displayImages, displayWidths, inspectImage, originalKey } from "./cms-media-file.mjs"
import { assertObjectKey, authenticatedFetch, conditionalCreate, immutableCache, verifyBucketAccess, verifyPublic } from "./cms-r2-transport.mjs"

test("legacy NEWS mirrors cannot write to root, pilot, unrelated roles or other buckets", () => {
  const sha256 = "a".repeat(64)
  const key = `news/kokushimusou-akatsuki-budokan/cover-${sha256}-240.jpg`
  const object = { legacyRoot: "kokushimusou-akatsuki-v1-240.jpg", width: 240, mime: "image/jpeg", sha256, key }
  assertObjectKey(object)
  for (const bad of [object.legacyRoot, "cms-pilot/" + key, key.replace("cover", "body-1"), key.replace("news/", "works/"), key.replace("-240.", "-480.")]) {
    assert.throws(() => assertObjectKey({ ...object, key: bad }), /Invalid permanent/)
  }
  assert.throws(() => assertObjectKey({ ...object, legacyRoot: "other.jpg" }), /Invalid permanent/)
})

async function fixture() {
  const data=await sharp({create:{width:900,height:600,channels:4,background:{r:90,g:0,b:110,alpha:0.5}}}).png().toBuffer()
  const image=await inspectImage(data,"image/png")
  return {data,object:{...image,key:originalKey(image)}}
}

test("variants are role-sensitive and never upscale; transparent pixels survive",async()=>{
  assert.deepEqual(displayWidths(2400,["featured"]),[240,360,768,1440,1920])
  assert.deepEqual(displayWidths(2000,["body:img.src"]),[480,768,1536])
  assert.deepEqual(displayWidths(220,["body:img.src"]),[220])
  assert.deepEqual(displayWidths(2000,[]),[])
  const {data,object}=await fixture()
  const variants=await displayImages(data,object,["body:img.src"])
  assert.ok(variants.length)
  for(const v of variants){
    assert.equal((await sharp(v.data).metadata()).hasAlpha,true)
    assert.deepEqual((await inspectImage(v.data,"image/webp")).metadataFlags,[])
    assert.ok(v.bytes < data.length)
  }
})

test("unknown or identifying metadata blocks automatic eligibility",async()=>{
  const data=await sharp({create:{width:12,height:10,channels:3,background:"red"}}).withExif({IFD0:{Artist:"synthetic test owner"}}).jpeg().toBuffer()
  const m=await inspectImage(data,"image/jpeg")
  assert.ok(m.metadataFlags.includes("jpeg-app1"))
  assert.ok(m.metadataFlags.includes("exif"))
  await assert.rejects(inspectImage(data,"image/png"),/mismatched format/)
})

test("only conditional PUT is used, already-existing keys are hash-verified and never rewritten",async()=>{
  const {data,object}=await fixture()
  assert.throws(()=>authenticatedFetch({}),/Missing scoped R2/)
  const method=[]
  assert.equal(await conditionalCreate(object,data,async (key,options)=>{
    assert.equal(key,object.key)
    method.push(options.method)
    if(options.method==="PUT"){
      assert.equal(options.headers["If-None-Match"],"*")
      assert.equal(options.headers["Cache-Control"],immutableCache)
      assert.equal(options.headers["Content-Length"],String(data.length))
      assert.equal(options.headers["X-Amz-Content-Sha256"],object.sha256)
      return new Response(null,{status:412})
    }
    return new Response(data,{headers:{"Content-Type":object.mime}})
  }),"reused")
  assert.deepEqual(method,["PUT","GET"])
  await assert.rejects(conditionalCreate(object,data,async(key,options)=>options.method==="PUT"?new Response(null,{status:412}):new Response("not identical",{headers:{"Content-Type":object.mime}})),/different bytes/)
  await assert.rejects(conditionalCreate({...object,key:"cms-pilot/not-allowed.png"},data,()=>{throw Error("unexpected network")}),/Invalid permanent/)
})

test("a read-only bucket preflight separates authentication from writes",async()=>{
  assert.throws(()=>authenticatedFetch({R2_ACCOUNT_ID:'a'.repeat(32),R2_ACCESS_KEY_ID:'b'.repeat(32),R2_SECRET_ACCESS_KEY:'not-a-standard-secret'}),/credential format invalid/)
  await verifyBucketAccess(async(key,options)=>{
    assert.equal(key,"")
    assert.equal(options.method,"GET")
    assert.deepEqual(options.query,{"list-type":"2","max-keys":"1",prefix:"news/cms/v1/"})
    return new Response("<ListBucketResult/>")
  })
  await assert.rejects(verifyBucketAccess(async()=>new Response('<Error><Code>InvalidArgument</Code><ArgumentName>X-Amz-Security-Token</ArgumentName><Message>THIS MUST NOT BE DISPLAYED</Message></Error>',{status:400})),{
    message:'R2 read-only preflight rejected (400, InvalidArgument/SessionToken)',
  })
})

test("a rejected PUT exposes only its fixed code, never the XML or auth values",async()=>{
  const {data,object}=await fixture()
  for (const [sourceCode,expected] of [['BadDigest','BadDigest'],['privateLookingValue','UnrecognizedR2Error']]) {
    let calls=0
    await assert.rejects(conditionalCreate(object,data,async(key,options)=>{
      calls++;assert.equal(options.method,'PUT');assert.equal(options.headers['If-None-Match'],'*')
      return new Response(`<Error><Code>${sourceCode}</Code><Message>THIS MUST NOT BE DISPLAYED</Message></Error>`,{status:400})
    }),{message:`Conditional PUT rejected (400, ${expected}): ${object.key}`})
    assert.equal(calls,1)
  }
})

test("public verification requires pinned MIME, hash, dimensions and immutable response",async()=>{
  const {data,object}=await fixture()
  let count=0
  const verified=await verifyPublic(object,async (url,options)=>{
    assert.equal(url,`https://media.united-studio.com/${object.key}`)
    assert.equal(options.redirect,"error")
    return new Response(data,{headers:{"Content-Type":object.mime,"Cache-Control":immutableCache,"CF-Cache-Status":count++ ? "HIT" : "MISS"}})
  })
  assert.deepEqual(verified.map(r=>r.cache),["MISS","HIT"])
  await assert.rejects(verifyPublic(object,async()=>new Response(data,{headers:{"Content-Type":object.mime,"Cache-Control":"max-age=14400"}})),/Unexpected Cache-Control/)
})
