import { SectionJsonLd } from "@/components/json-ld"
import { shareMetadata } from "@/lib/share-metadata"
import type { Metadata } from "next"
import { Edition } from "@/components/edition"
import { ExternalLink } from "@/components/external-link"
import { companyProfile, relatedServices, type CompanyField } from "@/lib/company"
import { SITE_URL } from "@/lib/site"

export const metadata: Metadata = {
  title: { absolute: "会社概要・事業内容｜ユナイテッドスタジオ株式会社" },
  description: "ユナイテッドスタジオ株式会社の会社概要。事業内容、主要サイト、関連サービスをご案内します。",
  alternates: { canonical: "/company" },
  ...shareMetadata({
    title: "会社概要・事業内容｜ユナイテッドスタジオ株式会社",
    description: "ユナイテッドスタジオ株式会社の会社概要。",
    url: "/company",
  }),
}

function isCompanyHistory(
  value: CompanyField["value"],
): value is Extract<CompanyField["value"], Array<{ date: string; description: string }>> {
  return Array.isArray(value) && value.length > 0 && typeof value[0] === "object"
}

export default function CompanyPage() {
  return (
    <Edition page="company" title="会社概要">
      <div className="inner static">
        <section aria-labelledby="identity-heading">
          <div>
            <p>CORE IDENTITY</p>
            <h2 id="identity-heading">
              <span>ユナイテッド</span>
              <span>スタジオ株式会社</span>
            </h2>
          </div>
          <div>
            <p>
              ユナイテッドスタジオは、音楽と表現に関わる複数の創作領域を、ひとつのシステムとして束ねる会社です。
            </p>
            <p>
              レコーディング・楽曲制作、歌ってみた制作サポート、よさこい楽曲制作、アーティスト /
              クリエイター支援を通じて、作品が生まれ、残り、届いていくまでを支えています。
            </p>
            <p>
              2006年の設立以来、作曲・編曲、レコーディング、ミックス・マスタリングに携わってきました。その制作経験を、東京・板橋で運営するUSI新河岸音楽工務所のレコーディングにも活かしています。担当作品と制作工程は、
              <a href="/archive">制作実績・アーカイブ</a>でご覧いただけます。
            </p>
          </div>
        </section>

        {/* Profile */}
        <section aria-labelledby="profile-heading">
          <h2 id="profile-heading">PROFILE</h2>
          <dl>
            {companyProfile.map((field) => (
              <div key={field.label}>
                <div>
                  <dt>{field.label}</dt>
                  <dd>
                    {isCompanyHistory(field.value) ? (
                      <ol>
                        {field.value.map((item) => (
                          <li key={item.date}>
                            <span>{item.date}</span>
                            <span>{item.description}</span>
                          </li>
                        ))}
                      </ol>
                    ) : Array.isArray(field.value) ? (
                      field.value.map((line) => <span key={line}>{line}</span>)
                    ) : (
                      field.value
                    )}
                  </dd>
                </div>
                {field.label === "所在地" && (
                  <div>
                    <iframe
                      src="https://www.google.com/maps/embed?pb=!1m14!1m8!1m3!1d103574.31488427622!2d139.6287528!3d35.7828103!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x6018f3a2b77fc8d1%3A0xb4b171924c684959!2z44Om44OK44Kk44OG44OD44OJ44K544K_44K444Kq44ix!5e0!3m2!1sja!2sjp!4v1783082476218!5m2!1sja!2sjp"
                      title="ユナイテッドスタジオの地図"
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      allowFullScreen
                    />
                  </div>
                )}
              </div>
            ))}
          </dl>
        </section>

        {/* Main site */}
        <section aria-labelledby="site-heading">
          <h2 id="site-heading">MAIN SITE</h2>
          <ExternalLink className="portal" href={SITE_URL} showIcon={false}>
            <figure>
              <img src="/core-prism-a.jpg" alt="" loading="lazy" />
            </figure>
            <span>
              <strong>United Studio Core / Hub</strong>
              <small>{SITE_URL.replace("https://", "")}</small>
            </span>
          </ExternalLink>
        </section>

        {/* Related services */}
        <section aria-labelledby="services-heading">
          <h2 id="services-heading">RELATED SERVICES</h2>
          <ul>
            {relatedServices.map((service) => (
              <li key={service.name}>
                <ExternalLink className="portal" href={service.url} showIcon={false}>
                  <figure>
                    <img src={service.ogp} alt="" loading="lazy" referrerPolicy="no-referrer" />
                  </figure>
                  <span style={{ "--glow": service.glow } as React.CSSProperties}>
                    <strong>{service.name}</strong>
                    <small>{service.description}</small>
                  </span>
                </ExternalLink>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <SectionJsonLd type="AboutPage" name="会社概要" path="/company" />
    </Edition>
  )
}
