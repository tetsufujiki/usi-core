import assert from "node:assert/strict"
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "node:test"
import sharp from "sharp"
import { makeR2Uploader, prepareMedia, registerMedia } from "./prepare-authored-media.mjs"

const sample = new URL("../../public/news-media/kokushimusou-akatsuki.jpg", import.meta.url)
const config = { slug: "new-news", slot: "cover", input: sample.pathname, alt: "お知らせの画像" }

test("formats a responsive cover without enlarging or cropping, with a JPEG fallback", async () => {
  const media = await prepareMedia(config)
  assert.deepEqual(media.objects.map(({ width }) => width), [1280, 768, 240])
  const cover = await sharp(media.fallback).metadata()
  assert.equal(cover.format, "jpeg")
  assert.equal(cover.width, 1200)
  assert.equal(media.entry.width, cover.width)
  assert.equal(media.entry.alt, config.alt)
  assert.equal(media.entry.r2.staticFallback, true)
  assert.deepEqual(media.entry.r2.variants.map(({ width }) => width), [240, 768])
  for (const { data, key } of media.objects) {
    const image = await sharp(data).metadata()
    assert.equal(image.format, "webp")
    assert.ok(Math.abs(image.height - image.width * 720 / 1280) <= 1)
    assert.match(key, /^news\/new-news\/cover-[a-f0-9]{24}-[0-9]+\.webp$/)
  }
})

test("orients the input, keeps the whole image and does not upscale a small body image", async () => {
  const fixture = await sharp({ create: { width: 180, height: 360, channels: 3, background: "red" } })
    .jpeg().withMetadata({ orientation: 6 }).toBuffer()
  const media = await prepareMedia({ ...config, input: fixture, slot: "body-2" })
  assert.deepEqual(media.objects.map(({ width, height }) => [width, height]), [[360, 180]])
  const fallback = await sharp(media.fallback).metadata()
  assert.equal(fallback.format, "webp")
  assert.equal(fallback.exif, undefined)
  assert.equal(fallback.width, 360)
  assert.equal(fallback.height, 180)
  await assert.rejects(prepareMedia({ ...config, slug: "../existing" }), /News slug/)
  await assert.rejects(prepareMedia({ ...config, slot: "body-0" }), /image slot/)
  await assert.rejects(prepareMedia({ ...config, alt: " " }), /alternative text/)
})

test("does not register missing or mismatched images; reruns with verified bytes are safe", async (t) => {
  const projectRoot = await mkdtemp(join(tmpdir(), "usi-news-media-test-"))
  t.after(() => rm(projectRoot, { recursive: true }))
  const manifest = join(projectRoot, "lib/news/authored-media.json")
  await mkdir(join(projectRoot, "lib/news"), { recursive: true })
  await writeFile(manifest, "{}\n")

  const media = await prepareMedia(config)
  const fallback = join(projectRoot, "public", media.entry.src.slice(1))
  await assert.rejects(registerMedia(media, {
    projectRoot, fetchImage: async () => new Response(null, { status: 404 }),
  }), /HTTP 404/)
  await assert.rejects(registerMedia(media, {
    projectRoot, fetchImage: async () => new Response("wrong file", { headers: { "content-type": "image/webp" } }),
  }), /bytes do not match/)
  assert.equal(await readFile(manifest, "utf8"), "{}\n")
  await assert.rejects(readFile(fallback), { code: "ENOENT" })

  const uploaded = new Map()
  const upload = async ({ key, data }) => { uploaded.set(key, data) }
  const fetchImage = async (url) => {
    assert.equal(uploaded.size, media.objects.length)
    const data = uploaded.get(url.replace("https://media.united-studio.com/", ""))
    assert.ok(data)
    return new Response(data, { headers: { "content-type": "image/webp" } })
  }
  await registerMedia(media, { projectRoot, upload, fetchImage })
  const first = await readFile(manifest, "utf8")
  assert.deepEqual(JSON.parse(first)[config.slug].cover, media.entry)
  assert.deepEqual(await readFile(fallback), media.fallback)
  await registerMedia(media, { projectRoot, fetchImage })
  assert.equal(await readFile(manifest, "utf8"), first)
})

test("signs a create-only PUT and suppresses remote error bodies", async (t) => {
  const data = Buffer.from("fixture")
  let status = 412
  t.mock.method(globalThis, "fetch", async (request) => {
    assert.match(request.url, /r2\.cloudflarestorage\.com\/usi-core-media\/news\/new-news\//)
    assert.equal(request.method, "PUT")
    assert.equal(request.headers.get("if-none-match"), "*")
    assert.equal(request.headers.get("cache-control"), "public, max-age=31536000, immutable")
    assert.equal(request.redirect, "error")
    assert.deepEqual(Buffer.from(await request.arrayBuffer()), object.data)
    // The rejected response may contain private details. It must not be logged.
    return new Response("private error details", { status })
  })
  assert.throws(() => makeR2Uploader({}), /Set R2_ACCOUNT_ID/)
  const upload = makeR2Uploader({
    R2_ACCOUNT_ID: "1".repeat(32), R2_ACCESS_KEY_ID: "fake", R2_SECRET_ACCESS_KEY: "fake",
  })
  const { objects: [object] } = await prepareMedia(config)
  for (const key of ["image.webp", "cms-pilot/photo.webp", object.key.replace("new-news", "cms"), object.key.replace("news/", "works/")]) {
    await assert.rejects(upload({ ...object, key }), /Invalid authored/)
  }
  await assert.rejects(upload({ ...object, data }), /Invalid authored/)
  await assert.rejects(prepareMedia({ ...config, slug: "cms" }), /News slug/)
  await upload(object)
  status = 403
  await assert.rejects(upload(object), (error) => /HTTP 403/.test(error.message) && !error.message.includes("private error"))
})
