import { cmsImagePath } from "./cms-media"

// Only the two unavailable image-only links in the imported Sumire no Sora
// announcement. Keep every surrounding paragraph, store URL and link attribute.
export function replaceSumireStoreIcons(html: string): string {
  const stores = {
    "icon-round-steam.png": ["https://store.steampowered.com/app/1335230/_/", "Steamで見る"],
    "icon-round-switch.png": ["https://store-jp.nintendo.com/list/software/70010000032381.html", "Nintendo Switch版を見る"],
  } as const
  return html.replace(/(<a\b[^>]*>)\s*<img\b[^>]*\bsrc="([^"]+)"[^>]*\/?>\s*(<\/a>)/gi, (full, start: string, src: string, end: string) => {
    const path = cmsImagePath(src.replaceAll("&amp;", "&"))
    const name = path?.match(/^\/wp-content\/uploads\/2021\/04\/(icon-round-(?:steam|switch)\.png)$/)?.[1]
    if (!name || !Object.hasOwn(stores, name)) return full
    const [href, label] = stores[name as keyof typeof stores]
    if (!start.match(/\s+href="([^"]+)"/i) || start.match(/\s+href="([^"]+)"/i)?.[1] !== href) return full
    return start + label + end
  })
}
