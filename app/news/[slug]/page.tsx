import { reserveBlocks } from "@/lib/news/authored"
import { articleImage } from "@/lib/news/article-image"
import { shareMetadata } from "@/lib/share-metadata"
import type { Metadata } from "next"
import { Edition } from "@/components/edition"
import { notFound } from "next/navigation"
import { PressPhoto } from "@/components/press-photo"
import { NewsR2Image } from "@/components/news-r2-image"
import { CmsNewsBody } from "@/components/cms-news-body"
import { BreadcrumbJsonLd, NewsArticleJsonLd } from "@/components/json-ld"
import { getNewsItemBySlug, getNewsList } from "@/lib/news"
import { migrateCmsBody } from "@/lib/news/cms-media"
import { SITE_NAME_JA } from "@/lib/site"

type NewsDetailPageProps = {
  params: Promise<{ slug: string }>
}

export async function generateStaticParams() {
  const news = await getNewsList()
  return news.map((item) => ({ slug: item.slug }))
}

export async function generateMetadata({ params }: NewsDetailPageProps): Promise<Metadata> {
  const { slug } = await params
  const item = getNewsItemBySlug(slug)

  if (!item) return {}

  const url = `/news/${item.slug}`
  const sameTitle = (await getNewsList()).filter((entry) => entry.title === item.title)
  const pageTitle = sameTitle.length === 1 ? item.title : `${item.title}（${item.date.slice(0, 4)}年）`
  const description = item.excerpt || `${item.date}｜${item.title}`
  return {
    title: `${slug === "usi-reserve" ? "自社開発のスタジオ予約システム「USI RESERVE」" : pageTitle}｜${SITE_NAME_JA}`,
    description,
    alternates: { canonical: url },
    ...shareMetadata({
      type: "article",
      title: item.title,
      description,
      url,
      image: articleImage(item),
    }),
  }
}

export default async function NewsDetailPage({ params }: NewsDetailPageProps) {
  const { slug } = await params
  const item = getNewsItemBySlug(slug)

  if (!item) notFound()

  const news = await getNewsList()
  const currentIndex = news.findIndex((newsItem) => newsItem.id === item.id)
  const newerItem = currentIndex > 0 ? news[currentIndex - 1] : undefined
  const olderItem = currentIndex >= 0 ? news[currentIndex + 1] : undefined
  const body = item.contentHtml && migrateCmsBody(item.contentHtml)
  const bodyClass = "news-content"

  return (
    <Edition page="news">
      <NewsArticleJsonLd item={item} />
      <BreadcrumbJsonLd
        items={[
          { name: "NEWS", path: "/news" },
          { name: item.title, path: "/news/" + encodeURIComponent(item.slug) },
        ]}
      />
      <div className="inner story">
        <div className="articleHead">
          <div>
            <a className="lit" href="/news">
              ALL NEWS
            </a>
            <div className="metadata micro">
              <time dateTime={item.date}>{item.date.replaceAll("-", ".")}</time>
              <span>{item.category.toUpperCase()}</span>
            </div>
            <h1>{item.title}</h1>
          </div>
          <figure>
            <PressPhoto item={item} priority />
          </figure>
        </div>
        <div className="articleBody">
          <aside className="micro">
            <a href="/news">NEWS</a>
            <i />
            {item.date.replaceAll("-", ".")}
          </aside>
          <article>
            {item.slug === "usi-reserve" ? (
              <div className="news-content reserve-story">
                {reserveBlocks.map((b, i) =>
                  b.list ? (
                    <ol key={i} className="reserve-notices">
                      {b.list.map((line, index) => {
                        const photo = item.bodyImages?.[index]
                        return (
                          <li key={line}>
                            {photo && (
                              <NewsR2Image
                                asset={photo.r2}
                                alt={photo.alt}
                                sizes="(max-width: 640px) 88vw, 440px"
                                fallback={<img src={photo.src} alt={photo.alt} width={photo.r2.width} height={photo.r2.height} loading="lazy" />}
                              />
                            )}
                            <span>{line}</span>
                          </li>
                        )
                      })}
                    </ol>
                  )
                  : b.heading ? <h2 key={i}>{b.heading}</h2>
                  : <p key={i}>{b.emphasis ? <strong>{b.emphasis}</strong> : b.paragraph}</p>
                )}
                <nav aria-label="スタジオの予約と関連サイト">
                  <a href="https://reserve.united-studio.com/">空き状況・予約</a>
                  <a href="https://rec.united-studio.com/">USI新河岸音楽工務所</a>
                  <a href="https://page.line.me/568repew">公式LINE</a>
                </nav>
              </div>
            ) : body ? (
              body.hasMigratedImages ? (
                <CmsNewsBody className={bodyClass} html={body.html} />
              ) : (
                <div className={bodyClass} dangerouslySetInnerHTML={{ __html: body.html }} />
              )
            ) : (
              <div className="flex flex-col gap-5 text-sm leading-relaxed text-foreground md:text-base">
                {item.body.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            )}
            {item.slug !== "usi-reserve" && item.bodyImages?.length ? (
              <div className="news-content">
                {item.bodyImages.map(({ src, alt, r2 }) => (
                  <figure key={src}>
                    <NewsR2Image
                      asset={r2}
                      alt={alt}
                      sizes="(min-width: 816px) 768px, (min-width: 768px) calc(100vw - 48px), calc(100vw - 32px)"
                      fallback={
                        <img
                          src={src}
                          alt={alt}
                          width={r2.width}
                          height={r2.height}
                          loading="lazy"
                          decoding="async"
                        />
                      }
                    />
                  </figure>
                ))}
              </div>
            ) : null}
          </article>
        </div>
        <nav className="adjacent" aria-label="前後のNews記事">
          {newerItem && (
            <a href={newerItem.href}>
              <span className="micro">NEWER</span>
              <b>{newerItem.title}</b>
            </a>
          )}
          {olderItem && (
            <a href={olderItem.href}>
              <span className="micro">OLDER</span>
              <b>{olderItem.title}</b>
            </a>
          )}
        </nav>
        <a className="lit back" href="/news">
          ALL NEWS
        </a>
      </div>
    </Edition>
  )
}
