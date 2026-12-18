# Core｜現行デザインと継承記録

[全社の管理索引](https://github.com/tetsufujiki/usi-creative-system/blob/74377188f6d6bce271458b90da80ade27cbcfae1/USDL_INDEX.md) ｜ サイト固有・版番号なし。固定版は参照用で、アプリから読み込まない。通信不可時は取得済みの usi-creative-system で git show 74377188f6d6bce271458b90da80ade27cbcfae1:USDL_INDEX.md を読む。未取得なら固有資料の確認まで。

## 採用基準
企業・制作者が「何を一緒に作れるか」を作品から判断する企業サイト。知的な編集のリズムを優先し、予約LPの強い訴求に置き換えない。短い見出しと具体的な実績で語る。

- --background #FAF7F1、--foreground #232C3B、--surface 白、--accent #3C6FB7、--radius 0.5rem。Zen Kaku Gothic NewとGeist Mono。components/section-heading.tsx の英字は11px・字間0.3em、日本語は2xl→md:3xlの太字。
- components/site-header.tsx は上限1440px、h-16→lg:h-20、横px-4→8→12→16。ロゴタイプの間隔（174cb1d）とトップ復帰（032889e）を保つ。site-footer.tsxとの帰属表示を揃える。
- components/orbital-core.tsx の運動と、news-list.tsx、archive-card.tsxの写真・読み物の静けさを分ける。640/1024/1120前後でカードの流れ、長い見出し、動画プレビューとリンクの操作を確認。

## 変更履歴
2026-12-18 JST｜[基準実装 3232073](https://github.com/tetsufujiki/usi-core/tree/3232073f2ab0fda06fefabcb211e21ae874ec684)。GitHub Production 8655442984 success、[公開トップ](https://united-studio.com/) HTTP 200。既存の正式採用表現を維持するため記録。全画面の視覚試験や全草案の採用を意味しない。共通原則の一括適用なし。

[CSS](app/globals.css)・[書体](app/layout.tsx)・[構成](app/page.tsx)が値の確認先。重要な改定は日付／対象・理由／値と例外／実装SHA／検証／公開確認日・未反映事項を追記。軽微な修正はコミット履歴で足りる。
