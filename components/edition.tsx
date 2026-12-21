import { EditionNav } from "./edition-nav"
import { PrismFooter } from "./prism-footer"

// Seed before first paint, once per visit. Both halves of the ray share a clock.
const foldPhase = `(() => {
  const style = document.currentScript.parentElement.style;
  const fold = document.currentScript.parentElement;
  for (const name of ["travel", "spread", "fan", "ray"]) {
    style.setProperty("--" + name + "-phase", String(-2 * Math.random()));
  }
  if (!fold.closest(".contact")) return;
  // Hold the seeded frame while fonts and page layout settle.
  fold.dataset.warming = "";
  const start = () => requestAnimationFrame(() => requestAnimationFrame(() => {
    if (!fold.hasAttribute("data-warming")) return;
    const layers = fold.getAnimations({subtree: true});
    const ramp = (rate) => layers.forEach(layer => layer.updatePlaybackRate(rate));
    ramp(.025);
    delete fold.dataset.warming;
    const begin = performance.now();
    const accelerate = now => {
      const t = Math.max(0, Math.min(1, (now - begin) / 1500));
      ramp(.025 + .975 * t * t * (3 - 2 * t));
      if (t < 1 && fold.isConnected) requestAnimationFrame(accelerate);
    };
    requestAnimationFrame(accelerate);
  }));
  const deadline = setTimeout(start, 900);
  const ready = () => document.fonts.ready.then(() => {
    clearTimeout(deadline);
    if (fold.hasAttribute("data-warming")) start();
  });
  if (document.readyState === "complete") ready();
  else window.addEventListener("load", ready, { once: true });
})()`

export function Edition({
  page,
  children,
  title,
}: {
  page: string
  children: React.ReactNode
  title?: string
}) {
  const movingFold = page === "contact" || page === "company"
  return (
    <div className={"edition-shell " + page}>
      <link rel="stylesheet" href="/prism-edition.css" precedence="prism" />
      <EditionNav page={page} />
      <main id="main-content">
        {title && (
          <section className="intro">
            <div className="fold" aria-hidden="true" suppressHydrationWarning={movingFold}>
              {movingFold && <script dangerouslySetInnerHTML={{ __html: foldPhase }} />}
              <i />
              <b>{page === "contact" && <span className="glass-edge"><span className="glass-light" /></span>}</b>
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
