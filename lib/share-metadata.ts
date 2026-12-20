import type { Metadata } from "next"
import { SITE_NAME, SITE_NAME_JA, SITE_URL } from "@/lib/site"

const brandImage = {
  url: `${SITE_URL}/core-prism-a.jpg`,
  width: 1200,
  height: 630,
  alt: SITE_NAME_JA,
}

type ShareOptions = {
  title: string
  description: string
  url: string
  type?: "website" | "article"
  image?: { url: string; alt: string; width?: number; height?: number }
}

// Next replaces nested metadata on child routes. Keep both previews page-specific.
export function shareMetadata({
  title, description, url, type = "website", image = brandImage,
}: ShareOptions): Pick<Metadata, "openGraph" | "twitter"> {
  return {
    openGraph: {
      type, url, title, description,
      siteName: SITE_NAME,
      locale: "ja_JP",
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title, description,
      images: [{ url: image.url, alt: image.alt }],
    },
  }
}
