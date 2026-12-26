import { SITE_URL } from "@/lib/site"
import type { NewsItem } from "./types"

// Legacy /og-image.jpg is a site placeholder, not a photograph of the story.
// Use the same first-party cover for structured data, the sitemap and sharing.
export function articleImage(item: NewsItem) {
  const cover = item.featuredImage
  if (!cover) return
  if (item.slug === "20th-anniversary") {
    return { url: SITE_URL + "/news-media/authored/20th-anniversary/solar-og.jpg", alt: cover.alt, width: 1200, height: 630 }
  }
  const url = cover.publishedSrc ??
    (cover.src.startsWith("/news-media/authored/") ? SITE_URL + cover.src : undefined)
  if (!url) return

  return { url, alt: cover.alt || item.title, width: cover.width, height: cover.height }
}
