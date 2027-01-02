import { SectionJsonLd } from "@/components/json-ld"
import { shareMetadata } from "@/lib/share-metadata"
import type { Metadata } from "next"
import { Edition } from "@/components/edition"
import { ArchiveIndex } from "@/components/archive-index"
import { getArchiveItems } from "@/lib/archive"
import { getNewsList } from "@/lib/news"
import { audiobookIssues } from "@/lib/news/audiobook-issues"

const title = "音楽制作実績｜作曲・編曲・レコーディング｜ユナイテッドスタジオ株式会社"
const description = "アーティストの楽曲から企業向けの音源まで、ユナイテッドスタジオの制作実績をご紹介します。作曲・編曲、レコーディング、ミックス、マスタリングなどの担当工程から作品を探せます。"
export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/archive" },
  ...shareMetadata({
    title,
    description,
    url: "/archive",
  }),
}

export default async function ArchivePage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>
}) {
  const { category } = await searchParams
  const works = getArchiveItems()
  const reports = Object.fromEntries((await getNewsList()).flatMap(({ wpId, href }) => {
    const issue = audiobookIssues.get(wpId ?? -1)
    return issue ? issue.books.filter(book => book.available).map(book =>
      [book.id, { href: href + "#book-" + book.id, label: issue.label }] as const
    ) : []
  }))

  return (
    <Edition page="archive">
      <div className="archive-page">
        <ArchiveIndex initial={category} works={works} reports={reports} />
      </div>
      <SectionJsonLd
        type="CollectionPage"
        name="音楽制作実績"
        path="/archive"
        description={description}
        works={category ? works.filter((work) => work.categories.some((c) => c === category)) : works}
      />
    </Edition>
  )
}
