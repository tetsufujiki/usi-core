import { notificationSubject } from "@/lib/contact-guard"

type ContactPayload = {
  name?: unknown
  email?: unknown
  organization?: unknown
  message?: unknown
  website?: unknown
  formStartedAt?: unknown
  elapsedMs?: unknown
  turnstileToken?: unknown
}

type TurnstileResult = {
  success?: boolean
  hostname?: string
  action?: string
}

const MAX_REQUEST_LENGTH = 20_000
const MIN_SUBMISSION_TIME_MS = 3_000
const TURNSTILE_TIMEOUT_MS = 8_000
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function getRequiredText(value: unknown, maxLength: number) {
  if (typeof value !== "string") return null
  const text = value.trim()
  if (!text || text.length > maxLength) return null
  return text
}

function getOptionalText(value: unknown, maxLength: number) {
  if (value === undefined || value === null || value === "") return ""
  if (typeof value !== "string") return null
  const text = value.trim()
  return text.length <= maxLength ? text : null
}

export async function verifyTurnstile(token: string, secret: string, ip: string, host: string, transport: typeof fetch) {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), TURNSTILE_TIMEOUT_MS)

  try {
    const body = new FormData()
    body.set("secret", secret)
    body.set("response", token)
    if (ip !== "unknown") body.set("remoteip", ip)
    body.set("idempotency_key", crypto.randomUUID())

    const response = await transport(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST", redirect: "manual",
        body,
        signal: controller.signal,
      },
    )
    if (!response.ok) return false

    const result = (await response.json()) as TurnstileResult
    return result.success === true && result.hostname === host && result.action === "contact"
  } catch {
    return false
  } finally {
    clearTimeout(timeoutId)
  }
}

export async function handleContact(request: Request, env: Record<string,string|undefined>, transport: typeof fetch, ip: string, limited: () => Promise<boolean>, host = "united-studio.com") {
  const contentLength = Number(request.headers.get("content-length") ?? 0)
  if (contentLength > MAX_REQUEST_LENGTH) {
    return Response.json({ error: "送信内容が大きすぎます。" }, { status: 413 })
  }

  let payload: ContactPayload

  try {
    const rawBody = await request.text()
    if (rawBody.length > MAX_REQUEST_LENGTH) {
      return Response.json({ error: "送信内容が大きすぎます。" }, { status: 413 })
    }
    const parsedPayload = JSON.parse(rawBody) as unknown
    if (!parsedPayload || typeof parsedPayload !== "object" || Array.isArray(parsedPayload)) {
      return Response.json({ error: "送信内容を確認できませんでした。" }, { status: 400 })
    }
    payload = parsedPayload as ContactPayload
  } catch {
    return Response.json({ error: "送信内容を確認できませんでした。" }, { status: 400 })
  }

  const name = getRequiredText(payload.name, 100)
  const email = getRequiredText(payload.email, 254)
  const organization = getOptionalText(payload.organization, 200)
  const message = getRequiredText(payload.message, 5_000)
  const website = getOptionalText(payload.website, 500)
  const turnstileToken = getRequiredText(payload.turnstileToken, 2_048)

  if (typeof payload.website === "string" && payload.website.trim()) {
    console.info("contact blocked: honeypot")
    return Response.json({ ok: false, error: "送信できませんでした。入力内容をご確認のうえ、もう一度お試しください。" }, { status: 400 })
  }

  if (!name || !email || organization === null || !message || website === null) {
    return Response.json({ error: "入力内容を確認してください。" }, { status: 400 })
  }

  if (!emailPattern.test(email)) {
    return Response.json({ error: "メールアドレスの形式を確認してください。" }, { status: 400 })
  }

  const formStartedAt =
    typeof payload.formStartedAt === "number" && Number.isFinite(payload.formStartedAt)
      ? payload.formStartedAt
      : null
  // Use elapsed time for current clients, retaining the original check for open tabs.
  const elapsed = payload.elapsedMs === undefined ? Date.now() - (formStartedAt ?? 0) : payload.elapsedMs
  if (!formStartedAt || formStartedAt <= 0 || typeof elapsed !== "number" ||
      !Number.isFinite(elapsed) || elapsed < MIN_SUBMISSION_TIME_MS) {
    console.info("contact blocked: too-fast")
    return Response.json({ ok: false, error: "入力内容は残っています。数秒待ってからもう一度送信してください。" }, { status: 400 })
  }

  if (await limited()) {
    console.info("contact blocked: rate-limit")
    return Response.json(
      { ok: false, error: "送信が一時的に制限されています。この画面のまま10分ほど待ってから、もう一度送信してください。" },
      { status: 429, headers: { "Retry-After": "600" } },
    )
  }

  const turnstileSecret = env.TURNSTILE_SECRET_KEY
  if (!turnstileSecret) {
    console.error("Contact Turnstile environment variable is not configured")
    return Response.json(
      { error: "現在フォームを送信できません。時間をおいて再度お試しください。" },
      { status: 503 },
    )
  }

  if (!turnstileToken || !(await verifyTurnstile(turnstileToken, turnstileSecret, ip, host, transport))) {
    console.info("contact blocked: turnstile")
    return Response.json(
      { error: "認証を確認できませんでした。もう一度お試しください。" },
      { status: 400 },
    )
  }

  const apiKey = env.RESEND_API_KEY
  const to = env.CONTACT_TO_EMAIL
  const from = env.CONTACT_FROM_EMAIL

  if (!apiKey || !to || !from) {
    console.error("Contact email environment variables are not configured")
    return Response.json(
      { error: "現在メールを送信できません。時間をおいて再度お試しください。" },
      { status: 500 },
    )
  }

  try {
    const text = [
      "United Studio Webサイトからのお問い合わせ",
      "",
      `お名前: ${name}`,
      `メールアドレス: ${email}`,
      `会社名・団体名: ${organization || "未入力"}`,
      "",
      "ご相談内容:",
      message,
    ].join("\n")
    const subject = await notificationSubject({
      site: "core", email, content: [organization, message].join("\n"),
      subject: "【United Studio お問い合わせ】", text,
    })
    if (subject === null) return Response.json({ ok: false }, { status: 503 })

    const resendResponse = await transport("https://api.resend.com/emails", {
      method: "POST", redirect: "manual",
      signal: AbortSignal.timeout(10000),
      headers: {
        "Idempotency-Key": "usi-core-" + Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(turnstileToken))),v=>v.toString(16).padStart(2,"0")).join(""),
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to,
        reply_to: email,
        subject,
        text,
      }),
    })

    const receipt = resendResponse.ok ? await resendResponse.json().catch(() => null) : null
    if (typeof receipt?.id !== "string" || !receipt.id.trim()) {
      console.error("Resend contact email failed", { status: resendResponse.status })
      return Response.json(
        { error: "受付を確認できませんでした。入力内容は残っています。時間をおいてもう一度お試しください。" },
        { status: 502 },
      )
    }
  } catch {
    console.error("Resend contact email request failed")
    return Response.json(
      { error: "受付を確認できませんでした。入力内容は残っています。時間をおいてもう一度お試しください。" },
      { status: 502 },
    )
  }

  return Response.json({ ok: true })
}
