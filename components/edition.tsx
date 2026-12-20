import { EditionNav } from "./edition-nav"
import { PrismFooter } from "./prism-footer"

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
      <PrismFooter />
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
