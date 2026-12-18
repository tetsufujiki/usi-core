import { DurableObject } from 'cloudflare:workers'
import { POST } from './contact.ts'
import config from '../next.config.ts'
const rules=config.redirects()
export class ContactWindow extends DurableObject {
  async limited(){
    return this.ctx.blockConcurrencyWhile(async()=>{
      const now=Date.now()
      const times=(await this.ctx.storage.get("times")||[]).filter(t=>now-t<600000)
      if(times.length>=3)return true
      await this.ctx.storage.setAlarm(now+600000)
      await this.ctx.storage.put("times",[...times,now])
      return false
    })
  }
  async alarm(){
    const times=await this.ctx.storage.get("times")
    if(times?.length && times.at(-1)+600000>Date.now())await this.ctx.storage.setAlarm(times.at(-1)+600000)
    else await this.ctx.storage.delete("times")
  }
}
const denied=(step="missing")=>new Response(null,{status:404,headers:{'x-step':step,'Cache-Control':'no-store','X-Robots-Tag':'noindex'}})
const handler = {async fetch(req,env){
 if(env.USI_STAGE!=='validation'||!(Date.now()<Number(env.EXPIRES)))return denied('stage')
 const auth=req.headers.get('authorization')
 if(!auth?.startsWith('Bearer '))return denied()
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(auth.slice(7)))
 if([...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,'0')).join('')!==env.DIGEST)return denied('auth')

 const url=new URL(req.url)
 const path=url.pathname
 if(path!=='/'&&path.endsWith('/')){
   url.pathname=path.replace(/\/+$/,'')||'/'
   return Response.redirect(url.href,308)
 }
 for(const {source,destination,permanent} of await rules){
   const prefix=source.endsWith('/:path*')
   const match=encodeURI(prefix?source.slice(0,-7):source)
   if(path===match || (prefix&&path.startsWith(match+'/'))){
     const dest=new URL(destination,url)
     dest.search=url.search
     return Response.redirect(dest.href,permanent?308:307)
   }
 }
 let label='none', response
 if(path==='/api/contact'){
  if(req.method!=='POST')return denied()
  const mock=async (endpoint,init)=>{
    if(init.redirect!=='manual')throw Error()
    if(endpoint==='https://challenges.cloudflare.com/turnstile/v0/siteverify')return Response.json({success:init.body.get('response')==='synthetic',hostname:'united-studio.com',action:'contact'})
    if(endpoint!=='https://api.resend.com/emails')throw Error()
    label=JSON.parse(init.body).subject.startsWith('【営業疑い・要確認】')?'sales':'normal'
    return Response.json({id:'mock'})
  }
  const ip=req.headers.get('CF-Connecting-IP')
  if(!ip)return denied()
  const identity=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ip)))).join('-')
  response=await POST(req,{TURNSTILE_SECRET_KEY:'mock',CONTACT_FROM_EMAIL:'test@example.test',CONTACT_TO_EMAIL:'admin@example.test',RESEND_API_KEY:'mock'},mock,()=>env.WINDOW.get(env.WINDOW.idFromName(env.DIGEST+':'+identity)).limited())
 }else{
  if(path.startsWith('/variant-'))return denied()
  const page=url.searchParams.get('page')
  if(path==='/news'&&page&&page!=='1'){
    if(!/^[1-9]\d*$/.test(page)||Number(page)>Number(env.PAGES))return Response.redirect(new URL('/news',url),307)
    url.pathname='/variant-news-'+page
  }
  const cat=url.searchParams.get('category')
  if(path==='/archive'&&['composition','arrangement','recording','mixing','mastering','label','licensing','corporate'].includes(cat))url.pathname='/variant-archive-'+cat
  response=await env.ASSETS.fetch(new Request(url.href,{method:'GET'}))
 }
 const res=new Response(response.body,response)
 res.headers.set('X-Robots-Tag','noindex')
 res.headers.set('Cache-Control','private,no-store')
 res.headers.set('X-Mock',label)
 res.headers.set("Content-Security-Policy","default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://media.united-studio.com; form-action 'none'")
 return res
}}
export default handler
