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
3. ブランチをpush、main向け下書きPRに変更URLと画像の有無を記載。同じコミットから `USI_STAGE=validation node edge/build.mjs` で検証版を生成。`work/edge-validation.json` の out をローカルまたは閲覧制限を確認した環境で開き、PC・スマホのTOP新着、NEWS一覧、詳細、前後記事を確認。新着は日付順。R2のsrcset、alt、画像失敗時の静的代替を確認。
4. app/news/[slug]/page.tsx のメタデータ、components/json-ld.tsx のBlogPosting、app/sitemap.ts を確認。公開URLのcanonical、タイトル、要約、画像付きならOG画像・画像サイトマップを生成HTMLと /sitemap.xml で照合。
5. 検査成功後、承認された差分のみマージ。[通常運用基準](https://github.com/tetsufujiki/usi-infrastructure/blob/main/maintenance.md)・[配信台帳](https://github.com/tetsufujiki/usi-infrastructure/blob/main/README.md) で対象と復旧先を照合し、現在の配信版を実測する。最新 main で公開対象以外の変更があればいったん止める。
6. 本番用の NEXT_PUBLIC_TURNSTILE_SITE_KEY を設定した専用環境で `USI_STAGE=production node edge/build.mjs` → `node edge/candidate.mjs`。`work/edge-production.json` のハッシュ、`work/core.jsonc` の対象、既存設定を照合。検証版と delivery/ は本番に使用しない。
7. 公開承認後、Cloudflare の `usi-core-static` のみ候補版を登録・照合して配信。www 担当の `usi-core-www` は維持。main 統合だけで完了扱いにしない。記事・一覧・トップの 200、www の 308、手順3〜4、CMS 通信なしを確認し、SHA・配信版・直前版を台帳に残す。
8. 障害時は非公開記事の再掲がないことを確認し、対象 Worker の直前正常版へ復旧して再照合。記事修正は個別の PR で反映する。旧 R2 キーと旧 Vercel は保全し、旧環境の利用は別承認。

## 旧同期と復旧

2026-12-13 に公開192件と転送192件を照合し、GitHub Actionsの sync-news.yml（定期・手動）と cms-news-sync.yml（手動）を無効化。定期トリガーを外し、両ジョブの実行条件を常に偽、権限を読み取り専用に設定。下書きは取り込まない。

復旧用に定義と変換コードは保持。pnpm cms:update、pnpm news:sync、スクリプト直接実行はいずれも通信・書き込み前にエラー終了する。旧版（852548e以前）の同期を実行するとGitでの編集が失われるため禁止。誤更新時は直前の正しいコミットと比較し、記事単位で修正PRを作成。同期再開には別承認が必要。通常ビルドにWordPress認証情報は不要。
