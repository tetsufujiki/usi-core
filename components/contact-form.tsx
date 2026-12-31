"use client"

import { confirmContact } from "@/lib/contact-receipt"
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react"
import { TurnstileWidget } from "@/components/turnstile-widget"
import { ContactSuccessDialog } from "@/components/contact-success-dialog"

const inputClass =
  "w-full rounded-lg border border-border bg-surface px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/60 focus-visible:border-accent"

export function ContactForm() {
  const [submitted, setSubmitted] = useState(false)
  const [successDialogOpen, setSuccessDialogOpen] = useState(false)
  const successMessageRef = useRef<HTMLDivElement>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState("")
  const [turnstileToken, setTurnstileToken] = useState("")
  const [turnstileResetSignal, setTurnstileResetSignal] = useState(0)
  const startedTimer = useRef(0)
  const formStartedAt = useRef(Date.now())
  useEffect(() => {
    startedTimer.current = performance.now()
  }, [])
  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
  const handleTurnstileToken = useCallback((token: string) => {
    setTurnstileToken(token)
  }, [])

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (isSubmitting || submitted || !turnstileSiteKey || !turnstileToken) return
    const form = e.currentTarget
    const formData = new FormData(form)

    setIsSubmitting(true)
    setError("")

    try {
      const response = await fetch("/api/contact", {
        signal: AbortSignal.timeout?.(30000),
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.get("name"),
          email: formData.get("email"),
          organization: formData.get("organization"),
          message: formData.get("message"),
          website: formData.get("website"),
          formStartedAt: formStartedAt.current,
          elapsedMs: Math.floor(performance.now() - startedTimer.current),
          turnstileToken,
        }),
      })
      const result = await response.json().catch(() => null)

      if (!confirmContact(response, result)) {
        setError(typeof result?.error === "string" ? result.error : "受付を確認できませんでした。入力内容は残っています。時間をおいてもう一度お試しください。")
        return
      }

      form.reset()
      setSubmitted(true)
      setSuccessDialogOpen(true)
    } catch {
      setError("通信が途切れたため、受付結果を確認できませんでした。入力内容は残っています。時間をおいてもう一度お試しください。")
    } finally {
      // Clear only the hidden field if autofill populated it.
      const trap = form.elements.namedItem("website")
      if (trap instanceof HTMLInputElement) trap.value = ""
      setTurnstileToken("")
      setTurnstileResetSignal((signal) => signal + 1)
      setIsSubmitting(false)
    }
  }

  if (submitted) {
    return (
      <>
        <div
          ref={successMessageRef}
          tabIndex={-1}
          role="status"
          className="flex flex-col items-center gap-3 rounded-xl border border-border bg-surface p-8 text-center"
        >
          <p className="text-base font-bold text-foreground">
            お問い合わせを受け付けました。
          </p>
          <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
            お問い合わせありがとうございます。内容を確認のうえ、ご連絡いたします。
          </p>
          <button
            type="button"
            onClick={() => {
              startedTimer.current = performance.now()
              formStartedAt.current = Date.now()
              setTurnstileToken("")
              setSubmitted(false)
            }}
            className="mt-2 flex min-h-11 items-center rounded-lg border border-border px-5 text-sm text-foreground transition-colors hover:border-accent/60"
          >
            フォームに戻る
          </button>
        </div>
        <ContactSuccessDialog
          open={successDialogOpen}
          description="お問い合わせありがとうございます。内容を確認のうえ、ご連絡いたします。"
          onClose={() => {
            setSuccessDialogOpen(false)
            successMessageRef.current?.focus({ preventScroll: true })
          }}
        />
      </>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="relative flex flex-col gap-5">
      <div
        aria-hidden="true"
        className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden"
      >
        <label htmlFor="contact-website">Webサイト</label>
        <input
          id="contact-website"
          name="website"
          type="text"
          autoComplete="off"
          tabIndex={-1}
        />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="contact-name" className="text-sm font-medium">
          お名前 <span className="text-accent">*</span>
        </label>
        <input
          id="contact-name"
          name="name"
          type="text"
          required
          maxLength={100}
          autoComplete="name"
          className={inputClass}
          placeholder="山田 太郎"
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="contact-email" className="text-sm font-medium">
          メールアドレス <span className="text-accent">*</span>
        </label>
        <input
          id="contact-email"
          name="email"
          type="email"
          required
          maxLength={254}
          autoComplete="email"
          className={inputClass}
          placeholder="you@example.com"
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="contact-org" className="text-sm font-medium">
          会社名・団体名
        </label>
        <input
          id="contact-org"
          name="organization"
          type="text"
          maxLength={200}
          autoComplete="organization"
          className={inputClass}
          placeholder="株式会社〇〇"
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="contact-message" className="text-sm font-medium">
          ご相談内容 <span className="text-accent">*</span>
        </label>
        <textarea
          id="contact-message"
          name="message"
          required
          maxLength={5000}
          rows={6}
          className={inputClass}
          placeholder="ご相談内容をご記入ください"
        />
      </div>

      {error && (
        <p role="alert" className="rounded-lg border border-border bg-rose-soft px-4 py-3 text-sm leading-relaxed text-foreground">
          {error}
        </p>
      )}

      <TurnstileWidget
        onTokenChange={handleTurnstileToken}
        resetSignal={turnstileResetSignal}
      />

      <p className="text-xs leading-relaxed text-muted-foreground">
        営業・勧誘・広告宣伝を目的とした本フォームのご利用は固くお断りいたします。
      </p>
      <p className="text-sm leading-6 text-muted-foreground">
        ご入力いただいた情報は、ご相談への回答と必要なご連絡に使用します。
        <a
          href="/privacy"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1 block w-fit font-medium text-foreground underline underline-offset-4"
        >
          プライバシーポリシー（新しいタブで開きます）
        </a>
      </p>
      <button
        type="submit"
        disabled={isSubmitting || !turnstileSiteKey || !turnstileToken}
        className="flex min-h-11 items-center justify-center rounded-lg bg-accent px-8 py-3 text-sm font-bold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isSubmitting ? "送信中…" : "送信する"}
      </button>
    </form>
  )
}
