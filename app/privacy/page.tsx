import { shareMetadata } from "@/lib/share-metadata"
import type { Metadata } from "next"
import type { ReactNode } from "react"
import { Edition } from "@/components/edition"

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "ユナイテッドスタジオ株式会社のプライバシーポリシー。",
  ...shareMetadata({ title: "Privacy Policy | United Studio Inc", description: "ユナイテッドスタジオ株式会社のプライバシーポリシー。", url: "/privacy" }),
  alternates: { canonical: "/privacy" },
  robots: { index: false },
}

export default function PrivacyPage() {
  return (
    <Edition page="privacy" title="プライバシーポリシー">
      <div className="inner static">
        <article>
          <p>
            ユナイテッドスタジオ株式会社（以下「当社」）は、当ウェブサイトおよび当社サービスにおいて取得する個人情報を、以下のとおり適切に取り扱います。
          </p>

          <p>
            この方針は、公式サイト、USI新河岸音楽工務所のスタジオサイト、よさこい楽曲制作サイトのお問い合わせフォームに適用されます。会員登録やスタジオ予約については、
            <a href="https://reserve.united-studio.com/privacy">予約サイトのプライバシーポリシー</a>をご確認ください。
          </p>

          <PrivacySection title="取得する情報">
            <p>
              当社は、お問い合わせ、予約、各種サービスのご利用にあたり、以下の情報を取得することがあります。
            </p>
            <PrivacyList
              items={[
                "お名前",
                "メールアドレス",
                "電話番号",
                "会社名・団体名、チーム名、所在地、役割など",
                "お問い合わせ内容、制作のご希望、参考音源や資料の共有URL",
                "迷惑送信の防止に必要なIPアドレスなどの通信情報",
                "サービスのご利用に関する情報",
                "アクセス解析により取得される閲覧情報",
              ]}
            />
          </PrivacySection>

          <PrivacySection title="利用目的">
            <p>取得した情報は、以下の目的のために利用します。</p>
            <PrivacyList
              items={[
                "お問い合わせへの回答と必要なご連絡",
                "迷惑送信の防止とフォームの安全な運用",
                "サービスのご案内およびご連絡",
                "予約・制作・各種依頼に関する確認",
                "当社サービスの提供、改善および品質向上",
                "ウェブサイトの利用状況の分析",
                "法令またはポリシーに基づく必要な対応",
              ]}
            />
          </PrivacySection>

          <PrivacySection title="個人情報の管理">
            <p>
              当社は、取得した個人情報を適切に管理し、不正アクセス、紛失、破壊、改ざん、漏洩等を防止するために、必要かつ適切な安全管理措置を講じます。
            </p>
          </PrivacySection>

          <PrivacySection title="第三者提供">
            <p>当社は、以下の場合を除き、お客様の個人情報を第三者に提供しません。</p>
            <PrivacyList
              items={[
                "お客様の同意がある場合",
                "法令に基づく場合",
                "人の生命、身体または財産の保護のために必要があり、お客様の同意を得ることが困難な場合",
                "業務遂行に必要な範囲で、業務委託先に取り扱いを委託する場合",
              ]}
            />
          </PrivacySection>

          <PrivacySection title="外部サービス">
            <p>
              当ウェブサイトでは、アクセス解析、サイト改善、メール送信、予約管理等のために外部サービスを利用する場合があります。
            </p>
            <p>利用する外部サービスには、以下が含まれる場合があります。</p>
            <PrivacyList
              items={[
                "Google Tag Manager / Google Analytics",
                "Microsoft Clarity",
                "Cloudflare Turnstile（迷惑送信の防止）",
                "Resend（お問い合わせ内容のメール送信）",
                "予約管理・データ管理サービス",
              ]}
            />
            <p>
              各サービスによるデータの取り扱いについては、各サービスのプライバシーポリシーをご確認ください。
            </p>
          </PrivacySection>

          <PrivacySection title="Cookieについて">
            <p>当ウェブサイトでは、アクセス解析やサイト改善のためにCookieを使用する場合があります。</p>
            <p>
              Cookieにより取得される情報には、個人を直接特定する情報は含まれません。ブラウザの設定により、Cookieの使用を拒否することができます。
            </p>
          </PrivacySection>

          <PrivacySection title="開示・訂正・削除">
            <p>
              お客様ご自身の個人情報について、開示、訂正、削除、利用停止等をご希望の場合は、下記のお問い合わせ先までご連絡ください。本人確認のうえ、合理的な期間内に対応いたします。
            </p>
          </PrivacySection>

          <PrivacySection title="お問い合わせ">
            <p>
              個人情報の取り扱いに関するお問い合わせは、<a href="/contact#business-form">公式サイトのお問い合わせフォーム</a>、または当社指定の連絡先よりご連絡ください。
            </p>
          </PrivacySection>

          <PrivacySection title="ポリシーの変更">
            <p>
              当社は、法令の改正やサービス内容の変更に応じて、本ポリシーを変更することがあります。変更後のポリシーは、当ウェブサイトへの掲載をもって効力を生じます。
            </p>
          </PrivacySection>
        </article>
      </div>
    </Edition>
  )
}

function PrivacySection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2>{title}</h2>
      <div>{children}</div>
    </section>
  )
}

function PrivacyList({ items }: { items: string[] }) {
  return (
    <ul>
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  )
}
