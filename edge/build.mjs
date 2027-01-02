import {readFileSync as read,writeFileSync as write,mkdirSync,cpSync,mkdtempSync,readdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const stage=process.env.USI_STAGE
assert(['production','validation'].includes(stage))
const key=stage==='production'?process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY:'1x00000000000000000000AA'
assert(stage==='validation'||/^0x[\w-]{20,}$/.test(key))
mkdirSync('work',{recursive:true})
const root=mkdtempSync('work/core-')
for(const n of ['app','components','lib','public','tsconfig.json','postcss.config.mjs','package.json'])cpSync(n,root+'/'+n,{recursive:true,filter:p=>p!=='app/api'})
const put=(p,v)=>write(root+'/'+p,v)
put('next.config.mjs','export default {output:"export",images:{unoptimized:true}}')
for(const key of ['robots','sitemap'])put('app/'+key+'.ts',read('app/'+key+'.ts','utf8')+'\nexport const dynamic="force-static"\n')
put('components/analytics-journey.tsx',read('components/analytics-journey.tsx','utf8').replace('process.env.VERCEL_ENV','process.env.USI_STAGE'))
execFileSync(process.execPath,['node_modules/typescript/bin/tsc','--module','node16','--target','es2022','--skipLibCheck','--resolveJsonModule','--esModuleInterop','--rootDir','lib','--outDir',root+'/news-count','lib/news/index.ts'],{stdio:'inherit'})
const news=await (await import('../'+root+'/news-count/news/index.js')).getNewsList()
const perPage=Number(read('app/news/page.tsx','utf8').match(/const NEWS_PER_PAGE = (\d+)/)?.[1])
assert(perPage>0&&news.length>0)
const pageCount=Math.ceil(news.length/perPage)
const anchor=s=>s.replaceAll('<Link','<a').replaceAll('</Link>','</a>').replaceAll('prefetch={false}','').replaceAll('scroll={false}','')
put('components/archive-card.tsx',anchor(read('components/archive-card.tsx','utf8')))
cpSync('edge/archive-position.tsx',root+'/components/archive-position.tsx')
for(const section of ['archive','news']){
 const orig=read('app/'+section+'/page.tsx','utf8').replaceAll('<Link','<a').replaceAll('</Link>','</a>').replaceAll('prefetch={false}','').replaceAll('scroll={false}','')
 const variants=section==='archive'?['composition','arrangement','recording','mixing','mastering','label','licensing','corporate']:Array.from({length:pageCount-1},(_,i)=>String(i+2))
 for(const v of ['',...variants]){
 const dir='app/'+(v?'variant-'+section+'-'+v:section)
 mkdirSync(root+'/'+dir,{recursive:true})
 put(dir+'/page.tsx',orig.replace('<div className="archive-page">','<div className="archive-page"><ArchivePosition />').replace('import { ArchiveIndex }', 'import { ArchivePosition } from "@/components/archive-position"\nimport { ArchiveIndex }').replaceAll('(await searchParams).page',JSON.stringify(v)).replace('const { category } = await searchParams','const category: string = '+JSON.stringify(v)))
 }
}
execFileSync(process.execPath,['node_modules/next/dist/bin/next','build',root],{stdio:'inherit',env:{...process.env,USI_STAGE:stage,NEXT_TELEMETRY_DISABLED:'1',NEXT_PUBLIC_TURNSTILE_SITE_KEY:key}})
const out=root+'/out', hashes={}
for(const f of readdirSync(out,{recursive:true,withFileTypes:true})){
 if(f.isDirectory())continue
 const p=f.parentPath+'/'+f.name, key=p.slice(out.length+1), b=read(p)
 assert(f.isFile()&&b.length<25*1024**2&&!/\.map$|(^|\/)\./.test(key),key)
 hashes[key]=createHash('sha256').update(b).digest('hex')
}
const count=Object.keys(hashes).filter(n=>/^news\/[^/]+\.html$/.test(n)).length
assert.equal(count,news.length)
for(const name of Object.keys(hashes).filter(n=>n.endsWith('.html'))){
 const h=read(out+'/'+name,'utf8')
 assert(!/\/_next\/image\?|blob\.vercel-storage\.com|cms\.united-studio\.com\/wp-content\/uploads/.test(h),name)
 if(name==='staff-analytics.html'){
   assert.deepEqual(h.match(/<script[^>]*>/gi),['<script defer src="/staff-analytics.js">'])
   assert(!/googletagmanager|google-analytics|G-PPENCNYR54|GTM-/i.test(h+read(out+'/staff-analytics.js','utf8')))
   continue
 }
 if(!name.includes('404')&&!name.includes('_not-found'))assert(h.replaceAll('\\u0026','&').includes('return '+(stage==='production')+' && current.hostname===host'),name)
}
assert(Object.keys(hashes).some(n=>n.endsWith('.js')&&read(out+'/'+n,'utf8').includes(key)))
write('work/edge-'+stage+'.json',JSON.stringify({out,hashes,pageCount,stage}))
console.log(out,count,Object.keys(hashes).length)
