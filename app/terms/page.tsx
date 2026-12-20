import { shareMetadata } from "@/lib/share-metadata"
import type { Metadata } from "next"
import { Edition } from "@/components/edition"

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "ユナイテッドスタジオ株式会社の利用規約。",
  ...shareMetadata({ title: "Terms of Service | United Studio Inc", description: "ユナイテッドスタジオ株式会社の利用規約。", url: "/terms" }),
  alternates: { canonical: "/terms" },
  robots: { index: false },
}

export default function TermsPage() {
  return (
    <Edition page="terms" title="Terms of Service">
      <div className="inner static">
        <p>利用規約は現在準備中です。公開まで今しばらくお待ちください。</p>
      </div>
    </Edition>
  )
}
