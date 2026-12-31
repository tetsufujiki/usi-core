This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## 正式公開と復旧

正式配信は Cloudflare Workers の `usi-core-static`。[通常運用基準](https://github.com/tetsufujiki/usi-infrastructure/blob/main/maintenance.md)・[配信台帳](https://github.com/tetsufujiki/usi-infrastructure/blob/main/README.md) と照合する。Actions は検査用。承認された main の本番成果物と設定を確認し、対象 Worker のみ切り替える。公開応答と配信版を照合して台帳に記録する。通常の復旧先は直前の正常な Cloudflare 版。旧 Vercel は保全し、[例外復旧](https://github.com/tetsufujiki/usi-infrastructure/blob/main/handoff09.md) は別承認。通常の公開・復旧で DNS・メール・他ホストの設定を変更しない。

www の 308 転送は `usi-core-www` が担当。通常の記事変更はルート用の `edge/` を使う。`delivery/` は模擬検証専用。ビルドと公開後の照合は [NEWS Git 運用手順](docs/news-git.md) を参照。

## GitHubでNEWSを作成する

新しい記事はCodexに原稿と画像を渡し、`lib/news/authored.ts` に追加します。
既存のCMS記事と合わせて、トップページの新着、NEWS一覧、個別記事、サイトマップに反映されます。

- `slug` は、英小文字・数字・ハイフンで作る記事固有のURL名です。公開後は維持します。
- `date` は `YYYY-MM-DD`、`body` は段落ごとの文字列の配列です。
- 画像付きの記事は、原稿と元画像（JPEG / PNG / WebP）を用意し、下の手順で登録します。元ファイルや画像URLを記事データに直接追加する必要はありません。

### 新規記事の画像をR2へ登録する

先に[公開画像の配置規則](scripts/news/CMS-R2-RUNBOOK.md)を確認してください。R2直下に画像を置かず、新規NEWSは `news/<slug>/`、CMS由来は `news/cms/v1/`、作品紹介専用は `works/` に分離します。

初回のみ、[Cloudflare R2の認証設定](https://developers.cloudflare.com/r2/api/tokens/)から、`usi-core-media` バケットに限定した **Object Read & Write** の認証情報を用意します。作業用シェルの環境変数 `R2_ACCOUNT_ID`・`R2_ACCESS_KEY_ID`・`R2_SECRET_ACCESS_KEY` を安全な保管先から設定してください。認証情報はチャット、Git、ブラウザー、Vercelの設定に入れる必要はありません。

```bash
pnpm news:media example-news cover /path/to/photo.jpg "アイキャッチ画像の説明"
pnpm news:media example-news body-1 /path/to/flyer.png "チラシ画像の説明"
```

- 第1引数に記事の `slug` を指定します。本文画像は `body-1`、`body-2` のように順に登録し、本文末尾に番号順で表示されます。
- コマンドは元画像を切り抜かず、必要な幅のWebPだけを事前生成します。派生画像をR2に置き、公開URLの応答と画像データの一致を確認してから `lib/news/authored-media.json` に登録します。差し替えも同じコマンドで行え、既存R2オブジェクトは上書きしません。
- トップ・NEWS一覧・記事詳細は `media.united-studio.com` から直接読み込みます。R2の取得に失敗した場合だけ、事前変換済みの `public/news-media/authored/` の画像を使用します。この切り替えも Vercel の `/_next/image` を通しません。OG画像には静的JPEGを使用します。
- 認証情報を設定できない場合は、同じコマンドに `--prepare` を付けてファイルを生成し、Cloudflareダッシュボードから表示されたキーでアップロードしてください。その後、同じファイル・引数で `--register` を付けると、公開確認後に登録できます。
- 原稿・生成された画像情報・対応する静的フォールバックを同じPRに含め、プレビューでトップ・NEWS一覧・記事詳細を確認してから公開します。個別の差し替えを取り消すときは、対象記事の生成データとフォールバックを前の版に戻します。既存のWordPress記事とR2試験記事の配信経路は変わりません。

公開後はトップ・NEWS一覧・詳細で画像の選択先と応答を確認し、必要に応じて Cloudflare の対象ホストと R2 の使用量を同じ期間で比較する。旧配信側の利用量は現行の配信実績に含めない。

新規・既存記事の編集、公開、復旧は [NEWS Git 運用手順](docs/news-git.md) を参照してください。WordPress同期は終了し、旧記事のデータもGitで管理します。
