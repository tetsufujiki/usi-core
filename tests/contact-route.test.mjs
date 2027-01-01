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
  let mailReply = () => Response.json({ id: "fake" })
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(options.redirect, "manual")
    assert.equal(Object.hasOwn(options, "cache"), false, "Workers transport must omit cache")
    requests.push(String(url))
    if (url === "https://challenges.cloudflare.com/turnstile/v0/siteverify") {
      return Response.json({ success: valid, hostname: host, action: site === "studio" ? "studio_contact" : "contact" })
    }
    if (url !== "https://api.resend.com/emails") throw new Error("unexpected request")
    mails.push(JSON.parse(options.body))
    return mailReply()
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
  for (const fields of [
    { website: "bot" }, { startedAt: 0, formStartedAt: 0 },
    { elapsedMs: 100 }, { elapsedMs: "3000" }, { elapsedMs: null },
  ]) {
    const blocked = await post(fields)
    assert.equal(blocked.status, 400)
    assert.notEqual((await blocked.json()).ok, true)
  }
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
  const denied = await post({}, 99)
  assert.equal(denied.status, 429)
  assert.notEqual((await denied.json()).ok, true)
  assert.equal(requests.length, calls)
  assert.equal(mails.length, 4 + limit)
  // The browser's clock can be ahead of the server.
  const future = Date.now() + 600000
  assert.equal((await post({ startedAt: future, formStartedAt: future })).status, 400)
  assert.deepEqual(await (await post({ startedAt: future, formStartedAt: future, elapsedMs: 5000 })).json(), receipt)

  for (mailReply of [
    () => Response.json({ id: "fake" }, { status: 503 }),
    () => Response.json({ id: "  " }),
    () => Response.json({}),
    () => new Response("bad response"),
    () => { throw new Error("transport unavailable") },
  ]) {
    const failure = await post()
    assert.equal(failure.status, 502)
    assert.notEqual((await failure.json()).ok, true)
  }
  for (const mail of mails) assert.deepEqual([mail.to].flat(), ["admin@example.test"])
})

test("only confirmed receipts count, independently of analytics availability", async () => {
  const events = []
  const { confirmContact } = await import("../lib/contact-receipt.ts")
  const success = Response.json({ ok: true })
  const previous = globalThis.window
  try {
    globalThis.window = {
      __usiAnalyticsAllowed: () => true,
      __usiTrack: (...values) => events.push(values),
    }
    for (const status of [400, 403, 422, 429, 502, 503]) {
      assert.equal(confirmContact(new Response(null, { status }), { ok: true }), false)
    }
    for (const result of [null, {}, { ok: "true" }, { ok: false }]) {
      assert.equal(confirmContact(success, result), false)
    }
    assert.deepEqual(events, [])
    assert.equal(confirmContact(success, { ok: true }), true)
    assert.deepEqual(events, [["contact_accepted", {
      source_site: site, page_location: origin + "/contact", page_referrer: "",
    }]])
    globalThis.window.__usiAnalyticsAllowed = () => false
    assert.equal(confirmContact(success, { ok: true }), true)
    assert.equal(events.length, 1)
    globalThis.window.__usiAnalyticsAllowed = () => true
    globalThis.window.__usiTrack = () => { throw Error("tracking unavailable") }
    assert.equal(confirmContact(success, { ok: true }), true)
    delete globalThis.window
    assert.equal(confirmContact(success, { ok: true }), true)
  } finally {
    if (previous !== undefined) globalThis.window = previous
    else delete globalThis.window
  }
})

test("ORB preview taps never count or suppress the following booking link click", async () => {
  const { runInNewContext } = await import("node:vm")
  const { journeyScript } = await import("../lib/analytics-journey.ts")
  let click
  const window = { location: new URL(origin), dataLayer: [] }
  const document = { cookie: "", readyState: "loading", addEventListener(type, handler, capture) {
    if (type === "click") {
      assert.ok(!capture)
      click = handler
    }
  } }
  class Element {
    href = "https://reserve.united-studio.com/"
    closest() { return this }
    getAttribute() { return "hero" }
  }
  runInNewContext(journeyScript(host, site, true), { window, document, URL, URLSearchParams, Element })
  const target = new Element()
  click({ target, defaultPrevented: true })
  assert.equal(window.dataLayer.length, 0)
  click({ target, defaultPrevented: false })
  assert.equal(window.dataLayer.length, 1)
  assert.equal(window.dataLayer[0][1], "booking_link_click")
  assert.equal(window.dataLayer[0][2].link_position, "hero")
})

test("journey policy excludes staff, preview and test traffic from accepted contacts", async () => {
  const { runInNewContext } = await import("node:vm")
  const { journeyScript } = await import("../lib/analytics-journey.ts")
  const { confirmContact } = await import("../lib/contact-receipt.ts")
  const previous = globalThis.window
  try {
    for (const [production, cookie, expected] of [
      [true, "", 1], [false, "", 0], [true, "usi_staff_optout=1", 0], [true, "usi_analytics_test=1", 0],
    ]) {
      const window = { location: { href: origin + "/contact?sample=private" }, dataLayer: [] }
      const document = { cookie, readyState: "loading", addEventListener() {} }
      runInNewContext(journeyScript(host, site, production), { window, document, URL, URLSearchParams })
      globalThis.window = window
      assert.equal(confirmContact(Response.json({ ok: true }), { ok: true }), true)
      assert.equal(window.dataLayer.length, expected)
      if (expected) {
        assert.equal(window.dataLayer[0][1], "contact_accepted")
        assert.doesNotMatch(JSON.stringify(window.dataLayer), /sample|private/)
      }
    }
  } finally {
    if (previous === undefined) delete globalThis.window
    else globalThis.window = previous
  }
})
