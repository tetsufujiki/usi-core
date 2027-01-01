"use client"

import { useCallback, useState, type ImgHTMLAttributes, type ReactElement } from "react"
import { preload } from "react-dom"
import type { NewsR2Image as R2Asset } from "@/lib/news/types"

const mediaOrigin = "https://media.united-studio.com/"
const assetUrl = (key: string) => mediaOrigin + key.split("/").map(encodeURIComponent).join("/")

type Props = Pick<ImgHTMLAttributes<HTMLImageElement>, "alt" | "className"> & {
  asset: R2Asset
  sizes: string
  priority?: boolean
  fallback: string | ReactElement
}

export function NewsR2Image({ asset, sizes, priority, fallback, ...props }: Props) {
  const [failed, setFailed] = useState(false)
  // Handle an error that completed before hydration as well as later failures.
  const imageRef = useCallback((image: HTMLImageElement | null) => {
    if (image?.complete && !image.naturalWidth) setFailed(true)
  }, [])
  // Passing an eager <img> through the server boundary preloads it even
  // when R2 succeeds. Only construct the native fallback after an error.
  if (failed) return typeof fallback === "string" ? (
    <img
      {...props}
      src={fallback}
      width={asset.width}
      height={asset.height}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
    />
  ) : fallback

  const src = assetUrl(asset.key)
  const srcSet = [...(asset.variants ?? []), asset]
    .map(({ key, width }) => `${assetUrl(key)} ${width}w`)
    .join(", ")
  if (priority) {
    preload(src, { as: "image", imageSrcSet: srcSet, imageSizes: sizes, fetchPriority: "high" })
  }

  return (
    <img
      {...props}
      ref={imageRef}
      sizes={sizes}
      srcSet={srcSet}
      src={src}
      width={asset.width}
      height={asset.height}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
      onError={() => setFailed(true)}
    />
  )
}
