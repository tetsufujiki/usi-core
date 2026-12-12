import { AwsClient } from "aws4fetch"
import { inspectImage, sha256 } from "./cms-media-file.mjs"

export const bucket = "usi-core-media"
export const cdn = "https://media.united-studio.com/"
export const immutableCache = "public, max-age=31536000, immutable"

const safeS3Codes = new Set([
  "AccessDenied", "AuthorizationHeaderMalformed", "BadDigest", "ExpiredToken", "IncompleteBody", "InternalError",
  "InvalidAccessKeyId", "InvalidArgument", "InvalidDigest", "InvalidRequest", "InvalidSecurity", "InvalidToken",
  "MalformedXML", "MissingContentLength", "NoSuchBucket", "NotImplemented", "ObjectLockedByBucketPolicy",
  "PreconditionFailed", "RequestTimeout", "RequestTimeTooSkewed", "SignatureDoesNotMatch", "SlowDown",
  "TokenRefreshRequired",
])

// The error XML can include credential IDs, signing material and internal details.
// Never emit, paste, or persist it. Extract only fixed public S3 error labels.
async function responseErrorCode(response) {
  const reader = response.body?.getReader()
  if (!reader) return "NoR2ErrorCode"
  const decoder = new TextDecoder()
  let snippet = "", received = 0
  try {
    while (received < 8192) {
      const { value, done } = await reader.read()
      if (done) break
      snippet += decoder.decode(value.subarray(0, 8192 - received), { stream: true })
      received += value.length
    }
  } catch { return "NoR2ErrorCode" }
  finally { await reader.cancel().catch(() => {}); reader.releaseLock() }
  const code = /<Code>\s*([A-Za-z][A-Za-z0-9]{1,63})\s*<\/Code>/.exec(snippet)?.[1]
  if (!code) return "NoR2ErrorCode"
  if (!safeS3Codes.has(code)) return "UnrecognizedR2Error"
  if (code === "InvalidArgument" && /<ArgumentName>\s*x-amz-security-token\s*<\/ArgumentName>/i.test(snippet)) return "InvalidArgument/SessionToken"
  return code
}

