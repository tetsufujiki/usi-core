"use client"
import type { CSSProperties } from "react"
import { PressPhoto, headlines, type Story } from "./press-photo"
import { Search, useFilters, clean } from "./edition-filter"

const colors: Record<string, string> = {
  studio: "#147991",
  works: "#a64566",
  yosakoi: "#be4329",
  company: "#594eb5",
  release: "#825e21",
}
const pad = (n: number, l = 2) => String(n).padStart(l, "0")
const date = (n: Story) => n.date.replaceAll("-", ".")
const bars = Array.from({ length: 46 }, (_, i) => (
  <i
    key={i}
    style={
      {
        "--j": i,
        "--u": (Math.sin(i * 0.24) + 1) * 0.16 + 0.49,
        "--v": (Math.cos(i * 0.24) + 1) * 0.21 + 0.56,
      } as CSSProperties
    }
  />
))

export function NewsIndex({
  entries,
  initial,
  perPage,
}: {
  entries: (Story & { search: string })[]
  initial: number
  perPage: number
}) {
  const { params, q, change } = useFilters(initial > 1 ? { page: String(initial) } : {})
  const cat = params.get("category"),
    year = params.get("year") || "",
    grid = params.get("view") === "grid"
  const results = entries.filter(
    (n) =>
      (!cat || n.category === cat.toLowerCase()) &&
      n.date.startsWith(year) &&
      (!q || clean(n.title + n.category + date(n) + n.search).includes(clean(q))),
  )
  const total = Math.ceil(results.length / perPage)
  const page = Math.max(1, Math.min(total, Math.floor(Number(params.get("page"))) || 1))
  const start = (page - 1) * perPage,
    list = results.slice(start, start + perPage)
  const first = list[0],
    label = first ? headlines[first.slug]?.at(-1) || first.category.toUpperCase() : ""
  const pageUrl = (i: number) => {
    const url = new URLSearchParams(params)
    if (i === 1) url.delete("page")
    else url.set("page", String(i))
    return "/news" + (url.size ? "?" + url.toString() : "") + "#news-list"
  }
  return (
    <div className="inner edition">
      <div className="newsTitle">
        <h1>NEWS</h1>
        <div className="spectrum" aria-hidden="true">
          {bars}
        </div>
        <span className="micro">
          UNITED STUDIO
          <br />
          {entries.at(-1)?.date.slice(0, 4)}　—　{entries[0]?.date.slice(0, 4)}
        </span>
      </div>
      <div className="toolrow" id="news-list">
        <label>
          <select aria-label="年" value={year} onChange={(e) => change("year", e.target.value)}>
            <option value="">ALL YEARS</option>
            {[...new Set(entries.map((n) => n.date.slice(0, 4)))].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label>
          <select
            aria-label="分類"
            value={cat?.toLowerCase() || ""}
            onChange={(e) => change("category", e.target.value)}
          >
            <option value="">ALL TOPICS</option>
            {[...new Set(entries.map((n) => n.category))].map((v) => (
              <option key={v} value={v}>
                {v.toUpperCase()}
              </option>
            ))}
          </select>
        </label>
        <Search placeholder="記事を検索" value={q} onChange={(v) => change("q", v)} />
        <div className="views">
          <button aria-pressed={!grid} onClick={() => change("view", "")}>
            INDEX
          </button>
          <button aria-pressed={grid} onClick={() => change("view", "grid")}>
            GRID
          </button>
        </div>
      </div>
      <div id="paper" className={grid ? "grid" : "index"}>
        {!first ? (
          <div className="empty" role="status">
            条件に一致するものはありません。
            <a className="lit" href="/news">
              条件をクリア
            </a>
          </div>
        ) : (
          <>
            {!grid && (
              <div className="pinned">
                <a
                  key={first.slug}
                  className="front"
                  href={first.href}
                  style={
                    {
                      "--accent":
                        ["#f9b1a4", "#ffd6ae", "#9deaf3", "#ffd279"][entries.indexOf(first)] || "#ddd8ff",
                    } as CSSProperties
                  }
                >
                  <PressPhoto
                    item={first}
                    priority
                    sizes={first.slug === "20th-anniversary"
                      ? "(max-width: 960px) 88vw, min(48vw, 827px)"
                      : "min(88vw, 1530px)"}
                  />
                  <div className="print" />
                  <div className="marking micro">
                    <span>UNITED STUDIO</span>
                    <span><time dateTime={first.date}>{date(first)}</time></span>
                  </div>
                  <div className="splash">
                    <b style={{ "--n": label.length } as CSSProperties}>{label}</b>
                    {first.href === "/news/20th-anniversary"
                      ? first.title.split("｜").map(part => <span key={part}>{part}</span>)
                      : <span>{first.title}</span>}
                  </div>
                </a>
                <div className="legend micro">
                  <span>
                    NO. {pad(start + 1, 3)} / {pad(results.length, 3)}
                  </span>
                  <span>
                    PAGE　{pad(page)} / {pad(total)}
                  </span>
                </div>
              </div>
            )}
            <div className="headlines">
              {list.slice(grid ? 0 : 1).map((n) => (
                <a className="headline" key={n.slug} href={n.href}>
                  <span className="thumb">
                    <PressPhoto
                      item={n}
                      sizes={grid ? "(max-width:800px) 44vw, min(30vw, 510px)" : "(max-width:800px) 24vw, min(15vw, 261px)"}
                    />
                  </span>
                  <div>
                    <div className="metadata micro">
                      <time dateTime={n.date}>{date(n)}</time>
                      <span style={{ "--color": colors[n.category] || "#594eb5" } as CSSProperties}>
                        {n.category.toUpperCase()}
                      </span>
                    </div>
                    <h2>{n.title}</h2>
                  </div>
                </a>
              ))}
            </div>
          </>
        )}
      </div>
      {total > 1 && (
        <nav id="pagination" aria-label="記事一覧のページ">
          {page > 1 && <a href={pageUrl(page - 1)}>前へ</a>}
          {Array.from({ length: total }, (_, k) => k + 1).map((i) =>
            i === 1 || i === total || Math.abs(page - i) <= 1 ? (
              <a key={i} href={pageUrl(i)} aria-current={i === page ? "page" : undefined}>
                {pad(i)}
              </a>
            ) : Math.abs(page - i) === 2 ? (
              <span key={i}>…</span>
            ) : null,
          )}
          {page < total && <a href={pageUrl(page + 1)}>次へ</a>}
        </nav>
      )}
    </div>
  )
}
