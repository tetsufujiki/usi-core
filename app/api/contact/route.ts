import { handleContact } from "@/lib/core-contact"
export const runtime = "nodejs"

type RateLimitEntry = {
  timestamps: number[]
}

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1_000
const RATE_LIMIT_MAX_REQUESTS = 3
const globalRateLimitStore = globalThis as typeof globalThis & {
  contactRateLimitStore?: Map<string, RateLimitEntry>
}
const rateLimitStore =
  globalRateLimitStore.contactRateLimitStore ?? new Map<string, RateLimitEntry>()
globalRateLimitStore.contactRateLimitStore = rateLimitStore

function getClientIp(request: Request) {
  const forwardedFor = request.headers.get("x-forwarded-for")
  return forwardedFor?.split(",")[0]?.trim() || "unknown"
}

function isRateLimited(ip: string, now = Date.now()) {
  const cutoff = now - RATE_LIMIT_WINDOW_MS
  const existing = rateLimitStore.get(ip)?.timestamps.filter((time) => time > cutoff) ?? []

  if (existing.length >= RATE_LIMIT_MAX_REQUESTS) {
    rateLimitStore.set(ip, { timestamps: existing })
    return true
  }

  rateLimitStore.set(ip, { timestamps: [...existing, now] })

  if (rateLimitStore.size > 1_000) {
    for (const [key, entry] of rateLimitStore) {
      if (entry.timestamps.every((time) => time <= cutoff)) rateLimitStore.delete(key)
    }
  }

  return false
}

export async function POST(request: Request) {
  const ip = getClientIp(request)
  return handleContact(request, process.env, fetch, ip, async () => isRateLimited(ip))
}
