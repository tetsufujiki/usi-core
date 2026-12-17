// Source of truth: usi-core/lib/contact-guard.ts. Server routes only.
const blockedDomains = ["masouken-partners.com"]
const reviewAt = 4
const highAt = 8

// One score per rule, regardless of repetition. Do not match inside URLs.
const offers = [
  ["ma", /m(?:&(?:amp;)?|and|アンド)a仲介/],
  ["success-fee", /完全成功報酬/],
  ["succession", /事業承継/],
  ["valuation", /企業価値算定/],
  ["capital", /資本提携/],
  ["acquisition", /会社売却|買収候補/],
  ["sales-agency", /営業代行|テレアポ代行/],
  ["leads", /リード獲得/],
  ["seo", /seo対策(?:の)?ご?提案/],
  ["marketing", /集客支援(?:の)?ご?提案/],
  ["ads", /広告運用代行/],
  ["subsidy", /補助金申請代行/],
  ["assessment", /無料(?:診断|査定)/],
  ["meeting", /商談のご案内/],
  ["backlink", /相互リンク|バックリンク|被リンク|リンク掲載/],
] as const

const optOut = /配信(?:停止|解除)(?:は?こちら|をご希望|の手続き|についてはこちら)|今後の?ご?(?:案内|連絡)(?:が|は)?ご?不要な場合|メール配信の?解除|unsubscribe|オプトアウト/
const template = /突然のご連絡失礼|貴社のホームページを拝見|貴社のウェブサイトを拝見|代表者様|経営者様|一斉送信|一斉配信|複数の企業様|送信専用/
const callToAction = /ご提案させて|ご紹介させて|お時間をいただけ|ご面談|無料相談はこちら|ご興味がござい|日程調整(?:url|リンク|はこちら)/
const externalForm = /(?:forms\.gle|docs\.google\.com\/forms|forms\.office\.com|form\.run|typeform\.com)(?:[/?#]|$)|(?:google|グーグル|下記|以下|外部)(?:の)?フォーム/
const separator = /[\s\p{Cf}\uFE0F]/gu
const link = /(?:https?:\/\/|www\.)[a-z0-9.-]+(?::\d+)?(?:[/?#][a-z0-9_~%./?&#+=:@-]*)?/gi

function blocked(email: string) {
  const host = email.slice(email.lastIndexOf("@") + 1).normalize("NFKC").toLowerCase()
    .replace(/[。｡]/g, ".").replace(/\.$/, "")
  return host.length <= 253 &&
    host.split(".").every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)) &&
    blockedDomains.some(domain => host === domain || host.endsWith("." + domain))
}

export function classifyContact(email: string, content: string) {
  const normalized = content.normalize("NFKC").toLowerCase().replace(/[\p{Cf}]/gu, "")
  const urls = normalized.match(link) ?? []
  const body = normalized.replace(link, " ").replace(separator, "")
  const rules: string[] = []
  let score = 0
  function add(id: string, points: number) {
    rules.push(id)
    score += points
  }

  const denied = blocked(email)
  if (denied) add("sender-domain", highAt)
  const opt = optOut.test(body)
  if (opt) add("opt-out", 6)
  const matched = offers.filter(([, pattern]) => pattern.test(body))
  for (const [id] of matched) add(id, 4)

  const external = new Set(urls.filter(url =>
    !/^(?:https?:\/\/)?(?:[a-z0-9-]+\.)*united-studio\.com(?:[/:?#]|$)/.test(url)))
  const form = externalForm.test(normalized.replace(separator, ""))
  const schedule = external.size > 0 && /日程調整|面談予約|商談予約/.test(body)
  if (schedule) add("schedule", 4)
  if (form) add("form", 2)
  if (external.size >= 2) add("links", 1)
  if (template.test(body)) add("bulk", 1)
  if (callToAction.test(body)) add("pitch", 2)
  if (opt && external.size && !form) add("opt-out-link", 2)

  const primary = opt || matched.length > 0 || schedule
  // A single offer mentioned in a production brief plus shared files is not enough.
  const corroborated = opt || matched.length >= 2 ||
    (matched.length === 1 && (schedule || callToAction.test(body)))
  const level: "normal" | "review" | "high" = denied || (corroborated && score >= highAt) ? "high"
    : primary && score >= reviewAt ? "review" : "normal"
  return { level, rules, score }
}

// No external destination or database is configured by default. Only a trusted,
// private, administrator-recoverable store may implement this write contract.
type Inquiry = {
  site: "core" | "studio" | "yosakoi"
  email: string
  content: string
  subject: string
  text: string
}

type PrivateStore = {
  put(key: string, value: string, options: { expirationTtl: number }): Promise<void>
}

export async function notificationSubject(inquiry: Inquiry, store?: PrivateStore): Promise<string | null> {
  const mode = process.env.CONTACT_GUARD_MODE
  if (mode === "off") return inquiry.subject
  let decision
  try {
    decision = classifyContact(inquiry.email, inquiry.content)
  } catch {
    console.warn("contact: classification unavailable")
    return inquiry.subject
  }
  if (decision.level === "normal") return inquiry.subject
  console.info("contact: classified", decision.level, decision.rules)
  if (decision.level === "review") return "【要確認】" + inquiry.subject

  // No store is bound on Vercel. An environment variable alone must never silence mail.
  if (mode === "quarantine" && store) {
    try {
      const { site, email, subject, text } = inquiry
      const received = new Date().toISOString()
      const key = [site, received, crypto.randomUUID()].join("/")
      await store.put(key, JSON.stringify({ email, subject, text, received, rules: decision.rules }),
        { expirationTtl: 30 * 86400 })
      return null
    } catch {
      console.warn("contact: quarantine unavailable; notifying")
    }
  }
  return "【営業疑い・要確認】" + inquiry.subject
}
