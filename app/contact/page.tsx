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
  openGraph: {
    title: "Contact | United Studio Inc.",
    description: "ユナイテッドスタジオ株式会社へのお問い合わせ。",
    url: "/contact",
  },
}

type PurposeCard =
  | {
      title: string
      description: string
      href: string
      cta: string
      external: true
    }
  | {
      title: string
      description: string
      notice: string
      external: false
    }

const purposeCards: PurposeCard[] = [
  {
    title: "歌ってみた",
    description: "ミックス・制作サポートのご相談は、Utattemitaサイトへ。",
    href: externalLinks.utattemita,
    external: true,
    cta: "Utattemitaサイトへ",
  },
  {
    title: "よさこい制作",
    description: "楽曲・演舞制作のご相談は、Yosakoiサイトへ。",
    href: externalLinks.yosakoi,
    external: true,
    cta: "Yosakoiサイトへ",
  },
  {
    title: "会社・業務",
    description: "会社・業務に関するご相談は、このページのフォームで受け付けています。",
    notice: "BUSINESS FORM BELOW",
    external: false,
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
                  {card.external ? (
                    <ExternalLink showIcon={false} href={card.href}>
                      {card.cta}
                    </ExternalLink>
                  ) : (
                    <a href="#business-form">BUSINESS FORM</a>
                  )}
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
    </Edition>
  )
}
