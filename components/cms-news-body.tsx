"use client"

import { useEffect, useRef } from "react"

export function CmsNewsBody({ html, className }: { html: string; className: string }) {
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const node = root.current
    if (!node) return

    function fallback(image: HTMLImageElement) {
      if (!image.dataset.cmsR2Legacy) return
      const original = image.dataset.cmsR2Original
      const legacy = image.dataset.cmsR2Legacy
      const current = image.currentSrc || image.src
      const next = original && current !== original && image.src !== original ? original : legacy
      if (current === legacy || image.src === legacy) return
      // An img srcset error does not fall back to src automatically. Drop the
      // failed candidates before retrying the immutable original or old CMS URL.
      image.removeAttribute("srcset")
      image.removeAttribute("sizes")
      image.src = next
    }
    function onError(event: Event) {
      if (event.target instanceof HTMLImageElement) fallback(event.target)
    }
    node.addEventListener("error", onError, true)
    node.querySelectorAll<HTMLImageElement>("img[data-cms-r2-legacy]").forEach(image => {
      if (image.complete && image.naturalWidth === 0) fallback(image)
    })
    return () => node.removeEventListener("error", onError, true)
  }, [html])
  return <div ref={root} className={className} dangerouslySetInnerHTML={{ __html: html }} />
}
