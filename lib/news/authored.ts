import type { NewsItem } from "./types"

type AuthoredNewsItem = Pick<
  NewsItem,
  "slug" | "title" | "date" | "category" | "body" | "excerpt"
>

/** New articles are maintained here and published from GitHub. Add images with pnpm news:media. */
export const reserveBlocks = [
  { paragraph: "「次の休みに、2時間だけ録れるかな？」" },
  { paragraph: "そう思ったときに、すぐに空き時間と料金がわかるように。" },
  { paragraph: "ユナイテッドスタジオ株式会社では、東京・板橋のレコーディングスタジオ「USI新河岸音楽工務所」の予約システム「USI RESERVE」を自社で開発・運営しています。" },
  { paragraph: "レコーディングを思い立った瞬間から、完成した音源を受け取るまで。その一つひとつの体験を、もっと自然に、もっと快適にしたい。そんな思いから生まれたシステムです。" },
  { heading: "いつでも、スタジオの空き状況を確認。" },
  { paragraph: "USI RESERVEでは、24時間いつでもスタジオの空き状況を確認し、オンラインで予約を申請できます。" },
  { paragraph: "ご希望の利用時間を選び、カレンダーから日時を選択。料金や適用される割引を確認してから、予約を申し込めます。" },
  { paragraph: "初めてレコーディングをされる方にも、繰り返しご利用いただいている方にも、わかりやすいことを大切にしています。" },
  { heading: "スマートフォンでの、小さなストレスを減らす。" },
  { paragraph: "スマートフォンで予約日時を選び、会員登録の確認メールを開いたら、別のブラウザが立ち上がった。そんな経験はありませんか？" },
  { paragraph: "もう一度カレンダーから探し直す手間を減らすため、メール認証後も、空きがあれば選んだ日時で予約手続きを続けられるようにしました。" },
  { heading: "いつものLINEで、必要なお知らせを。" },
  { paragraph: "USI RESERVEでは、ご希望の方に公式LINEを通じて、次の三つのお知らせをお届けします。" },
  { list: ["ご予約完了のお知らせ","スタジオご利用前日のお知らせ","音源納品のお知らせ"] },
  { paragraph: "LINEとの連携は任意です。連携せずにWebからご予約いただくこともできます。通知設定の変更や連携解除は、マイページからいつでも行えます。" },
  { heading: "レコーディングが終わった、その後も。" },
  { paragraph: "録音前に伴奏のデータを送りたいときも、レコーディングを終えて完成した音源を受け取るときも。対象のご予約では、USI RESERVEのマイページから制作に関わるファイルをオンラインでやり取りできます。" },
  { paragraph: "LINEに届くのは納品のお知らせです。音源はUSI RESERVEのマイページからお受け取りください。" },
  { heading: "音楽制作の現場から生まれるシステム。" },
  { paragraph: "私たちは、日々レコーディングや楽曲制作に携わっています。だからこそ、お客様がどこで迷い、どんな場面で不便を感じるのかを、制作の現場から考えることができます。" },
  { paragraph: "USI RESERVEは、そうした日々の気づきをもとに、自社で設計・開発し、改善を重ねているサービスです。" },
  { paragraph: "これからも、音楽とテクノロジーの両面から、より良い制作環境をつくっていきます。" },
  { emphasis: "音楽に集中できる、その前と、その後まで。" },
  { paragraph: "ユナイテッドスタジオ株式会社" },
]

export const authoredNews: AuthoredNewsItem[] = [{
  slug: "usi-reserve",
  title: "音楽に集中できる、その前と、その後まで。自社開発のスタジオ予約システム「USI RESERVE」",
  category: "reserve",
  date: "2026-12-26",
  excerpt: "ユナイテッドスタジオ株式会社が自社開発したスタジオ予約システム「USI RESERVE」。東京・板橋のレコーディングスタジオの空き状況確認、オンライン予約、LINE通知、音源納品までをサポートします。",
  body: reserveBlocks.flatMap(b => b.list ?? [b.heading ?? b.emphasis ?? b.paragraph!]),
}]
