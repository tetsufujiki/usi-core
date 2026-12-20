import { navItems } from "@/lib/site"
import styles from "./prism-footer.module.css"

export function PrismFooter() {
  return (
    <footer id="credits-end" className={styles.footer}>
      <div className={styles.row}>
        <a className={styles.logo} href="/">
          <i />
          UNITED STUDIO INC
        </a>
        <nav aria-label="フッター">
          {navItems.slice(1).map((n) => (
            <a key={n.href} href={n.href}>
              {n.label}
            </a>
          ))}
        </nav>
      </div>
      <div className={styles.fine}>
        <span>United Studio is a creative system.</span>
        <a href="/privacy">Privacy</a>
        <span>© {new Date().getFullYear()} United Studio Inc</span>
      </div>
    </footer>
  )
}
