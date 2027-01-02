"use client"
import { useEffect, useRef, useState, type CSSProperties } from "react"
import { archiveCategoryLabels, type ArchiveItem } from "@/lib/archive"
import { getYouTubeVideoId } from "@/lib/archive/youtube"
import { externalLinks } from "@/lib/site"
import { audiobooks, audiobookUrl } from "@/lib/archive/audiobooks"
import { Search, clean, useFilters } from "./edition-filter"

const tones = [
  ["#392761", "#a45077", "#e1c6ff"],
  ["#064346", "#c79a51", "#aaf1cd"],
  ["#812e37", "#fa975e", "#ffd6a1"],
  ["#2a2a67", "#815eb7", "#dfc2ff"],
]
const pad = (n: number) => String(n).padStart(2, "0")
const by = (w: ArchiveItem) => w.artist || w.client || w.label
const clientMarks: Record<string, string> = {
  "tbs-audio-production": "tbs",
  "casio-preset-data": "casio",
  "jlc-opening-ending-music": "jlc",
  "otobank-audiobook-audio": "otobank",
}
function image(w: ArchiveItem) {
  const id = getYouTubeVideoId(w.links?.find((l) => l.platform === "youtube")?.href || "")
  return (
    w.artworks?.[0].src ||
    w.artwork ||
    (id ? "https://img.youtube.com/vi/" + id + "/hqdefault.jpg" : undefined)
  )
}
type Reports = Record<string, { label: string; href: string }>
function BookList({ reports }: { reports: Reports }) {
  const [filter, setFilter] = useState("")
  const query = clean(filter)
  const matches = audiobooks.filter(({ title, narrator }) => clean(title + narrator).includes(query))
  return (
    <section className="book-list" aria-label="オーディオブック制作作品">
      <h3>audiobook.jp で聴く</h3>
      <div className="book-search">
        <Search placeholder="書名・ナレーター名" value={filter} onChange={setFilter} />
        <span role="status">{matches.length} / {audiobooks.length} 作品</span>
      </div>
      <ul key={query}>
        {matches.map(({ id, title, narrator }) => (
          <li key={id}>
            <a href={audiobookUrl(id)} target="_blank" rel="noopener noreferrer">
              {title}
              <small>朗読　{narrator}</small>
            </a>
            {reports[id] && (
              <a className="book-report-link" href={reports[id].href} aria-label={title + "｜" + reports[id].label + "の制作記事"}>
                {reports[id].label}の制作記事
              </a>
            )}
          </li>
        ))}
        {!matches.length && <li>該当する作品がありません。</li>}
      </ul>
    </section>
  )
}

function Consultation({ work }: { work: ArchiveItem }) {
  const has = (key: ArchiveItem["categories"][number]) => work.categories.includes(key)
  if (has("licensing") || has("corporate")) {
    const label = has("licensing") ? "音楽の利用" : work.workType === "audiobook" ? "音声制作" : "企業向けの音楽制作"
    return <a className="lit" href="/contact#business-form">{label}を相談する</a>
  }
  const label = has("composition") || has("arrangement") ? "楽曲制作・編曲"
    : has("recording") ? "レコーディング" : "ミックス・マスタリング"
  return (
    <a className="lit" href={externalLinks.studio + "/contact"} target="_blank" rel="noopener noreferrer">
      {label}を相談する
    </a>
  )
}
function Links({ work }: { work: ArchiveItem }) {
  return (
    <div className="destinations">
      {work.links?.map((l) =>
        l.href === "https://united-studio.com/2024/06/19/120534" ? (
          <a key={l.href} className="lit" href="/news/nishikawa-exercise">
            {l.label}
          </a>
        ) : (
          <a key={l.href} className="lit" target="_blank" rel="noopener noreferrer" href={l.href}>
            {l.label}
          </a>
        ),
      )}
      {work.externalUrl && (
        <a className="lit" href={work.externalUrl} target="_blank" rel="noopener noreferrer">
          関連サイト
        </a>
      )}
      <Consultation work={work} />
    </div>
  )
}

