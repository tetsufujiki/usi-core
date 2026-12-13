import { Parser } from "htmlparser2"
import manifest from "./cms-media-manifest.json"
import type { NewsItem, NewsR2Image } from "./types"

export const CMS_MEDIA_ORIGIN = "https://media.united-studio.com/"
const CMS_ORIGIN = "https://cms.united-studio.com"
const SITE_ORIGIN = "https://united-studio.com"
export const CMS_BODY_IMAGE_SIZES = "(max-width: 799px) calc(100vw - 2rem), 768px"

type StoredAsset = { key: string; width: number; height: number; sha256: string }
type ManifestAsset = {
  status: string
  original: StoredAsset
  display: StoredAsset[]
  includeFullSize?: boolean
  sourceKind?: string
}

const assets: Record<string, ManifestAsset> = manifest.assets
if (manifest.schemaVersion !== 1) throw new Error("Unsupported CMS media manifest")

function belongsToPermanentStorage(asset: StoredAsset, display: boolean) {
  if (!asset || !/^[0-9a-f]{64}$/.test(asset.sha256)) return false
  if (![asset.width, asset.height].every(value => Number.isSafeInteger(value) && value > 0)) return false
  const base = `news/cms/v1/${display ? "display" : "original"}/${asset.sha256.slice(0, 2)}/${asset.sha256}`
  return display ? asset.key === `${base}-w${asset.width}.webp` : ["jpg", "png", "webp"].some(ext => asset.key === `${base}.${ext}`)
}

export function cmsImagePath(src?: string): string | undefined {
  if (!src) return
  try {
    let url = new URL(src, SITE_ORIGIN)
    if (url.origin === SITE_ORIGIN && url.pathname === "/_next/image") {
      url = new URL(url.searchParams.get("url") ?? "")
    }
    if (url.origin !== CMS_ORIGIN || url.username || url.password || url.search || url.hash) return
    if (!/^\/wp-content\/uploads\/\d{4}\/\d{2}\/[^/]+$/.test(url.pathname) || /%(?:2f|5c|00)|\\/i.test(url.pathname)) return
    return url.pathname
  } catch { return }
}

function lookup(src?: string): ManifestAsset | undefined {
  const path = cmsImagePath(src)
  if (!path || !Object.hasOwn(assets, path)) return
  const record = assets[path]
  if (record.status !== "verified-public" || !belongsToPermanentStorage(record.original, false) || !Array.isArray(record.display) || !record.display.every(image => belongsToPermanentStorage(image, true))) return
  return record
}

function bestDisplay(record: ManifestAsset) {
  const entries = [...new Map(record.display.map(asset => [asset.width, asset])).values()].sort((a, b) => a.width - b.width)
  // When a full-size WebP was larger than the source, keep the original as
  // the largest candidate instead of stretching a thumbnail on larger screens.
  if (record.includeFullSize && (entries.at(-1)?.width ?? 0) < record.original.width) {
    entries.push(record.original)
  }
  return { primary: entries.at(-1) ?? record.original, variants: entries.slice(0, -1) }
}

export function migrateCmsFeaturedImage(image: NewsItem["featuredImage"]): NewsItem["featuredImage"] {
  if (!image || image.r2) return image
  const record = lookup(image.src)
  if (!record) return image
  const { primary, variants } = bestDisplay(record)
  const r2: NewsR2Image = { key: primary.key, width: primary.width, height: primary.height, variants, staticFallback: true }
  return {
    ...image,
    src: CMS_MEDIA_ORIGIN + record.original.key,
    width: record.original.width,
    height: record.original.height,
    publishedSrc: CMS_MEDIA_ORIGIN + record.original.key,
    r2,
  }
}

const escapeAttribute = (s: string) => s.replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;").replace(/>/g,"&gt;")
const serialize = (name: string, attrs: Record<string, string>) => `<${name} ${Object.entries(attrs).map(([key, value]) => `${key}="${escapeAttribute(value)}"`).join(" ")}>`

export function migrateCmsBody(html: string): { html: string; hasMigratedImages: boolean } {
  if (!html || !Object.keys(assets).length) return { html, hasMigratedImages: false }
  const edits: { start: number; end: number; tag: string }[] = []
  let pictures = 0, hasMigratedImages = false
  const parser = new Parser({
    onopentag(tag, attrs, implied) {
      if (implied) return
      if (tag === "picture") pictures++
      let updated: Record<string, string> | undefined
      if (tag === "img" && pictures === 0) {
        const path = cmsImagePath(attrs.src)
        const record = path && lookup(attrs.src)
        if (record) {
          const { primary, variants } = bestDisplay(record)
          // Keep authored rendered dimensions if present. Record dimensions are
          // source dimensions, and some WordPress inline images are deliberately small.
          const width = Number(attrs.width)
          const sizes = Number.isSafeInteger(width) && width > 0 && width < 768
            ? `(max-width: ${width + 32}px) calc(100vw - 2rem), ${width}px`
            : CMS_BODY_IMAGE_SIZES
          updated = {
            ...attrs,
            src: CMS_MEDIA_ORIGIN + ([...variants, primary].find(asset => asset.width >= 768)?.key ?? primary.key),
            srcset: [...variants, primary].map(asset => `${CMS_MEDIA_ORIGIN}${asset.key} ${asset.width}w`).join(", "),
            sizes,
            width: attrs.width || String(record.original.width),
            height: attrs.height || String(record.original.height),
            loading: attrs.loading || "lazy",
            decoding: attrs.decoding || "async",
            "data-cms-r2-original": CMS_MEDIA_ORIGIN + record.original.key,
            ...(record.sourceKind === "recovered-size" && record.original.width === 350
              ? { style: "max-width:min(100%,350px)" } : {}),
          }
          hasMigratedImages = true
        }
      } else if (tag === "a") {
        const record = lookup(attrs.href)
        if (record) updated = { ...attrs, href: CMS_MEDIA_ORIGIN + record.original.key }
      }
      if (updated) edits.push({ start: parser.startIndex, end: parser.endIndex + 1, tag: serialize(tag, updated) })
    },
    onclosetag(tag) { if (tag === "picture") pictures = Math.max(0, pictures - 1) },
  })
  parser.end(html)
  // Process from the end to preserve all bytes, tags and scripts outside selected
  // start tags. Future picture art-direction is kept unchanged until audited.
  for (const { start, end, tag } of edits.reverse()) html = html.slice(0, start) + tag + html.slice(end)
  return { html, hasMigratedImages }
}