export function assertObjectKey(object) {
  const { key, sha256: digest, mime, width } = object
  const ext = ({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" })[mime]
  if (!/^[a-f0-9]{64}$/.test(digest) || !ext) throw Error("Invalid object digest or MIME")
  // Only these six legacy keys can be mirrored, never a user-supplied prefix.
  const slot = {
    "kokushimusou-akatsuki.jpg": ["cover", 1280],
    "kokushimusou-akatsuki-v1-240.jpg": ["cover", 240],
    "kokushimusou-akatsuki-v1-768.jpg": ["cover", 768],
    "ginken-shibu-plus-2026.jpg": ["body-1", 1420],
    "ginken-shibu-plus-2026-v1-480.jpg": ["body-1", 480],
    "ginken-shibu-plus-2026-v1-768.jpg": ["body-1", 768],
  }[object.legacyRoot]
  if (Array.isArray(slot) && slot[1] === width && ext === "jpg" &&
      key === `news/kokushimusou-akatsuki-budokan/${slot[0]}-${digest}-${width}.jpg`) return
  const original = `news/cms/v1/original/${digest.slice(0, 2)}/${digest}.${ext}`
  const display = `news/cms/v1/display/${digest.slice(0, 2)}/${digest}-w${width}.webp`
  if (key !== original && !(mime === "image/webp" && Number.isSafeInteger(width) && width > 0 && key === display)) throw Error("Invalid permanent R2 key")
}

export function authenticatedFetch(env = process.env) {
  const R2_ACCOUNT_ID = env.R2_ACCOUNT_ID?.trim()
  const R2_ACCESS_KEY_ID = env.R2_ACCESS_KEY_ID?.trim()
  const R2_SECRET_ACCESS_KEY = env.R2_SECRET_ACCESS_KEY?.trim()
  const R2_SESSION_TOKEN = env.R2_SESSION_TOKEN?.trim()
  if (!/^[a-f0-9]{32}$/i.test(R2_ACCOUNT_ID ?? "") || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY) {
    throw Error("Missing scoped R2 S3 credentials; no upload attempted")
  }
  if (!R2_SESSION_TOKEN && (!/^[a-f0-9]{32}$/i.test(R2_ACCESS_KEY_ID) || !/^[a-f0-9]{64}$/i.test(R2_SECRET_ACCESS_KEY))) {
    throw Error("R2 S3 credential format invalid: use Access Key ID and Secret Access Key, not the API token Value")
  }
  const client = new AwsClient({ accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY, sessionToken: R2_SESSION_TOKEN || undefined, region: "auto", service: "s3", retries: 0 })
  return (key, { query, ...options }) => {
    const url = new URL(`https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${bucket}${key ? "/" + key : ""}`)
    if (query) url.search = new URLSearchParams(query).toString()
    return client.fetch(url.toString(), { ...options, redirect:"error", signal: AbortSignal.timeout(25_000) })
  }
}

export async function verifyBucketAccess(s3) {
  const response = await s3("", { method: "GET", query: { "list-type": "2", "max-keys": "1", prefix: "news/cms/v1/" } })
  if (response.status !== 200) throw Error(`R2 read-only preflight rejected (${response.status}, ${await responseErrorCode(response)})`)
  await response.body?.cancel()
}

export async function conditionalCreate(object, data, s3) {
  assertObjectKey(object)
  if (data.length !== object.bytes || sha256(data) !== object.sha256) throw Error(`Local bytes do not match reviewed plan: ${object.key}`)
  const put = await s3(object.key, { method: "PUT", headers: {
    "If-None-Match":"*", "Content-Type":object.mime, "Cache-Control":immutableCache,
    "Content-Length":String(data.length), "X-Amz-Content-Sha256":object.sha256,
  }, body: data })
  if (!put.ok && put.status !== 412) throw Error(`Conditional PUT rejected (${put.status}, ${await responseErrorCode(put)}): ${object.key}`)
  await put.body?.cancel()
  if (put.ok) return "created"
  const existing = await s3(object.key, { method:"GET" })
  if (!existing.ok || existing.headers.get("content-type")?.split(";")[0] !== object.mime) {
    await existing.body?.cancel()
    throw Error(`Existing key could not be validated: ${object.key}`)
  }
  if (sha256(Buffer.from(await existing.arrayBuffer())) !== object.sha256) throw Error(`Existing key has different bytes; never overwritten: ${object.key}`)
  return "reused"
}

export async function verifyPublic(object, fetcher = fetch) {
  assertObjectKey(object)
  const responses = []
  for (let round = 0; round < 2; round++) {
    const response = await fetcher(cdn + object.key, { redirect: "error", signal: AbortSignal.timeout(20_000) })
    const type = response.headers.get("content-type")?.split(";")[0]
    if (response.status !== 200 || type !== object.mime) {
      await response.body?.cancel()
      throw Error(`Invalid HTTPS object (${response.status}): ${object.key}`)
    }
    const data = Buffer.from(await response.arrayBuffer())
    if (data.length !== object.bytes || sha256(data) !== object.sha256) throw Error(`Public checksum failed: ${object.key}`)
    if (!round) {
      const decoded = await inspectImage(data, type)
      if (decoded.width !== object.width || decoded.height !== object.height) throw Error(`Public dimensions differ: ${object.key}`)
    }
    const cacheControl = response.headers.get("cache-control") ?? ""
    if (!/\bimmutable\b/i.test(cacheControl) || !/\bmax-age=31536000\b/i.test(cacheControl)) throw Error(`Unexpected Cache-Control (check the scoped CDN settings before registering): ${object.key}`)
    responses.push({ status: response.status, type, cacheControl, cache: response.headers.get("cf-cache-status"), age: response.headers.get("age"), pop: response.headers.get("cf-ray")?.split("-").at(-1) })
  }
  return responses
}
