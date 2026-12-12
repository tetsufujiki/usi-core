import { createHash } from "node:crypto"
import sharp from "sharp"

export const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex")
export const MAX_BYTES = 20 * 1024 * 1024
export const MAX_PIXELS = 32_000_000
const mimeFor = { jpeg: "image/jpeg", png: "image/png", webp: "image/webp" }
const extensionFor = { jpeg: "jpg", png: "png", webp: "webp" }

function jpegMetadata(buffer) {
  const flags = new Set()
  let pos = 2, scanning = false
  while (pos < buffer.length) {
    if (scanning) {
      pos = buffer.indexOf(0xff, pos)
      if (pos === -1) throw Error("No JPEG end marker")
    }
    if (buffer[pos++] !== 0xff) throw Error("Invalid JPEG marker")
    while (buffer[pos] === 0xff) pos++
    const marker = buffer[pos++]
    if (scanning && (marker === 0 || (marker >= 0xd0 && marker <= 0xd7))) continue
    if (marker === 0xd9) {
      if (pos !== buffer.length) flags.add("jpeg-trailing-data")
      return [...flags]
    }
    scanning = false
    if (pos + 2 > buffer.length) throw Error("Invalid JPEG segment")
    const size = buffer.readUInt16BE(pos), data = buffer.subarray(pos + 2, pos + size)
    if (size < 2 || pos + size > buffer.length) throw Error("Invalid JPEG segment length")
    if (marker === 0xfe) flags.add("jpeg-comment")
    else if (marker >= 0xe0 && marker <= 0xef) {
      const plainJfif = marker === 0xe0 && data.length === 14 && data.toString("ascii", 0, 5) === "JFIF\u0000" && data[12] === 0 && data[13] === 0
      const adobeColorTransform = marker === 0xee && data.length === 12 && data.toString("ascii", 0, 5) === "Adobe"
      if (!plainJfif && !adobeColorTransform) flags.add(`jpeg-app${marker - 0xe0}`)
    }
    if (marker === 0xda) scanning = true
    pos += size
  }
  throw Error("No JPEG end marker")
}

function containerMetadata(buffer, format) {
  if (format === "jpeg") return jpegMetadata(buffer)
  const png = format === "png"
  const safe = new Set(png ? ["IHDR", "IDAT", "IEND", "sRGB", "gAMA", "cHRM", "sBIT", "pHYs", "PLTE", "tRNS"] : ["VP8 ", "VP8L", "VP8X", "ALPH"])
  const flags = new Set()
  let p = png ? 8 : 12, ended = !png
  if (!png && buffer.readUInt32LE(4) + 8 !== buffer.length) flags.add("webp-trailing-or-invalid-length")
  while (p + (png ? 12 : 8) <= buffer.length) {
    const kind = buffer.toString("ascii", p + (png ? 4 : 0), p + (png ? 8 : 4))
    const size = png ? buffer.readUInt32BE(p) : buffer.readUInt32LE(p + 4)
    if (!safe.has(kind)) flags.add(kind === "caBX" ? "c2pa" : `chunk-${kind.trim()}`)
    p += (png ? 12 : 8) + size + (!png && size % 2 ? 1 : 0)
    if (png && kind === "IEND") { ended = true; break }
  }
  if (!ended || p !== buffer.length) flags.add("image-trailing-or-invalid-length")
  return [...flags]
}

export async function inspectImage(bytes, servedMime) {
  const reader = sharp(bytes, { limitInputPixels: MAX_PIXELS, failOn: "warning" })
  const info = await reader.metadata()
  const mime = mimeFor[info.format]
  if (!mime || servedMime !== mime || (info.pages ?? 1) !== 1) throw new Error("Unsupported MIME, mismatched format or animation")
  await reader.stats() // Fully decode; metadata alone also succeeds for damaged files.
  const metadataFlags = new Set(containerMetadata(bytes, info.format))
  for (const field of ["exif", "iptc", "xmp", "icc", "comments"]) if (info[field]?.length) metadataFlags.add(field)
  if (info.orientation && info.orientation !== 1) metadataFlags.add("orientation")
  return { sha256: sha256(bytes), bytes: bytes.length, mime, format: info.format, width: info.autoOrient.width, height: info.autoOrient.height, hasAlpha: info.hasAlpha, metadataFlags: [...metadataFlags].sort() }
}

export function originalKey(record) {
  if (!/^[a-f0-9]{64}$/.test(record.sha256) || !extensionFor[record.format]) throw new Error("Invalid source digest or format")
  return `news/cms/v1/original/${record.sha256.slice(0, 2)}/${record.sha256}.${extensionFor[record.format]}`
}

export function displayWidths(width, roles) {
  const featured = roles.includes("featured")
  const body = roles.some(role => role.startsWith("body:"))
  const displayCap = Math.min(width, featured ? 1920 : body ? 1536 : 0)
  return [...new Set([
    ...(featured ? [240, 360, 768, 1440] : []),
    ...(!featured && body ? [480, 768] : []),
    ...(displayCap ? [displayCap] : []),
  ].filter(w => w > 0 && w <= displayCap))].sort((a,b) => a-b)
}

export async function displayImages(bytes, source, roles) {
  const output = []
  for (const width of displayWidths(source.width, roles)) {
    const { data, info } = await sharp(bytes, { limitInputPixels: MAX_PIXELS }).rotate().resize({ width, withoutEnlargement: true }).webp({ quality: source.format === "png" ? 91 : 87, alphaQuality: 100, effort: 5 }).toBuffer({ resolveWithObject: true })
    // Use the original where transcoding produces no meaningful savings.
    if (data.length > source.bytes * 0.9) continue
    const sha = sha256(data)
    output.push({ data, width: info.width, height: info.height, sha256: sha, bytes: data.length, mime: "image/webp", key: `news/cms/v1/display/${sha.slice(0, 2)}/${sha}-w${info.width}.webp` })
  }
  return output
}
