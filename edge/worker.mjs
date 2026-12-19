import config from '../next.config.ts'
import {receive} from './contact.mjs'
export {ContactWindow} from './contact.mjs'
const rules=config.redirects()
const categories=new Set(['composition','arrangement','recording','mixing','mastering','label','licensing','corporate'])
async function missing(env,head){
 const r=await env.ASSETS.fetch('https://united-studio.com/404')
 return new Response(head?null:r.body,{status:404,headers:{'Content-Type':'text/html; charset=utf-8','X-Robots-Tag':'noindex','Cache-Control':'no-store'}})
}
export async function route(req,env){
 const url=new URL(req.url)
 const path=url.pathname
 if(path!=='/'&&path.endsWith('/')){
   url.pathname=path.replace(/\/+$/,'')||'/'
   return Response.redirect(url.href,308)
 }
 if(path==='/api/contact'){
   if(req.method!=='POST')return new Response(null,{status:405,headers:{Allow:'POST'}})
   if(req.headers.has('Origin')&&req.headers.get('Origin')!==url.origin)return new Response(null,{status:403})
   try{return await receive(req,env)}catch{return Response.json({ok:false},{status:503})}
 }
 if(!['GET','HEAD'].includes(req.method))return new Response(null,{status:405})
 for(const {source,destination,permanent} of await rules){
   const prefix=source.endsWith('/:path*')
   const match=encodeURI(prefix?source.slice(0,-7):source)
   if(path===match || (prefix&&path.startsWith(match+'/'))){
     const dest=new URL(destination,url)
     dest.search=url.search
     return Response.redirect(dest.href,permanent?308:307)
   }
 }
 if(/^\/(variant-|404$|_not-found)/.test(path)||path.endsWith('.html'))return missing(env,req.method==='HEAD')
 const page=url.searchParams.get('page')
 if(path==='/news'&&page&&page!=='1'){
   if(!/^[1-9]\d*$/.test(page)||Number(page)>Number(env.PAGES))return Response.redirect(new URL('/news',url),307)
   url.pathname='/variant-news-'+page
 }
 const category=url.searchParams.get('category')
 if(path==='/archive'&&categories.has(category))url.pathname='/variant-archive-'+category
 if(path==='/index')url.pathname='/'
 const asset=await env.ASSETS.fetch(new Request(url.href,{method:req.method}))
 return asset.status===404?missing(env,req.method==='HEAD'):asset
}
export default {fetch(req,env){
 const u=new URL(req.url)
 if(env.USI_STAGE!=='production'||u.hostname!=='united-studio.com')return new Response(null,{status:404})
 return route(req,env)
}}
