import { SectionJsonLd } from "@/components/json-ld"
import { shareMetadata } from "@/lib/share-metadata"
import type { Metadata } from "next"
import { Edition } from "@/components/edition"
import { ContactForm } from "@/components/contact-form"
import { ExternalLink } from "@/components/external-link"
import { externalLinks } from "@/lib/site"

export const metadata: Metadata = {
  title: "Contact",
  description:
    "ユナイテッドスタジオ株式会社へのお問い合わせ。歌ってみた、よさこい制作、会社・業務のご相談窓口をご案内します。",
  alternates: { canonical: "/contact" },
  ...shareMetadata({
    title: "Contact | United Studio Inc",
    description: "ユナイテッドスタジオ株式会社へのお問い合わせ。",
    url: "/contact",
  }),
}

const purposeCards = [
  {
    title: "歌ってみた",
    description: (
      <>
        詳しくは<ExternalLink showIcon={false} href={externalLinks.utattemita}>Utattemitaサイト</ExternalLink>へ。
        <br />
        ご相談はLINEから。
      </>
    ),
    action: (
      <ExternalLink showIcon={false} href="https://page.line.me/568repew" className="line-consult">
        LINEで相談する
      </ExternalLink>
    ),
  },
  {
    title: "よさこい制作",
    description: "楽曲・演舞制作のご相談は、Yosakoiサイトへ。",
    action: <ExternalLink showIcon={false} href={externalLinks.yosakoi}>Yosakoiサイトへ</ExternalLink>,
  },
  {
    title: "会社・業務",
    description: "会社・業務に関するご相談は、このページのフォームで受け付けています。",
    action: <a href="#business-form">BUSINESS FORM</a>,
  },
]

export default function ContactPage() {
  return (
    <Edition page="contact" title="相談する　 /　用途に合わせた窓口をご案内します。">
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