function Featured({ works, total }: { works: ArchiveItem[]; total: number }) {
  const [i, pick] = useState(0)
  const start = useRef<{ clientX: number; clientY: number } | null>(null)
  const deck = useRef<HTMLDivElement>(null)
  function turn(delta: number) {
    pick((n) => (n + delta + works.length) % works.length)
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        !(e.target instanceof Element) ||
        e.target.closest("input,select,textarea") ||
        !deck.current ||
        deck.current.getBoundingClientRect().bottom < 100
      )
        return
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault()
        const dir = e.key === "ArrowRight" ? 1 : -1
        turn(dir)
        if (e.target.closest(".pick"))
          document
            .querySelectorAll<HTMLButtonElement>(".pick")
            [(i + dir + works.length) % works.length].focus({ preventScroll: true })
      }
    }
    document.addEventListener("keydown", key)
    return () => document.removeEventListener("keydown", key)
  }, [i, works.length])
  const w = works[i]
  if (!w) return null
  const [primary, bloom, lit] = tones[i % tones.length]
  const video = w.links?.find((l) => l.platform === "youtube")
  const art = w.artworks || [
    { src: image(w), href: video?.href || w.links?.[0]?.href, alt: w.title, label: "" },
  ]
  return (
    <section id="listening" style={{ "--primary": primary, "--bloom": bloom, "--lit": lit } as CSSProperties}>
      <div className="inner vault">
        <div className="vaultTitle">
          <h1>ARCHIVE</h1>
          <a href="#index" className="lit">
            WORKS INDEX　{pad(total)}
          </a>
        </div>
        <div
          id="onDeck"
          ref={deck}
          aria-live="polite"
          aria-atomic="true"
          onTouchStart={(e) => {
            start.current = e.touches.length === 1 ? e.touches[0] : null
          }}
          onTouchEnd={(e) => {
            const a = start.current
            start.current = null
            if (!a) return
            const b = e.changedTouches[0],
              dx = a.clientX - b.clientX
            if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(a.clientY - b.clientY) * 1.6) turn(Math.sign(dx))
          }}
        >
          <div key={w.id} className={"printing " + (art.length > 1 ? "double" : video ? "wide" : "")}>
            <div className="resonance" aria-hidden="true">
              <b />
              <i />
            </div>
            {art.map((a) => (
              <a
                key={a.src}
                className="cover"
                target="_blank"
                rel="noopener noreferrer"
                href={a.href}
                aria-label={a.label || video?.label || w.links?.[0]?.label}
              >
                <img src={a.src} alt={a.alt} />
                {a.label && <small>{a.label}</small>}
              </a>
            ))}
          </div>
          <div className="liner" key={"credits-" + w.id}>
            <div className="label micro">
              <b>{pad(i + 1)}</b>
              <i />
              {w.year}　/　{(w.format || "Sound Works").toUpperCase()}
            </div>
            <h2 className={w.title.length > 5 ? "long" : ""}>{w.title}</h2>
            <h3>{by(w)}</h3>
            <p>{w.roles.join(" / ")}</p>
            <Links work={w} />
          </div>
        </div>
        <div className="playlist">
          <div className="micro">
            FEATURED
            <br />
            WORKS
          </div>
          {works.map((a, n) => (
            <button
              key={a.id}
              className="pick"
              aria-controls="onDeck"
              aria-pressed={i === n}
              onClick={() => pick(n)}
            >
              <small>{pad(n + 1)}</small>
              <img src={image(a)} alt="" />
              <span>
                {a.title}
                <em>{by(a)}</em>
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}

export function ArchiveIndex({ works, initial, reports }: { works: ArchiveItem[]; initial?: string; reports: Reports }) {
  useEffect(() => {
    const reveal = () => {
      const entry = document.getElementById(location.hash.slice(1))
      if (!(entry instanceof HTMLDetailsElement) || entry.parentElement?.id !== "records") return
      entry.open = true
      entry.querySelector("summary")?.focus({ preventScroll: true })
      entry.scrollIntoView({ block: "start", behavior: "instant" })
    }
    reveal()
    window.addEventListener("hashchange", reveal)
    return () => window.removeEventListener("hashchange", reveal)
  }, [])
  const { params, q, change } = useFilters(initial ? { category: initial } : {})
  const value = params.get("category") || "",
    cat = Object.hasOwn(archiveCategoryLabels, value) ? value : ""
  const grid = params.get("view") === "shelf"
  const results = works.filter(
    (w) =>
      (!cat || w.categories.some((c) => c === cat)) &&
      clean([w.title, w.year, w.artist, w.client, w.summary, w.genre, ...w.roles].join(" ")).includes(
        clean(q),
      ),
  )
  return (
    <>
      <Featured works={works.filter((w) => w.featured)} total={works.length} />
      <section className="inner catalogue" id="index">
        <div className="indexHeading">
          <h2>Works Index</h2>
          <Search placeholder="作品名・アーティスト名" value={q} onChange={(v) => change("q", v)} />
        </div>
        <div className="filters">
          <div className="category" role="group" aria-label="作品のカテゴリーで絞り込み">
            {Object.entries({ "": "ALL", ...archiveCategoryLabels }).map(([k, v]) => (
              <button key={k} aria-pressed={cat === k} onClick={() => change("category", cat === k ? "" : k)}>
                {v}
              </button>
            ))}
          </div>
        </div>
        <div className="subline">
          <span className="micro" role="status">
            {pad(results.length)} / {pad(works.length)} WORKS
          </span>
          <div className="views">
            <button aria-pressed={!grid} onClick={() => change("view", "")}>
              LIST
            </button>
            <button aria-pressed={grid} onClick={() => change("view", "shelf")}>
              GRID
            </button>
          </div>
        </div>
        <div id="records" className={grid ? "shelf" : "list"}>
          {results.map((w, i) => {
            const mark = clientMarks[w.id]
            const art = image(w)
            const badge = mark ? <span className={"thumb client-mark " + mark} aria-hidden="true" /> : null
            return (
              <details
                id={w.id}
                key={w.id}
                name="work"
                onToggle={(e) => {
                  if (grid && e.currentTarget.open) e.currentTarget.scrollIntoView({ block: "nearest" })
                }}
              >
                <summary>
                  <time>
                    <span>{i && w.year === results[i - 1].year ? "" : w.year}</span>
                    <em>{w.year || ""}</em>
                  </time>
                  {badge || (
                    <span className="thumb">
                      {art ? <img src={art} alt="" loading="lazy" /> : <b>{pad(works.indexOf(w) + 1)}</b>}
                    </span>
                  )}
                  <span className="credit">
                    <strong>{w.title}</strong>
                    <em>{by(w)}</em>
                  </span>
                  <span className="role">{w.categoryLabel || w.roles.join("・")}</span>
                  <span className="plus" aria-hidden="true" />
                </summary>
                <div className="expandedWork">
                  <div>
                    {w.artworks
                      ? w.artworks.map((a) => (
                          <figure key={a.src}>
                            <img alt={a.alt} src={a.src} loading="lazy" />
                            <figcaption>{a.label}</figcaption>
                          </figure>
                        ))
                      : badge || (art && <img src={art} alt={w.title} loading="lazy" />)}
                  </div>
                  <div>
                    <small>
                      {[w.year, w.format, w.collectionTitle, w.genre, w.label]
                        .filter(Boolean)
                        .join("　 /　 ")}
                    </small>
                    <p>{w.summary}</p>
                    <p>{w.roles.join("・")}</p>
                    <Links work={w} />
                    {w.id === "otobank-audiobook-audio" && <BookList reports={reports} />}
                  </div>
                </div>
              </details>
            )
          })}
          {!results.length && (
            <div className="empty">
              条件に一致するものはありません。<a href="/archive#index">条件をクリア</a>
            </div>
          )}
        </div>
      </section>
      <a
        href="https://yosakoi.united-studio.com/archive"
        rel="noopener noreferrer"
        target="_blank"
        className="nextSection matsuri"
      >
        <span>Yosakoi Works</span>
        <small className="lit">YOSAKOI ARCHIVE</small>
      </a>
    </>
  )
}
