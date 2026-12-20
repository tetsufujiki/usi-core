"use client"
import { useEffect, useRef, useState } from "react"
import { wordmarkFont } from "@/lib/wordmark-font"
import { navItems } from "@/lib/site"
function extent() {
  return Math.max(1, document.documentElement.scrollHeight - innerHeight)
}
export function EditionNav({ page }: { page: string }) {
  const [open, show] = useState(false)
  const mast = useRef<HTMLElement>(null),
    rail = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const track = () => {
      const max = extent(),
        slider = rail.current!
      const compactEnd = page === "contact" || page === "archive" || page === "news" || page === "company"
      mast.current!.classList.toggle("small", scrollY > 32 && (compactEnd || max - scrollY > 18))
      slider.value = String((1000 * scrollY) / max)
      slider.style.setProperty("--position", Number(slider.value) / 10 + "%")
    }
    const close = (e: PointerEvent) => {
      if (!mast.current?.contains(e.target as Node)) show(false)
    }
    const observer = new ResizeObserver(track)
    observer.observe(document.body)
    document.addEventListener("pointerdown", close)
    window.addEventListener("scroll", track, { passive: true })
    window.addEventListener("resize", track)
    track()
    return () => {
      observer.disconnect()
      document.removeEventListener("pointerdown", close)
      window.removeEventListener("scroll", track)
      window.removeEventListener("resize", track)
    }
  }, [page])
  return (
    <header
      ref={mast}
      className={open ? "open" : ""}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          show(false)
          mast.current?.querySelector("button")?.focus()
        }
      }}
    >
      <div className="inner">
        <a style={wordmarkFont.style} className="brand" href="/">
          <i />
          UNITED STUDIO INC
        </a>
        <button
          aria-label="メニュー"
          aria-expanded={open}
          aria-controls="global"
          className="hamb"
          onClick={() => show(!open)}
        >
          <b />
          <b />
        </button>
        <nav id="global">
          {navItems.map((n) => (
            <a key={n.href} href={n.href} aria-current={n.href === "/" + page ? "page" : undefined}>
              {n.label}
            </a>
          ))}
        </nav>
      </div>
      <input
        id="seek"
        type="range"
        ref={rail}
        min="0"
        max="1000"
        defaultValue="0"
        aria-label="ページ内を移動"
        onInput={(e) =>
          scrollTo({ top: (extent() * Number(e.currentTarget.value)) / 1000, behavior: "instant" })
        }
      />
    </header>
  )
}
