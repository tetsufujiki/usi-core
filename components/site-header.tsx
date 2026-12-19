import { navItems } from "@/lib/site"
import { wordmarkClassName } from "@/lib/wordmark-font"
export function SiteHeader() {
  return (
    <header className="site-header sticky top-0 z-50">
      <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between px-4 md:px-8 lg:h-20 lg:px-12 xl:px-16">
        <a
          href="#map"
          className={`${wordmarkClassName} flex min-h-11 items-center gap-3 whitespace-nowrap text-foreground`}
        >
          <span aria-hidden="true" className="header-logo-dot size-2 shrink-0 rounded-full" />
          UNITED STUDIO INC
        </a>
        {/* Desktop nav */}
        <nav aria-label="メインナビゲーション" className="hidden md:block">
          <ul className="flex items-center gap-1">
            {navItems.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href === "/#map" ? "#map" : item.href}
                  className="flex min-h-11 items-center rounded-md px-3 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:text-foreground"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        {/* Mobile menu button */}
        <button
          type="button"
          className="flex size-11 items-center justify-center rounded-md text-foreground md:hidden"
          aria-expanded={false}
          aria-controls="mobile-nav"
        >
          <span className="sr-only">メニューを開く</span>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            className="size-5"
          >
            <path d="M4 7h16 M4 17h16" />
          </svg>
        </button>
      </div>
    </header>
  )
}
