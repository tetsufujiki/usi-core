import type { NewsItem } from "@/lib/news"
import { NewsR2Image } from "./news-r2-image"

export type Story = Pick<
  NewsItem,
  "href" | "slug" | "category" | "title" | "date" | "featuredImage" | "external"
>
export const headlines: Record<string, string[]> = {
  "usi-reserve": ["USI RESERVE"],
  "20th-anniversary": ["20th Anniversary"],
  "kokushimusou-akatsuki-budokan": ["AKATSUKI"],
  ウェブサイトを全面リニューアルしました: ["WEB SITE", "RENEWAL"],
  "korg-sv-2s-88": ["KORG", "SV-2S 88"],
  "akg-c414eb": ["AKG", "C414 EB"],
}
export function PressPhoto({
  item,
  sizes = "100vw",
  priority = false,
}: {
  item: Story
  sizes?: string
  priority?: boolean
}) {
  const pic = item.featuredImage
  const alt = pic?.alt || item.title
  const fallback = <img src={pic?.src || "/og-image.jpg"} loading={priority ? "eager" : "lazy"} alt={alt} />
  return pic?.r2 ? (
    <NewsR2Image asset={pic.r2} sizes={sizes} priority={priority} alt={alt} fallback={fallback} />
  ) : (
    fallback
  )
}
