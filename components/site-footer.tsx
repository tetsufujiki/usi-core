import Link from "next/link"
import { ExternalLink } from "@/components/external-link"
import { externalLinks, SITE_TAGLINE } from "@/lib/site"
import { wordmarkClassName } from "@/lib/wordmark-font"

const serviceLinks = [
  { label: "Utattemita", href: externalLinks.utattemita },
  { label: "Studio", href: externalLinks.studio },
  { label: "Rec", href: externalLinks.rec },
  { label: "変更・キャンセル", href: "https://reserve.united-studio.com/cancellation-policy" },
  { label: "Reserve", href: externalLinks.reserve },
  { label: "Yosakoi", href: externalLinks.yosakoi },
]

export function SiteFooter() {
  const year = new Date().getFullYear()

  return (
    <footer className="site-footer">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col px-4 py-12 md:px-8 lg:px-12 lg:py-16 xl:px-16">
        <div className="grid gap-8 lg:grid-cols-[minmax(280px,1fr)_minmax(440px,1.25fr)] lg:items-start lg:gap-16">
          <div className="flex flex-col gap-3">
            <p className={wordmarkClassName}>UNITED STUDIO INC</p>
            <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">{SITE_TAGLINE}</p>
          </div>

          <nav aria-label="関連サービス" className="lg:justify-self-end">
            <ul className="flex flex-wrap gap-x-1 gap-y-2 lg:justify-end">
              {serviceLinks.map((s) => (
                <li key={s.label}>
                  <ExternalLink
                    href={s.href}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {s.label}
                  </ExternalLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-border pt-6 md:flex-row md:items-center lg:mt-14">
          <ul className="flex gap-1">
            <li>
              <Link href="/privacy" prefetch={false} className="inline-flex min-h-11 items-center rounded-md px-2 text-xs text-muted-foreground transition-colors hover:text-foreground">
                Privacy
              </Link>
            </li>
          </ul>
          <a href="https://united-studio.com" className="inline-flex min-h-11 items-center text-xs text-muted-foreground transition-colors hover:text-foreground">
            © {year} United Studio Inc.
          </a>
        </div>
      </div>
    </footer>
  )
}
