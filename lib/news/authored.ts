import type { NewsItem } from "./types"

type AuthoredNewsItem = Pick<
  NewsItem,
  "slug" | "title" | "date" | "category" | "body" | "excerpt"
>

/** New articles are maintained here and published from GitHub. Add images with pnpm news:media. */
export const authoredNews: AuthoredNewsItem[] = []
