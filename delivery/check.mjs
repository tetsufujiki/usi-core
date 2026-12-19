import {readFileSync,writeFileSync} from 'node:fs'
import {createHash,randomUUID} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const {out,hashes}=JSON.parse(readFileSync('work/validation.json'))
const sha=v=>createHash('sha256').update(v).digest('hex')
for(const [name,h] of Object.entries(hashes))assert.equal(sha(readFileSync(out+'/'+name)),h)
const cfg={name:'usi-core-check-c65ecac',main:'../delivery/validation.mjs',compatibility_date:'2026-08-01',
workers_dev:true,preview_urls:false,observability:{enabled:false},define:{"process.env.CONTACT_GUARD_MODE":JSON.stringify("notify")},vars:{USI_STAGE:'validation',PAGES:String(1+Object.keys(hashes).filter(n=>/^variant-news-\d+\.html$/.test(n)).length)},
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
 if(p==='/robots.txt'&&sha(bytes)!==hashes[n]){
   const expected=readFileSync(out+'/'+n)
   console.log('robots edge mismatch',sha(bytes),'original intact at end',bytes.subarray(-expected.length).equals(expected))
   process.exitCode=1
   return
 }
 assert.equal(sha(bytes),hashes[n],p)
}))
console.log('verified',pages.length)
assert.equal((await req('/missing-check')).status,404)
assert.equal((await req('/news?page=0')).status,307)
assert.equal((await req('/2026/05/24/120933')).status,308)
const redirects=JSON.parse(readFileSync('lib/news/generated/redirects.json'))
for(let i=0;i<redirects.length;i+=3)await Promise.all(redirects.slice(i,i+3).map(async({source,destination})=>{
 const r=await req(encodeURI(source))
 assert.equal(r.status,308,source)
 const dest=new URL(r.headers.get('location'))
 assert.equal(dest.pathname,new URL(destination,url).pathname)
 assert.equal(dest.searchParams.get('check'),probe)
 assert(hashes[decodeURIComponent(dest.pathname.slice(1))+'.html'])
}))
console.log('legacy routes',redirects.length)
for(const [path,dest] of [['/studio/x','https://studio.united-studio.com/studio'],['/projects',url+'/archive'],['/category/music',url+'/news'],['/news/',url+'/news'],['/portfolio/作品','https://yosakoi.united-studio.com/archive']]){
 const r=await req(path)
 assert.equal(r.status,308)
 assert.equal(r.headers.get('location'),dest+'?check='+probe)
}
const body={name:'Test',email:'test@example.test',message:'Recording',formStartedAt:Date.now()-6000,turnstileToken:'synthetic'}
for(const [fields,label] of [[{turnstileToken:'invalid'},'none'],[{},'normal'],[{email:'test@masouken-partners.com'},'sales'],[{},'none']]){
 const r=await req('/api/contact',{...body,...fields})
 console.log('mock',r.status,r.headers.get('x-mock'))
 assert.equal(r.status,fields.turnstileToken==='invalid'?400:200)
 assert.equal(r.headers.get('x-mock'),label)
}
