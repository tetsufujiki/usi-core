import { SectionJsonLd } from "@/components/json-ld"
import { shareMetadata } from "@/lib/share-metadata"
import type { Metadata } from "next"
import { Edition } from "@/components/edition"
import { ContactForm } from "@/components/contact-form"
import { ExternalLink } from "@/components/external-link"
import { externalLinks } from "@/lib/site"

export const metadata: Metadata = {
  title: { absolute: "お問い合わせ・スタジオ予約｜ユナイテッドスタジオ株式会社" },
  description:
    "ユナイテッドスタジオ株式会社へのお問い合わせ。録音・楽曲制作、スタジオ予約、歌ってみた、よさこい制作、会社・業務の窓口をご案内します。",
  alternates: { canonical: "/contact" },
  ...shareMetadata({
    title: "お問い合わせ・スタジオ予約｜ユナイテッドスタジオ株式会社",
    description: "ユナイテッドスタジオ株式会社へのお問い合わせ。",
    url: "/contact",
  }),
}

const purposeCards = [
  {
    title: "録音・楽曲制作",
    description: (
      <ExternalLink showIcon={false} href={externalLinks.reserve} className="purpose-details">
        スタジオの空き状況・予約
      </ExternalLink>
    ),
    action: (
      <ExternalLink showIcon={false} href={`${externalLinks.studio}/contact`}>
        録音・制作を相談する
      </ExternalLink>
    ),
  },
  {
    title: "歌ってみた",
    description: (
      <ExternalLink showIcon={false} href={externalLinks.utattemita} className="purpose-details">
        Utattemitaで料金・内容を見る
      </ExternalLink>
    ),
    action: (
      <ExternalLink showIcon={false} href="https://page.line.me/568repew" className="line-consult">
        LINEで相談する
      </ExternalLink>
    ),
  },
  {
    title: "よさこい制作",
    description: "チームの演舞に合わせた楽曲制作について。",
    action: (
      <ExternalLink showIcon={false} href={`${externalLinks.yosakoi}/contact`}>
        よさこい制作を相談する
      </ExternalLink>
    ),
  },
  {
    title: "会社・業務",
    description: "取材のご依頼や当社の事業・活動について。",
    action: <a href="#business-form">お問い合わせフォームへ</a>,
  },
]

export default function ContactPage() {
  return (
    <Edition page="contact" title="ご相談の内容に合わせて、窓口をお選びください。">
      <div className="inner static">
        {/* Purpose selection */}
        <section aria-labelledby="purpose-heading">
          <h2 id="purpose-heading">SELECT PURPOSE</h2>
          <ul>
            {purposeCards.map((card) => (
              <li key={card.title}>
                <div>
                  <h3>{card.title}</h3>
                  <p>{card.description}</p>
                  {card.action}
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Business form */}
        <section id="business-form" aria-labelledby="form-heading">
          <div>
            <h2 id="form-heading">BUSINESS FORM</h2>
            <p>会社・業務に関するご相談</p>
          </div>
          <ContactForm />
        </section>
      </div>
      <SectionJsonLd type="ContactPage" name="お問い合わせ" path="/contact" />
    </Edition>
  )
}
