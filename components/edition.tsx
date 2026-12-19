import { EditionNav } from "./edition-nav"
import { navItems } from "@/lib/site"

export function Edition({
  page,
  children,
  title,
}: {
  page: string
  children: React.ReactNode
  title?: string
}) {
  return (
    <div className={"edition-shell " + page}>
      <link rel="stylesheet" href="/prism-edition.css" precedence="prism" />
      <EditionNav page={page} />
      <main id="main-content">
        {title && (
          <section className="intro">
            <div className="fold" aria-hidden="true">
              <i />
              <b />
            </div>
            <div className="inner">
              <h1>{page.toUpperCase()}</h1>
              <p>{title}</p>
            </div>
          </section>
        )}
        {children}
        {title &&
          (page === "company" ? (
            <NextSection href="/contact" label="Contact" sub="相談する" />
          ) : (
            <NextSection href="/" label="United Studio" sub="TOP" />
          ))}
      </main>
      <footer>
        <div className="inner">
          <a className="brand" href="/">
            <i />
            UNITED STUDIO INC
          </a>
          <nav>
            {navItems.slice(1).map((n) => (
              <a key={n.href} href={n.href}>
                {n.label}
              </a>
            ))}
          </nav>
        </div>
        <div className="inner fine">
          <span>United Studio is a creative system.</span>
          <a href="/privacy">Privacy</a>
          <span>© {new Date().getFullYear()} United Studio Inc</span>
        </div>
      </footer>
    </div>
  )
}
export function NextSection({ href, label, sub }: { href: string; label: string; sub: string }) {
  return (
    <a href={href} className="nextSection">
      <span>{label}</span>
      <small className="lit">{sub}</small>
    </a>
  )
}
