"use client"

import { useEffect, useRef } from "react"

export function CmsNewsBody({ html, className }: { html: string; className: string }) {
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const node = root.current
    if (!node) return

    function fallback(image: HTMLImageElement) {
      const original = image.dataset.cmsR2Original
      if (!original || image.currentSrc === original || (!image.srcset && image.src === original)) return
      // Only retry the permanent R2 source once.
      image.removeAttribute("srcset")
      image.removeAttribute("sizes")
      image.src = original
    }
    function onError(event: Event) {
      if (event.target instanceof HTMLImageElement) fallback(event.target)
    }
    node.addEventListener("error", onError, true)
    node.querySelectorAll<HTMLImageElement>("img[data-cms-r2-original]").forEach(image => {
      if (image.complete && image.naturalWidth === 0) fallback(image)
    })
    return () => node.removeEventListener("error", onError, true)
  }, [html])
  return <div ref={root} className={className} dangerouslySetInnerHTML={{ __html: html }} />
}
