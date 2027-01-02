"use client"

import { useState } from "react"

// The adjacent heading identifies the work even if the provider removes its cover.
export function BookCover({ src }: { src: string }) {
  const [failed, setFailed] = useState(false)
  if (failed) return null
  return (
    <img src={src} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer"
      ref={image => { if (image?.complete && !image.naturalWidth) setFailed(true) }}
      onError={() => setFailed(true)} />
  )
}
