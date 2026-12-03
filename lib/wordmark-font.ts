import { Noto_Sans_JP } from "next/font/google"

export const wordmarkFont = Noto_Sans_JP({
  subsets: ["latin"],
  weight: "600",
  display: "swap",
})

export const wordmarkClassName = `${wordmarkFont.className} text-sm font-semibold tracking-[0.26em] max-[360px]:tracking-[0.2em]`
