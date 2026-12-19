import {readFileSync as read,writeFileSync,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const {stage,out,hashes,pageCount}=JSON.parse(read('work/edge-production.json'))
assert(stage==='production'&&/^work\/core-[\w-]+\/out$/.test(out))
const actual=[]
for(const item of readdirSync(out,{recursive:true,withFileTypes:true})){
 if(item.isDirectory())continue
 assert(item.isFile(),item.name)
 actual.push((item.parentPath+'/'+item.name).slice(out.length+1))
}
assert.deepEqual(actual.sort(),Object.keys(hashes).sort())
for(const [file,expected] of Object.entries(hashes))assert.equal(createHash('sha256').update(read(out+'/'+file)).digest('hex'),expected,file)
const config={"name":"usi-core-static","main":"../edge/worker.mjs","compatibility_date":"2026-08-01","workers_dev":false,"preview_urls":false,"observability":{"enabled":false},"define":{"process.env.CONTACT_GUARD_MODE":"\"notify\""},"durable_objects":{"bindings":[{"name":"WINDOW","class_name":"ContactWindow"}]},"migrations":[{"tag":"core-1","new_sqlite_classes":["ContactWindow"]}]}
config.vars={PAGES:String(pageCount),USI_STAGE:stage}
config.assets={directory:'../'+out,binding:'ASSETS',run_worker_first:['/api/contact','/api/contact/','/news','/archive','/index','/variant-*','/404','/_not-found','/*.html','/*/']}
writeFileSync('work/core.jsonc',JSON.stringify(config,null,2))
console.log('verified',Object.keys(hashes).length)
