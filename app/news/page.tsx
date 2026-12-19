import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { Edition, NextSection } from "@/components/edition"
import { NewsIndex } from "@/components/news-index"
import { getNewsList } from "@/lib/news"
import { SITE_NAME_JA } from "@/lib/site"

const NEWS_PER_PAGE = 12
const newsDescription =
  "ユナイテッドスタジオ株式会社の最新情報、制作実績、各サイトの更新情報をお知らせします。"

type NewsSearchParams = Promise<{ page?: string | string[] }>

function getPageNumber(pageParam: string | string[] | undefined): number | null {
  const value = Array.isArray(pageParam) ? pageParam[0] : pageParam
  if (!value) return 1
  if (!/^[1-9]\d*$/.test(value)) return null

  return Number(value)
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: NewsSearchParams
}): Promise<Metadata> {
  const page = getPageNumber((await searchParams).page)
  const canonical = page && page > 1 ? `/news?page=${page}` : "/news"

  return {
    title: `News｜${SITE_NAME_JA}`,
    description: newsDescription,
    alternates: { canonical },
    openGraph: {
      title: `News｜${SITE_NAME_JA}`,
      description: newsDescription,
      url: canonical,
    },
  }
}

export default async function NewsPage({ searchParams }: { searchParams: NewsSearchParams }) {
  const currentPage = getPageNumber((await searchParams).page)
  if (!currentPage) redirect("/news")

  const news = await getNewsList()
  const totalPages = Math.ceil(news.length / NEWS_PER_PAGE)
  if (currentPage > totalPages) redirect("/news")

  const entries = news.map(({ title, slug, date, href, category, featuredImage, body, contentHtml }) => ({
    title,
    slug,
    date,
    href,
    category,
    featuredImage,
    search: (contentHtml?.replace(/<[^>]*>/g, "") || body.join(" ")).replace(/\s+/g, ""),
  }))
  return (
    <Edition page="news">
      <NewsIndex entries={entries} initial={currentPage} perPage={NEWS_PER_PAGE} />
      <NextSection href="/archive" label="Archive" sub="WORKS INDEX" />
    </Edition>
  )
}
