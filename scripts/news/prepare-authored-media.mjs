import { createHash, randomUUID } from "node:crypto"
import { mkdir, mkdtemp, readFile, rename, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { AwsClient } from "aws4fetch"
import sharp from "sharp"

const root = fileURLToPath(new URL("../../", import.meta.url))
const bucket = "usi-core-media"
const publicOrigin = "https://media.united-studio.com/"
const manifestPath = "lib/news/authored-media.json"
const pngOrPhoto = new Set(["jpeg", "png", "webp"])
const hash = (buffer) => createHash("sha256").update(buffer).digest("hex")

export async function prepareMedia({ slug, slot, input, alt }) {
  if (slug === "cms" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 100) {
    throw new Error("Use a News slug of up to 100 lowercase letters, digits and hyphens.")
  }
  if (!/^(?:cover|body-[1-9][0-9]?)$/.test(slot)) {
    throw new Error("Use cover or body-1 through body-99 for the image slot.")
  }
  if (!input || !alt?.trim()) throw new Error("An image file and alternative text are required.")

  const source = sharp(input, { limitInputPixels: 64_000_000 })
  const meta = await source.metadata()
  if (!pngOrPhoto.has(meta.format) || (meta.pages ?? 1) !== 1) {
    throw new Error("Use a non-animated JPEG, PNG or WebP image.")
  }

  const isCover = slot === "cover"
  const widths = isCover ? [1600, 768, 240] : [1536, 768, 480]
  const encode = (width) => source.clone().autoOrient().resize({ width, withoutEnlargement: true })
  const prefix = "news/" + slug + "/" + slot + "-"
  const objects = []
  for (const width of [...new Set(widths.map((width) => Math.min(width, meta.autoOrient.width)))]) {
    const { data, info } = await encode(width).webp({ quality: isCover ? 85 : 88 }).toBuffer({ resolveWithObject: true })
    // Only offer a narrower file if it reduces the transferred bytes.
    if (objects.length && data.length >= objects.at(-1).data.length) continue
    const sha = hash(data)
    objects.push({
      data, sha, width: info.width, height: info.height,
      key: prefix + sha.slice(0, 24) + "-" + info.width + ".webp",
    })
  }

  const fallbackImage = encode(isCover ? 1200 : 1280)
  // Use a static JPEG for Open Graph for broad crawler compatibility.
  const { data, info } = await (isCover
    ? fallbackImage.flatten({ background: "#ffffff" }).jpeg({ quality: 85, mozjpeg: true })
    : fallbackImage.webp({ quality: 85 })
  ).toBuffer({ resolveWithObject: true })
  const [primary, ...smaller] = objects
  const src = "/news-media/authored/" + slug + "/" + slot + "-" + hash(data).slice(0, 24) + "." + (isCover ? "jpg" : "webp")
  return {
    slug, slot, objects, fallback: data,
    entry: {
      src, alt: alt.trim(), width: info.width, height: info.height,
      r2: {
        key: primary.key, width: primary.width, height: primary.height, staticFallback: true,
        variants: smaller.reverse().map(({ key, width }) => ({ key, width })),
      },
    },
  }
}

export function makeR2Uploader(env = process.env) {
  const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY } = env
  if (!/^[0-9a-f]{32}$/i.test(R2_ACCOUNT_ID ?? "") || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY) {
    throw new Error("Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY, or use --prepare and --register.")
  }
  const client = new AwsClient({
    accessKeyId: R2_ACCESS_KEY_ID,
    secretAccessKey: R2_SECRET_ACCESS_KEY,
    service: "s3", region: "auto", retries: 1,
  })
  return async (object) => {
    const match = /^news\/([a-z0-9]+(?:-[a-z0-9]+)*)\/(?:cover|body-[1-9][0-9]?)-([a-f0-9]{24})-([1-9][0-9]*)\.webp$/.exec(object.key)
    if (!match || match[1] === "cms" || match[1].length > 100 ||
        !Buffer.isBuffer(object.data) || hash(object.data).slice(0, 24) !== match[2] ||
        Number(match[3]) !== object.width) {
      throw new Error("Invalid authored NEWS key or content hash")
    }
    let response
    try {
      response = await client.fetch("https://" + R2_ACCOUNT_ID + ".r2.cloudflarestorage.com/" + bucket + "/" + object.key, {
        method: "PUT",
        headers: {
          "Content-Type": "image/webp",
          "Cache-Control": "public, max-age=31536000, immutable",
          "If-None-Match": "*",
        },
        body: object.data,
        redirect: "error",
        signal: AbortSignal.timeout(30_000),
      })
    } catch {
      throw new Error("Could not reach the R2 upload endpoint for " + object.key + ".")
    }
    await response.body?.cancel()
    // A 412 means the key already exists. Public byte verification still has to pass.
    if (!response.ok && response.status !== 412) {
      throw new Error("R2 upload returned HTTP " + response.status + " for " + object.key + ".")
    }
  }
}

