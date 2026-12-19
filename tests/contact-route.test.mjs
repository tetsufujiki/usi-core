import assert from "node:assert/strict"
import { registerHooks } from "node:module"
import { test } from "node:test"

// Run the actual route with Next's aliases resolved locally (Node 24).
registerHooks({
  resolve(name, context, next) {
    if (name.startsWith("@/")) return { url: new URL("../" + name.slice(2) + ".ts", import.meta.url).href, shortCircuit: true }
    return next(name === "next/server" ? "next/server.js" : name, context)
  },
})
const { POST } = await import("../app/api/contact/route.ts")
const site = "core"
const core = site === "core"
const host = (core ? "" : site + ".") + "united-studio.com"
const origin = "https://" + host
const genuine = "歌ってみたの録音とミックスを希望しています。参考資料 https://forms.gle/sample"

test("contact API: validation, bot gates, delivery and rate limits", async t => {
  Object.assign(process.env, {
    CONTACT_FROM_EMAIL: "notify@masouken-partners.com",
    CONTACT_TO_EMAIL: "admin@example.test",
    TURNSTILE_ALLOWED_HOSTNAMES: host,
    TURNSTILE_SECRET_KEY: "fake", RESEND_API_KEY: "fake",
    CONTACT_GUARD_MODE: "tag",
  })
  const logs = [], mails = [], requests = []
  for (const method of ["info", "warn", "error"]) t.mock.method(console, method, (...args) => logs.push(args))
  let valid = true
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(options.redirect, "manual")
    assert.equal(Object.hasOwn(options, "cache"), false, "Workers transport must omit cache")
    requests.push(String(url))
    if (url === "https://challenges.cloudflare.com/turnstile/v0/siteverify") {
      return Response.json({ success: valid, hostname: host, action: site === "studio" ? "studio_contact" : "contact" })
    }
    if (url !== "https://api.resend.com/emails") throw new Error("unexpected request")
    mails.push(JSON.parse(options.body))
    return Response.json({ id: "fake" })
  })
  let ip = 0
  async function post(fields = {}, address = ++ip) {
    const startedAt = Date.now() - 10000
    return POST(new Request(origin + "/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json", origin, "x-forwarded-for": "192.0.2." + address },
      body: JSON.stringify({
        name: "Private", email: "reply@example.test", message: genuine,
        teamName: "Private", contactName: "Private", inquiryType: "その他", topic: "その他",
        performanceYear: "2027", audioDeadline: "3月", startedAt, formStartedAt: startedAt,
        turnstileToken: "dummy-token", ...fields,
      }),
    }))
  }

  assert.equal((await post({ email: "invalid" })).status, core ? 400 : 422)
  await post({ website: "bot" })
  await post({ startedAt: 0, formStartedAt: 0 })
  assert.equal(requests.length, 0)
  valid = false
  assert.equal((await post({ email: "x@masouken-partners.com" })).status, core ? 400 : 403)
  assert.equal(mails.length, 0)
  valid = true
  const fake = "【営業疑い・要確認】偽装"
  const success = await post({ name: fake, teamName: fake, contactName: fake })
  assert.equal(success.status, 200)
  const receipt = await success.json()
  assert.deepEqual(receipt, { ok: true })
  assert.equal(mails[0].reply_to, "reply@example.test")
  assert.ok(mails[0].text.includes(genuine))
  assert.equal(mails[0].subject, "【United Studio お問い合わせ】")
  assert.ok(mails[0].text.includes(fake))
  assert.deepEqual(await (await post({ message: "事業承継のため、楽曲の権利についてご相談いたします。" })).json(), receipt)
  assert.match(mails[1].subject, /^【要確認】/)
  process.env.CONTACT_GUARD_MODE = "quarantine" // no store: must still notify
  const pitch = "弊社はM&A仲介を行っています。配信停止はこちら https://forms.gle/test"
  for (const data of [{ email: "sales@jp.masouken-partners.com" }, site === "yosakoi" ? { notes: pitch } : { message: pitch }]) {
    const high = await post(data)
    assert.equal(high.status, 200)
    assert.deepEqual(await high.json(), receipt)
    assert.equal(mails.at(-1).subject, "【営業疑い・要確認】【United Studio お問い合わせ】")
    assert.ok(mails.at(-1).text.includes(data.email ? genuine : pitch))
  }
  assert.equal(mails.length, 4)
  assert.ok(logs.flat().flat().includes("sender-domain"))
  assert.doesNotMatch(JSON.stringify(logs), /Private|@|歌ってみた|dummy-token|弊社/)
  const limit = core ? 3 : 5
  for (let i = 0; i < limit; i++) await post({}, 99)
  const calls = requests.length
  assert.equal((await post({}, 99)).status, core ? 200 : 429)
  assert.equal(requests.length, calls)
  assert.equal(mails.length, 4 + limit)
  for (const mail of mails) assert.deepEqual([mail.to].flat(), ["admin@example.test"])
})
