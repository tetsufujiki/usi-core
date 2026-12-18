# Core 非公開検証専用
Node 24、pnpm 11。pnpm install --frozen-lockfile --ignore-scripts → node delivery/build.mjs → node delivery/check.mjs <Wrangler JSの場所>。検証専用Workerのみ。最大15分、検証認証必須、noindex/no-store、外部計測遮断。実メール・実鍵なし。無認証404。配信直後に旧世代の認証拒否を観測、GETだけ待機。検証版を本番転用しない。

NEWSの正本はGit。WordPress同期は両方とも停止を維持。PRで追加・変更・非公開対象の一覧差分と削除URLの代替先を照合し、ページ・画像・構造化データ・サイトマップと転送を一世代として検査。承認した差分以外の欠落、空データ、ビルド失敗で配信しない。変更検知はActionsで対象パスを限定、直前の正常版と出力ダイジェストが同一なら配信省略。失敗通知はActions。巻戻しでは非公開対象を再掲しない。定期CMS取得は不要。

残件：一覧17ページの自動算出、Archiveのスクロールとクライアント遷移、既存Next転送全件と末尾スラッシュ、画像事前最適化、PC・実機、計測、問い合わせ実認証・IP別制限・本番配送。検証用は同一検証者の10分3回を再現する単一窓。contact.tsは比較用であり本番前に元ルートと共通化する。
