import { test } from "node:test"
import assert from "node:assert/strict"
import { classifyContact, notificationSubject } from "../lib/contact-guard.ts"

const sender = "music@example.test"
const url = "https://forms.gle/test"
const blocked = "masouken-partners.com"

for (const [expected, cases] of Object.entries({
  high: [
    "弊社はM&A仲介、完全成功報酬制。今後のご案内が不要な場合は " + url,
    "歌ってみた事業の資本提携。配信停止をご希望の場合は下記フォームへ",
    "配信解除はこちら https://example.test/mail",
    "配 信 \n停 止 は こちら " + url,
    "ＵｎＳｕｂＳｃｒｉｂｅ " + url,
    "Ｍ ＆ Ａ 仲\n介と企　業価値算定",
    "ＳＥＯ 対策のご提案、広告運用代行",
    "営業代行でリード獲得",
    "集客支援のご提案。日程調整はこちら https://example.test/meeting",
    "テレアポ代行、商談のご案内",
  ],
  review: [
    "事業承継のご相談", "無料査定・無料査定", "オプトアウトの案内",
    "メール配信の解除", "今後のご連絡が不要な場合", "会社売却", "買収候補",
    "補助金申請代行", "管理番号123 相互リンクのお願い https://example.test",
    "広告運用代行の会社です。CM制作をお願いします。資料 " + url,
  ],
  normal: [
    "レコーディングの予約と機材の見積もりをお願いします",
    "歌ってみたのミックス、マスタリング、オリジナル楽曲制作",
    "よさこい楽曲制作、作詞・作曲・編曲のご相談",
    "広告代理店の営業です。企業案件の広告音楽・CM制作のご提案です",
    "音楽事務所から業務提携、コラボレーション、出演依頼、取材依頼",
    "法人の無料イベントの集客用音楽。機材メーカー、レコード会社からのご相談",
    "参考音源 https://youtu.be/1 https://drive.google.com/2 https://dropbox.com/3",
    "制作資料のGoogleフォーム " + url,
    "突然のご連絡失礼します。ご提案させてください。Googleフォーム " + url + " https://example.test/ref",
    "管理番号を添えてご一報ください https://example.test/unsubscribe",
  ],
})) {
  cases.forEach((body, index) => test(expected + " " + index, () => {
    assert.equal(classifyContact(sender, body).level, expected)
  }))
}

test("only the exact sender domain and valid children", () => {
  for (const host of [blocked, "PR.SALES." + blocked.toUpperCase(), "ｐｒ。" + blocked]) {
    assert.equal(classifyContact("x@" + host, "").level, "high")
  }
  for (const host of ["not" + blocked, blocked + ".net", "-bad." + blocked, "a.." + blocked]) {
    assert.equal(classifyContact("x@" + host, blocked).level, "normal")
  }
})

test("notification is suppressed only after a private write; errors do not leak", async t => {
  const logs = []
  for (const method of ["info", "warn", "error"]) t.mock.method(console, method, (...args) => logs.push(args))
  const inquiry = { site: "core", email: "sales@" + blocked, subject: "Private Name", text: "Private Body", content: "Private Body" }
  process.env.CONTACT_GUARD_MODE = "quarantine"
  const label = "【営業疑い・要確認】" + inquiry.subject
  assert.equal(await notificationSubject(inquiry), label)
  const failure = { put: async () => { throw new Error(inquiry.text) } }
  assert.equal(await notificationSubject(inquiry, failure), label)
  let saved
  const store = { async put(key, value, options) { saved = { key, value: JSON.parse(value), options } } }
  assert.equal(await notificationSubject(inquiry, store), null)
  assert.equal(saved.options.expirationTtl, 2592000)
  assert.equal(saved.value.email, inquiry.email)
  assert.equal(saved.value.text, inquiry.text)
  assert.deepEqual(saved.value.rules, ["sender-domain"])
  assert.doesNotMatch(saved.key, /Private|sales@/)
  saved = null
  assert.equal(await notificationSubject({ ...inquiry, email: sender, content: "営業代行" }, store), "【要確認】" + inquiry.subject)
  assert.equal(await notificationSubject({ ...inquiry, content: null }, store), inquiry.subject)
  process.env.CONTACT_GUARD_MODE = "off"
  assert.equal(await notificationSubject(inquiry, store), inquiry.subject)
  assert.equal(saved, null)
  assert.doesNotMatch(JSON.stringify(logs), /Private|sales@/)
})
