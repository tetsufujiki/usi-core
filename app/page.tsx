import { PrismFooter } from "@/components/prism-footer"
import { SiteHeader } from "@/components/site-header"
import { PrismStart } from "@/components/prism-start"
import { PressPhoto, headlines } from "@/components/press-photo"
import { ArchiveCard } from "@/components/archive-card"
import { SiteJsonLd } from "@/components/json-ld"
import { getLatestNews } from "@/lib/news"
import { getFeaturedWorks } from "@/lib/archive"
import { gateways, SITE_NAME_JA } from "@/lib/site"
import type { CSSProperties } from "react"

const names = gateways.map(({ id }) => id === "archive" ? "WORKS" : id.toUpperCase())
export default async function HomePage() {
  const latest = await getLatestNews(4)
  const works = getFeaturedWorks(4)
  return (
    <>
      <link rel="stylesheet" href="/prism-home.css?v=orb-traces" precedence="prism" />
      <SiteHeader />
      <main id="main-content" className="home-shell flex flex-col">
        <SiteJsonLd />
        <div id="journey">
          <div id="approach">
            <section id="map" aria-labelledby="core-heading" className="core-hero">
              <div id="field" aria-hidden="true" />
              <div className="home-container">
                <div className="orbital-wrap hero-layout">
                  <div className="hero-copy flex flex-col items-start gap-5">
                    <p className="font-mono text-[10px] tracking-[0.28em] text-accent">
                      MUSIC × TECHNOLOGY × DESIGN.
                    </p>
                    <p className="hero-company font-bold tracking-[0.06em] text-foreground/85">
                      {SITE_NAME_JA}
                    </p>
                    <h1
                      id="core-heading"
                      className="hero-title font-bold leading-[1.08] tracking-[-0.045em] text-foreground"
                    >
                      <span className="block whitespace-nowrap">創作の入口は、</span>
                      <span className="block whitespace-nowrap">ここから。</span>
                    </h1>
                    <p className="hero-description text-sm leading-relaxed text-muted-foreground md:text-base">
                      歌を録る。曲をつくる。作品を届ける。
                      <br />
                      ユナイテッドスタジオは、<span className="inline-block">音楽制作の現場から、</span>
                      <span className="inline-block">さまざまな表現を支えています。</span>
                    </p>
                  </div>
                  <div className="orbital-stage">
                    <nav id="instrument" aria-label="創作の入口（8項目）">
                      <div className="dial" />
                      <div className="dial inner" />
                      <a id="heart" aria-live="polite" data-booking-position="hero">
                        <img src="/usi-orb-white.png" alt="USI" />
                      </a>
                      <canvas width="1000" height="1000" id="tails" aria-hidden="true" />
                      {gateways.map((g, i) => {
                        const angle = ((i * 45 - 112.5) * Math.PI) / 180
                        return (
                          <a
                            className="starlink"
                            key={g.id}
                            href={g.href}
                            target={g.external ? "_blank" : undefined}
                            rel={g.external ? "noopener noreferrer" : undefined}
                            aria-label={names[i] + " — " + g.tagline}
                            data-booking-position="hero"
                            style={
                              {
                                "--ink": g.color,
                                "--light": g.colorSoft,
                                "--x": 50 + 40.7 * Math.cos(angle) + "%",
                                "--y": 50 + 40.7 * Math.sin(angle) + "%",
                              } as CSSProperties
                            }
                          >
                            <i aria-hidden="true" />
                            <strong>{names[i]}</strong>
                          </a>
                        )
                      })}
                    </nav>
                  </div>
                </div>
              </div>
              <a href="#signals" id="cue">
                NEWS
              </a>
              <button id="brake" type="button" aria-label="メニューの公転を一時停止">
                Ⅱ
              </button>
            </section>
          </div>
          <section id="signals" className="home-panel" aria-labelledby="news-heading">
            <h2 className="sr-only" id="news-heading">
              NEWS
            </h2>
            <div className="home-container home-section news-layout">
              <div>
                <ul>
                  {latest.map((item, i) => {
                    const budokan = item.slug === "kokushimusou-akatsuki-budokan"
                    const words = headlines[item.slug] || [item.category.toUpperCase()]
                    const title = (
                      <h3>
                        {item.title.split(i === 0 ? /(?<=、)/ : /(?=全面)/).map((part, k) => (
                          <span key={k} className="phrase">
                            {part}
                          </span>
                        ))}
                      </h3>
                    )
                    const date = (
                      <div className="cover-caption">
                        <div>
                          <time dateTime={item.date}>{item.date.replaceAll("-", ".")}</time>
                          <span>{item.category.toUpperCase()}</span>
                        </div>
                      </div>
                    )
                    const image = (
                      <span>
                        <PressPhoto item={item} priority={i === 0} />
                      </span>
                    )
                    return (
                      <li key={item.id}>
                        <article className={i === 0 ? "main-cover" : undefined}>
                          {i === 0 ? (
                            <>
                              <div id="picture">
                                <a href={item.href} aria-label={item.title}>
                                  {image}
                                  <div className="poster">
                                    <div className="playbill">
                                      <div className="slate">
                                        {budokan ? "NIPPON BUDOKAN" : "UNITED STUDIO"}
                                        <time>{budokan ? "2026.11.10" : item.date.replaceAll("-", ".")}</time>
                                      </div>
                                      <div className="title-mask">
                                        <svg viewBox="0 0 1000 155" aria-hidden="true">
                                          <text
                                            x="0"
                                            y="145"
                                            fill="white"
                                            fontFamily="Helvetica Neue,Arial,sans-serif"
                                            fontSize="197"
                                            fontWeight="700"
                                            letterSpacing="-5"
                                            textLength="1002"
                                            lengthAdjust="spacingAndGlyphs"
                                          >
                                            {words.at(-1)}
                                          </text>
                                        </svg>
                                      </div>
                                      <div className="cast">{title}</div>
                                      <div className="tagline" hidden />
                                    </div>
                                  </div>
                                </a>
                              </div>
                              {date}
                            </>
                          ) : (
                            <a href={item.href} aria-label={item.title}>
                              {image}
                              <div className="prism-ink" aria-hidden="true" />
                              <div className="cover-type">
                                {words.map((w) => (
                                  <b key={w}>{w}</b>
                                ))}
                                {title}
                              </div>
                              {date}
                            </a>
                          )}
                          <a className="news-index" href="/news">
                            ALL NEWS
                          </a>
                        </article>
                      </li>
                    )
                  })}
                </ul>
              </div>
            </div>
          </section>
        </div>
        <section aria-labelledby="archive-heading" className="home-panel home-panel-hero-background">
          <div id="sleeves" className="home-container home-section archive-layout">
            <div className="catalogue">
              {works.map((work, i) => (
                <ArchiveCard key={work.id} work={work} position={i + 1} total={works.length} />
              ))}
            </div>
          </div>
        </section>
        <section id="resolve">
          <div className="signature">
            <div className="mini-vinyl" aria-hidden="true">
              <img alt="" src="/usi-mark.png" />
            </div>
            <p>UNITED STUDIO INC</p>
            <h2 id="identity-heading">{SITE_NAME_JA}</h2>
          </div>
          <nav className="track-list" aria-label="創作の入口">
            {gateways.map(
              (g, i) => {
                return (
                  <div className="channel" key={g.id}>
                    <a
                      className="track"
                      href={g.href}
                      target={g.external ? "_blank" : undefined}
                      rel={g.external ? "noopener noreferrer" : undefined}
                    >
                      <i aria-hidden="true" />
                      <strong>{names[i]}</strong>
                      <span>{g.tagline}</span>
                    </a>
                    {g.id === "studio" && (
                      <div className="studio-lines">
                        <a
                          href="https://studio.united-studio.com/vocal-recording"
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          ボーカルのみのレコーディングについて
                        </a>
                        <a
                          href="https://studio.united-studio.com/audition-recording"
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          アーティスト / クリエイター支援 ｜ オーディション用のレコーディングについて
                        </a>
                      </div>
                    )}
                  </div>
                )
              },
            )}
          </nav>
          <div className="invitation">
            <h2 id="contact-heading">次の創作を、ここから。</h2>
            <a className="ask" href="/contact">
              相談をはじめる
            </a>
          </div>
        </section>
      </main>
      <PrismFooter />
      <PrismStart />
    </>
  )
}
