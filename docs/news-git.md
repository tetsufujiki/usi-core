# NEWS Git 運用手順

## 記事を用意する

最新 main から記事ごとのブランチを切る。下書きはローカルまたは閲覧制限を確認した下書きPRで管理する。未来の日付でも自動で非公開にはならない。公開前の機密素材を公開R2に置かない。

- 新規：lib/news/authored.ts の authoredNews に下記形式のオブジェクトを追加。slug は英小文字・数字・ハイフンのみ、既存記事・転送元との重複禁止。date は実際の公開日。body はHTMLではなく段落の配列。
- 編集：既存のGit記事は同じ配列、武道館「暁」は lib/news/mock-data.ts。slug、公開日、href は維持。修正に伴う日付は事実が確認できる場合のみ記録。
- 旧192件：両同期の停止後のみ lib/news/generated/posts.json の wpId を照合して対象レコードを修正。contentHtml は信頼できる静的HTMLのみ。スクリプト・イベント属性・外部埋め込み禁止。wpId、newSlug、originalPath、publishedAt、redirects.json は維持。lib/news/index.ts の上書きと mock-data.ts の同一記事も確認。CMS由来の画像パスはR2台帳の照合キーなので一括置換しない。未登録のCMS画像を追加しない。

```ts
{ slug: "example-news", title: "記事の見出し", date: "2026-12-13",
  category: "info", excerpt: "記事固有の要約", body: ["最初の段落", "次の段落"] }
```

## 画像と公開

1. 画像の権利・位置情報・シリアル等を確認。新規・authored記事は [READMEの画像登録手順](../README.md#新規記事の画像をr2へ登録する) で cover、body-1 等を指定。WebP生成とHTTPS照合を経て news/<slug>/ に配置。認証情報・未処理の原本はコミット禁止。旧記事には authored-media.json が自動適用されないため、旧記事の画像変更は別途レビューし、実際の表示先を確認する。
2. 原稿、lib/news/authored-media.json と public/news-media/authored/ の必要な差分だけを確認。pnpm typecheck、node --test scripts/news/*.test.mjs、pnpm build、git diff --check。同期コマンドは実行しない。
3. ブランチをpush、main向け下書きPRに変更URLと画像の有無を記載。Vercel PreviewでPC・スマホのTOP新着、NEWS一覧、詳細、前後記事を確認。新着は日付順。R2のsrcset、alt、画像失敗時の静的代替を確認。
4. app/news/[slug]/page.tsx のメタデータ、components/json-ld.tsx のBlogPosting、app/sitemap.ts を確認。公開URLのcanonical、タイトル、要約、画像付きならOG画像・画像サイトマップを生成HTMLと /sitemap.xml で照合。
5. 承認後のみマージ。Vercel本番成功後、公開URLのHTTP 200、同じ項目、CMS通信なしを再確認。問題時は該当PRをrevertし、旧R2キーを残す。

## 旧同期と復旧

2026-12-13 に公開192件と転送192件を照合し、GitHub Actionsの sync-news.yml（定期・手動）と cms-news-sync.yml（手動）を無効化。定期トリガーを外し、両ジョブの実行条件を常に偽、権限を読み取り専用に設定。下書きは取り込まない。

復旧用に定義と変換コードは保持。pnpm cms:update、pnpm news:sync、スクリプト直接実行はいずれも通信・書き込み前にエラー終了する。旧版（852548e以前）の同期を実行するとGitでの編集が失われるため禁止。誤更新時は直前の正しいコミットと比較し、記事単位で修正PRを作成。同期再開には別承認が必要。通常ビルドにWordPress認証情報は不要。
