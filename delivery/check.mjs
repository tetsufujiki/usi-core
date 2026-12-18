import {readFileSync,writeFileSync} from 'node:fs'
import {createHash,randomUUID} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const {out,hashes}=JSON.parse(readFileSync('work/validation.json'))
const sha=v=>createHash('sha256').update(v).digest('hex')
for(const [name,h] of Object.entries(hashes))assert.equal(sha(readFileSync(out+'/'+name)),h)
const cfg={name:'usi-core-check-c65ecac',main:'../delivery/validation.mjs',compatibility_date:'2026-08-01',
workers_dev:true,preview_urls:false,observability:{enabled:false},define:{"process.env.CONTACT_GUARD_MODE":JSON.stringify("notify")},vars:{USI_STAGE:'validation'},
assets:{directory:'../'+out,binding:'ASSETS',run_worker_first:true,not_found_handling:'404-page'},
durable_objects:{bindings:[{name:'WINDOW',class_name:'ContactWindow'}]},migrations:[{tag:'window-v1',new_sqlite_classes:['ContactWindow']}]}
writeFileSync('work/check.jsonc',JSON.stringify(cfg))
const token=randomUUID()
execFileSync(process.execPath,[process.argv[2],'deploy','-c','work/check.jsonc','--var','DIGEST:'+sha(token),'--var','EXPIRES:'+(Date.now()+900000)],{stdio:'inherit',env:{...process.env,WRANGLER_SEND_METRICS:'false'}})
const url='https://'+cfg.name+'.tetsuf.workers.dev'
const probe=randomUUID()
const once=(p,body)=>fetch(url+p+(p.includes('?')?'&':'?')+'check='+probe,{method:body?'POST':'GET',redirect:'manual',signal:AbortSignal.timeout(12000),headers:{Authorization:'Bearer '+token,'Content-Type':'application/json',Origin:url},body:body&&JSON.stringify(body)})
const req=async(p,body)=>{
 for(let i=0;i<30;i++){
 const r=await once(p,body)
 if(body||r.status!==404||r.headers.has('x-mock')||i===29)return r
 console.log('waiting for current version',r.headers.get('x-step'),r.headers.get('cf-ray'))
 await new Promise(done=>setTimeout(done,1100))
 }
}
for(const path of ['/','/api/contact','/sitemap.xml'])assert.equal((await fetch(url+path)).status,404)
assert.equal((await req('/')).status,200,'gate')
const pages=Object.keys(hashes).filter(n=>/^(news\/[^/]+|variant-.+|index|company|news|contact|privacy|terms|archive)\.html$|^robots.txt$|^sitemap.xml$/.test(n))
for(let i=0;i<pages.length;i+=3)await Promise.all(pages.slice(i,i+3).map(async n=>{
 const p=n==='index.html'?'/':'/'+n.replace(/\.html$/,'').replace('variant-news-','news?page=').replace('variant-archive-','archive?category=')
 let r=await req(p)
 for(let j=0;j<4&&r.status===404&&!r.headers.has("x-mock");j++){await new Promise(done=>setTimeout(done,1000));r=await req(p)}
 if(r.status!==200)console.log(p,r.status,r.headers.get("x-mock"),r.headers.get("cf-ray"))
 assert.equal(r.status,200,p)
 assert.match(r.headers.get('x-robots-tag'),/noindex/)
 const bytes=Buffer.from(await r.arrayBuffer())
 if(p==='/robots.txt')console.log('robots',bytes.toString().slice(0,220))
 assert.equal(sha(bytes),hashes[n],p)
}))
console.log('verified',pages.length)
assert.equal((await req('/missing-check')).status,404)
assert.equal((await req('/news?page=0')).status,307)
assert.equal((await req('/2026/05/24/120933')).status,308)
const body={name:'Test',email:'test@example.test',message:'Recording',formStartedAt:Date.now()-6000,turnstileToken:'synthetic'}
for(const [fields,label] of [[{turnstileToken:'invalid'},'none'],[{},'normal'],[{email:'test@masouken-partners.com'},'sales'],[{},'none']]){
 const r=await req('/api/contact',{...body,...fields})
 console.log('mock',r.status,r.headers.get('x-mock'))
 assert.equal(r.headers.get('x-mock'),label)
}
