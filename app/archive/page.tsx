import { SectionJsonLd } from "@/components/json-ld"
import { shareMetadata } from "@/lib/share-metadata"
import type { Metadata } from "next"
import { Edition } from "@/components/edition"
import { ArchiveIndex } from "@/components/archive-index"
import { getArchiveItems } from "@/lib/archive"

export const metadata: Metadata = {
  title: "Archive｜ユナイテッドスタジオ株式会社",
  description:
    "ユナイテッドスタジオ株式会社が関わるアーティスト作品、楽曲提供、作編曲、ミックス・マスタリング、自社レーベル、企業向けサウンド開発などの制作アーカイブです。",
  alternates: { canonical: "/archive" },
  ...shareMetadata({
    title: "Archive | United Studio Inc",
    description: "アーティスト、作品、配信リンク、担当範囲からたどるUnited Studioの制作アーカイブ。",
    url: "/archive",
  }),
}

export default async function ArchivePage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>
}) {
  const { category } = await searchParams

  return (
    <Edition page="archive">
      <div className="archive-page">
        <ArchiveIndex initial={category} works={getArchiveItems()} />
      </div>
      <SectionJsonLd type="CollectionPage" name="Archive" path="/archive" />
    </Edition>
  )
}
