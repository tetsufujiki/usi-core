<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## USDL｜デザイン変更前
[サイト固有基準](USDL.md)から固定版の共通管理索引と該当章を参照し、対象画面の資料・履歴を読む。通信不可時は同じSHAの手元の原典を使い、不足時は推測で改定しない。
2026-12-18時点で正式採用・本番反映した対象サイトの表現を守る。利用者、役割、現行の良さ、変更理由を確認し、理由のある箇所だけ改善する。他サイトや旧仕様の配色・部品を機械的に移植しない。大幅変更は架空データで現行と提案をPC・スマホで比較し、採用後に実装・検証する。重要な変更は固有資料と履歴を更新し、実装コミットと公開確認日を別々に記録する。実験・不採用案・表示不具合は基準にしない。

## USDL 自動更新
毎回、作業中のブランチと最新mainの設計差分を確認する。2026-12-18は初期基準。以後は最新の正式採用かつ公開確認済みの基準を守る。
正式採用・検証済みの配色、書体、レイアウト、動き、部品、メール等の意味のある変更は追加指示なしで同じ作業内にUSDL.mdの履歴と該当資料を更新する。未公開は現行基準に混ぜず公開待ちとする。公開を確認後、日付・理由・対象・実装SHA・検証結果を記録し、[台帳手順](https://github.com/tetsufujiki/usi-creative-system/blob/main/AUTOMATION.md) に従い下書きPRを用意する。共通原則は変更せず提案に留める。
軽微な文言・原状復帰・記事追加・非UI処理は原則対象外。完了報告に「USDL：更新／対象外／保留」と理由、未処理事項を含める。作業範囲の制限を優先し、公開・マージは自動承認とみなさない。

## 配信検証
[運用手順](https://github.com/tetsufujiki/usi-infrastructure/tree/63095b90ceb179786618c9a8a204a4cc10ca3917) と最新台帳を参照。NEWSはGit正本。WordPress同期を再開しない。delivery/ は模擬専用で本番転用禁止。
Cloudflare候補は edge/。PR検査は検証版のみ。公開前に運用台帳のDNS・メール独立性、www転送、直前の復旧版、成果物ハッシュを照合。試験用Workerを復旧先に使わない。
NEWS追加・修正・非公開はGitのPRのみ。旧同期2本の無効状態を維持し、REST再取得・定期実行・手動実行で既存記事を上書きしない。公式配信の運用記録は [配信台帳](https://github.com/tetsufujiki/usi-infrastructure/blob/main/README.md)。usi-core-static はルート専用、usi-core-www はwww専用308。DNS・経路を自動上書きしない。
正式配信は Cloudflare usi-core-static / usi-core-www。Actionsは検査用で、main統合だけで公開完了としない。配信版と公開応答を照合し [運用台帳](https://github.com/tetsufujiki/usi-infrastructure/blob/main/README.md) に記録。Vercelは復旧用に保持し自動配信を再開しない。
