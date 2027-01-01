import { SectionJsonLd } from "@/components/json-ld"
import { shareMetadata } from "@/lib/share-metadata"
import type { Metadata } from "next"
import { Edition } from "@/components/edition"
import { ArchiveIndex } from "@/components/archive-index"
import { getArchiveItems } from "@/lib/archive"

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

  return (
    <Edition page="archive">
      <div className="archive-page">
        <ArchiveIndex initial={category} works={works} />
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
