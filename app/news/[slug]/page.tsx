import { anniversaryMessage, reserveBlocks } from "@/lib/news/authored"
import { articleImage } from "@/lib/news/article-image"
import { audiobookIssues } from "@/lib/news/audiobook-issues"
import { AudiobookReport } from "@/components/audiobook-report"
import { shareMetadata } from "@/lib/share-metadata"
import type { Metadata } from "next"
import { Edition } from "@/components/edition"
import { notFound } from "next/navigation"
import { PressPhoto } from "@/components/press-photo"
import { NewsR2Image } from "@/components/news-r2-image"
import { NewsReader } from "@/components/news-reader"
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
    title: slug === "20th-anniversary"
      ? { absolute: `音楽の、その先へ。設立20周年のご挨拶｜${SITE_NAME_JA}` }
      : { absolute: `${slug === "usi-reserve" ? "自社開発のスタジオ予約システム「USI RESERVE」" : pageTitle}｜${SITE_NAME_JA}` },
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
  const newer = newerItem && (
    <a className="newer" href={newerItem.href} title={newerItem.title} aria-label={`NEWER：${newerItem.title}`}>NEWER</a>
  )
  const older = olderItem && (
    <a className="older" href={olderItem.href} title={olderItem.title} aria-label={`OLDER：${olderItem.title}`}>OLDER</a>
  )
  const body = item.contentHtml && migrateCmsBody(item.contentHtml)
  const issue = audiobookIssues.get(item.wpId ?? -1)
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
      <NewsReader
        className={item.slug === "20th-anniversary" ? "inner story solar-story" : "inner story"}
        newer={newerItem?.href}
        older={olderItem?.href}
      >
        <div className="articleHead">
          <div>
            <nav className="readingNav micro" aria-label="記事の移動">
              {newer}
              <a className="lit" href="/news">ALL NEWS</a>
              {older}
            </nav>
            <div className="metadata micro">
              <time dateTime={item.date}>{item.date.replaceAll("-", ".")}</time>
              <span>{item.category.toUpperCase()}</span>
            </div>
            <h1>{item.slug === "20th-anniversary" ? (
              <>{item.title.split("｜")[0]}<span className="solar-sub">ユナイテッドスタジオ株式会社<br />設立20周年のご挨拶</span></>
            ) : item.title}</h1>
          </div>
          <figure>
            <PressPhoto
              item={item}
              priority
              sizes={item.slug === "20th-anniversary"
                ? "(max-width: 640px) 100vw, (max-width: 800px) 88vw, min(52vw, 903px)"
                : "(max-width: 800px) 88vw, min(48vw, 827px)"}
            />
          </figure>
        </div>
        <div className="articleBody">
          <aside className="micro">
            <a href="/news">NEWS</a>
            <i />
            {item.date.replaceAll("-", ".")}
            <nav className="readingSteps" aria-label="本文から前後の記事へ">
              {newer}
              {older}
            </nav>
          </aside>
          <article>
            {issue ? <AudiobookReport issue={issue} /> : item.slug === "20th-anniversary" ? (
              <div className="news-content solar-letter">
                {anniversaryMessage.map(({ text, tone }) => (
                  <p className={tone} key={text}>
                    {tone === "signature" && (
                      <span className="solar-seal" aria-hidden="true">
                        <PressPhoto item={item} sizes="112px" />
                      </span>
                    )}
                    {tone === "verse" ? text.split("\n").map((line, i) => (
                      <span key={line}>{i > 0 && "\n"}{line}</span>
                    )) : tone === "pledge" || tone === "motto" ? <strong>{text}</strong> : text}
                  </p>
                ))}
              </div>
            ) : item.slug === "usi-reserve" ? (
              <div className="news-content reserve-story">
                {reserveBlocks.map((b, i) => {
                  if (b.image !== undefined) {
                    const photo = item.bodyImages?.[b.image]
                    return photo && (
                      <figure className="reserve-notice" key={photo.src}>
                        <NewsR2Image
                          asset={photo.r2}
                          alt={photo.alt}
                          sizes="(max-width: 880px) 90vw, 780px"
                          fallback={photo.src}
                        />
                      </figure>
                    )
                  }
                  return b.heading ? <h2 key={i}>{b.heading}</h2>
                    : <p key={i}>{b.emphasis ? <strong>{b.emphasis}</strong> : b.paragraph}</p>
                })}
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
                      fallback={src}
                    />
                  </figure>
                ))}
              </div>
            ) : null}
          </article>
        </div>
      </NewsReader>
      <div className="inner">
        <nav className="adjacent" aria-label="前後のNews記事">
          {newerItem && (
            <a href={newerItem.href}>
              <span className="micro">NEWER</span>
              <b>{newerItem.title}</b>
            </a>
          )}
          {olderItem && (
            <a className="older" href={olderItem.href}>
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
