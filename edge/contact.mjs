import {DurableObject} from 'cloudflare:workers'
import {handleContact} from '../lib/core-contact.ts'
export class ContactWindow extends DurableObject {
  async limited(){
    return this.ctx.blockConcurrencyWhile(async()=>{
      const now=Date.now()
      const active=(await this.ctx.storage.get('times')||[]).filter(t=>t>now-600000)
      if(active.length>=3)return true
      await this.ctx.storage.setAlarm(now+600000)
      await this.ctx.storage.put('times',[...active,now])
      return false
    })
  }
  async alarm(){
    const last=(await this.ctx.storage.get('times'))?.at(-1)
    if(last && last+600000>Date.now()) await this.ctx.storage.setAlarm(last+600000)
    else await this.ctx.storage.delete('times')
  }
}
export async function receive(req,env,transport=fetch,host='united-studio.com'){
 const ip=req.headers.get('CF-Connecting-IP')
 if(!ip||!env.WINDOW)return Response.json({ok:false},{status:503})
 const key=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ip))
 const id=env.WINDOW.idFromName(Array.from(new Uint8Array(key)).join('-'))
 return handleContact(req,env,transport,ip,()=>env.WINDOW.get(id).limited(),host)
}
