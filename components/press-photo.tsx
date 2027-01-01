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
  if (pic?.r2) {
    return <NewsR2Image asset={pic.r2} sizes={sizes} priority={priority} alt={alt} fallback={pic.src} />
  }
  const srcSet = pic?.localVariants && pic.width
    ? [...pic.localVariants, pic].map(({ src, width }) => `${src} ${width}w`).join(", ")
    : undefined
  return (
    <img
      alt={alt}
      sizes={srcSet ? sizes : undefined}
      srcSet={srcSet}
      src={pic?.src || "/og-image.jpg"}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
    />
  )
}
