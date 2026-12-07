"use client"

import Image from "next/image"
import { useState } from "react"
import { NewsR2Image } from "@/components/news-r2-image"
import type { NewsR2Image as R2Asset } from "@/lib/news/types"

const FALLBACK_IMAGE = "/og-image.jpg"

type NewsDetailHeroProps = {
  src?: string
  r2?: R2Asset
  alt?: string
  date: string
  title: string
}

export function NewsDetailHero({ src, r2, alt, date, title }: NewsDetailHeroProps) {
  const [imageSrc, setImageSrc] = useState(src || FALLBACK_IMAGE)

  const legacyImage = (
      <Image
        src={imageSrc}
        alt={alt || title}
        fill
        preload
        unoptimized={r2?.staticFallback}
        sizes="100vw"
        className="object-cover"
        onError={() => {
          if (imageSrc !== FALLBACK_IMAGE) setImageSrc(FALLBACK_IMAGE)
        }}
      />
  )

  return (
    <section className="relative min-h-[22rem] overflow-hidden border-b border-border md:min-h-[32rem]">
      {r2 ? (
        <NewsR2Image asset={r2} sizes="100vw" priority alt={alt || title} className="absolute inset-0 size-full object-cover" fallback={legacyImage} />
      ) : legacyImage}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-slate-950/20"
      />
      <div className="relative mx-auto flex min-h-[22rem] max-w-6xl flex-col justify-end gap-5 px-4 py-10 text-white md:min-h-[32rem] md:px-6 md:py-16">
        <p className="font-mono text-[10px] tracking-[0.28em] text-white/75">
          ACTIVITY SIGNAL / NEWS
        </p>
        <time dateTime={date} className="font-mono text-xs tracking-[0.12em] text-white/80 md:text-sm">
          {date.replaceAll("-", ".")}
        </time>
        <h1 className="max-w-4xl text-3xl font-bold leading-tight tracking-[-0.03em] text-balance text-white drop-shadow-sm sm:text-4xl md:text-5xl lg:text-6xl">
          {title}
        </h1>
      </div>
    </section>
  )
}
