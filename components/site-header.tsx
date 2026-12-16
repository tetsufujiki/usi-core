"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { navItems } from "@/lib/site"
import { wordmarkClassName } from "@/lib/wordmark-font"

export function SiteHeader() {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()
  const returnToTop = useRef(false)

  useEffect(() => {
    if (pathname !== "/" || !returnToTop.current) return
    returnToTop.current = false
    window.scrollTo({ top: 0, behavior: "instant" })
  }, [pathname])

  return (
    <header className="site-header sticky top-0 z-50">
      <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between px-4 md:px-8 lg:h-20 lg:px-12 xl:px-16">
        <Link
          prefetch={false}
          href="/"
          scroll={false}
          className={`${wordmarkClassName} flex min-h-11 items-center gap-3 whitespace-nowrap text-foreground`}
          onNavigate={(event) => {
            setOpen(false)
            if (pathname !== "/") {
              returnToTop.current = true
              return
            }
            event.preventDefault()
            window.scrollTo({ top: 0, behavior: "instant" })
          }}
        >
          <span aria-hidden="true" className="header-logo-dot size-2 shrink-0 rounded-full" />
          UNITED STUDIO INC
        </Link>

        {/* Desktop nav */}
        <nav aria-label="メインナビゲーション" className="hidden md:block">
          <ul className="flex items-center gap-1">
            {navItems.map((item) => (
              <li key={item.href}>
                <Link
                  prefetch={false}
                  href={item.href}
                  className="flex min-h-11 items-center rounded-md px-3 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:text-foreground"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Mobile menu button */}
        <button
          type="button"
          className="flex size-11 items-center justify-center rounded-md text-foreground md:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          onClick={() => setOpen((v) => !v)}
        >
          <span className="sr-only">{open ? "メニューを閉じる" : "メニューを開く"}</span>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            className="size-5"
          >
            {open ? (
              <>
                <path d="M5 5l14 14" />
                <path d="M19 5L5 19" />
              </>
            ) : (
              <>
                <path d="M4 7h16" />
                <path d="M4 12h16" />
                <path d="M4 17h16" />
              </>
            )}
          </svg>
        </button>
      </div>

      {/* Mobile nav */}
      {open && (
        <nav
          id="mobile-nav"
          aria-label="モバイルナビゲーション"
          className="border-t border-border bg-background md:hidden"
        >
          <ul className="flex flex-col px-4 py-2">
            {navItems.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="flex min-h-11 items-center rounded-md px-2 text-base text-foreground"
                  onClick={() => setOpen(false)}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  )
}