async function verifyObjects(objects, fetchImage) {
  for (const object of objects) {
    const response = await fetchImage(publicOrigin + object.key, {
      redirect: "error",
      signal: AbortSignal.timeout(20_000),
    }).catch(() => {
      throw new Error("Could not verify public delivery for " + object.key + ".")
    })
    if (response.status !== 200 || response.headers.get("content-type")?.split(";")[0] !== "image/webp") {
      await response.body?.cancel()
      throw new Error("Expected public HTTP 200 and image/webp for " + object.key + " (received HTTP " + response.status + ").")
    }
    if (hash(Buffer.from(await response.arrayBuffer())) !== object.sha) {
      throw new Error("Public bytes do not match the generated image for " + object.key + ".")
    }
  }
}

export async function registerMedia(media, { upload, fetchImage = fetch, projectRoot = root } = {}) {
  // Do not GET missing public keys before uploads; the CDN can cache a 404.
  if (upload) {
    for (const object of media.objects) await upload(object)
  }
  await verifyObjects(media.objects, fetchImage)

  const manifest = join(projectRoot, manifestPath)
  const data = JSON.parse(await readFile(manifest, "utf8"))
  const current = Object.hasOwn(data, media.slug) ? data[media.slug] : {}
  const fallback = join(projectRoot, "public", media.entry.src.slice(1))
  await mkdir(dirname(fallback), { recursive: true })
  try {
    await writeFile(fallback, media.fallback, { flag: "wx" })
  } catch (error) {
    if (error.code !== "EEXIST" || !media.fallback.equals(await readFile(fallback))) throw error
  }
  const updated = JSON.stringify({ ...data, [media.slug]: { ...current, [media.slot]: media.entry } }, null, 2) + "\n"
  const pendingManifest = manifest + "." + randomUUID() + ".tmp"
  await writeFile(pendingManifest, updated, { flag: "wx" })
  await rename(pendingManifest, manifest)
}

async function main(args) {
  const [slug, slot, input, alt, flag] = args
  if (args.length < 4 || args.length > 5 || (flag && !["--prepare", "--register"].includes(flag))) {
    throw new Error('Usage: pnpm news:media <slug> <cover|body-1> <image-file> "<alt text>" [--prepare|--register]')
  }
  const upload = flag ? undefined : makeR2Uploader()
  const media = await prepareMedia({ slug, slot, input, alt })
  if (flag === "--prepare") {
    const directory = await mkdtemp(join(tmpdir(), "usi-news-media-"))
    for (const { key, data } of media.objects) {
      const file = join(directory, key)
      await mkdir(dirname(file), { recursive: true })
      await writeFile(file, data, { flag: "wx" })
      console.log(key)
    }
    console.log("Generated files in " + directory + ". Upload with the listed keys, then rerun with --register.")
    return
  }
  await registerMedia(media, { upload })
  console.log("Verified R2 delivery for " + slug + "/" + slot + ". Updated " + manifestPath + " and " + media.entry.src + ".")
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(error.message)
    process.exitCode = 1
  })
}
