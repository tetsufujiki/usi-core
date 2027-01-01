import { articleImage } from "@/lib/news/article-image"
import { SITE_DESCRIPTION, SITE_NAME, SITE_NAME_JA, SITE_TITLE, SITE_URL } from "@/lib/site"
import type { NewsItem } from "@/lib/news/types"
import type { ArchiveItem } from "@/lib/archive"

const organizationId = SITE_URL + "/#organization"
const websiteId = SITE_URL + "/#website"

function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  )
}

const siteSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME_JA,
      alternateName: SITE_NAME,
      url: SITE_URL,
      logo: `${SITE_URL}/icon.png`,
      image: `${SITE_URL}/core-prism-a.jpg`,
      description: SITE_DESCRIPTION,
      address: {
        "@type": "PostalAddress",
        addressCountry: "JP",
        addressRegion: "東京都",
        addressLocality: "板橋区",
        streetAddress: "東坂下1-19-24 志幸42シャンソン110号室",
      },
      foundingDate: "2006-02",
      founder: { "@type": "Person", name: "藤木 哲" },
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: SITE_NAME,
      alternateName: SITE_NAME_JA,
      url: SITE_URL,
      inLanguage: "ja",
      description: SITE_DESCRIPTION,
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
    {
      "@type": "WebPage",
      "@id": `${SITE_URL}/#webpage`,
      url: SITE_URL,
      name: SITE_TITLE,
      description: SITE_DESCRIPTION,
      inLanguage: "ja",
      isPartOf: { "@id": `${SITE_URL}/#website` },
      about: { "@id": `${SITE_URL}/#organization` },
    },
  ],
}

export function SiteJsonLd() {
  return <JsonLd data={siteSchema} />
}

export function SectionJsonLd({ type, name, path, description, works }: {
  type: "AboutPage" | "ContactPage" | "CollectionPage"
  name: string
  path: string
  description?: string
  works?: ArchiveItem[]
}) {
  const url = SITE_URL + path
  return (
    <>
      <JsonLd data={{
        "@context": "https://schema.org",
        "@type": type,
        "@id": url + "#webpage",
        url,
        name,
        description,
        publisher: { "@type": "Organization", "@id": organizationId, name: SITE_NAME_JA, url: SITE_URL },
        mainEntity: works && {
          "@type": "ItemList",
          name,
          numberOfItems: works.length,
          itemListElement: works.map((work, index) => ({
            "@type": "ListItem",
            position: index + 1,
            item: {
              "@type": "CreativeWork",
              url: url + "#" + work.id,
              name: work.title,
              description: [work.artist || work.client, work.summary, work.roles.join("・")].filter(Boolean).join(" / "),
              contributor: { "@id": organizationId },
            },
          })),
        },
        inLanguage: "ja",
        isPartOf: { "@id": websiteId },
        ...(type === "AboutPage" ? { about: { "@id": organizationId } } : {}),
      }} />
      <BreadcrumbJsonLd items={[{ name, path }]} />
    </>
  )
}

export function NewsArticleJsonLd({ item }: { item: NewsItem }) {
  const pageUrl = new URL("/news/" + encodeURIComponent(item.slug), SITE_URL).href
  const image = articleImage(item)
  return <JsonLd data={{
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": pageUrl + "#article",
    url: pageUrl,
    headline: item.title,
    ...(item.slug === "20th-anniversary" ? { author: { "@type": "Person", name: "藤木 哲", jobTitle: "代表取締役" } } : {}),
    ...(image ? { image: [image.url] } : {}),
    datePublished: item.date,
    ...(item.modifiedAt ? { dateModified: item.modifiedAt.slice(0, 10) } : {}),
    publisher: { "@id": organizationId },
    isPartOf: { "@id": websiteId },
    mainEntityOfPage: pageUrl,
    inLanguage: "ja",
  }} />
}

type BreadcrumbItem = {
  name: string
  path: string
}

export function BreadcrumbJsonLd({ items }: { items: BreadcrumbItem[] }) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      ...items.map((item, i) => ({
        "@type": "ListItem",
        position: i + 2,
        name: item.name,
        item: `${SITE_URL}${item.path}`,
      })),
    ],
  }

  return <JsonLd data={schema} />
}
