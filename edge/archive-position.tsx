"use client"
import { useLayoutEffect } from "react"

// Static category pages must retain the existing scroll={false} behavior.
export function ArchivePosition(){
  useLayoutEffect(()=>{
    const key='usi.archive.transition'
    try{
      const last=sessionStorage.getItem(key)
      sessionStorage.removeItem(key)
      if(last){
        const {href,y,at}=JSON.parse(last)
        if(location.href===href && Date.now()-at<15000)window.scrollTo({top:y,behavior:"instant"})
      }
    }catch{}
    function save(e:MouseEvent){
      if(e.defaultPrevented||e.button||e.ctrlKey||e.shiftKey||e.metaKey||e.altKey)return
      const a=e.target instanceof Element?e.target.closest('a'):null
      if(!a||a.target||a.origin!==location.origin||a.pathname!=='/archive')return
      try{sessionStorage.setItem(key,JSON.stringify({href:a.href,y:window.scrollY,at:Date.now()}))}catch{}
    }
    document.addEventListener('click',save)
    return ()=>document.removeEventListener('click',save)
  },[])
  return null
}
