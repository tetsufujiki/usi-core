# Core｜現行デザインと継承記録

[全社の管理索引](https://github.com/tetsufujiki/usi-creative-system/blob/74377188f6d6bce271458b90da80ade27cbcfae1/USDL_INDEX.md) ｜ サイト固有・版番号なし。固定版は参照用で、アプリから読み込まない。通信不可時は取得済みの usi-creative-system で git show 74377188f6d6bce271458b90da80ade27cbcfae1:USDL_INDEX.md を読む。未取得なら固有資料の確認まで。

## 採用基準
企業・制作者が「何を一緒に作れるか」を作品から判断する企業サイト。知的な編集のリズムを優先し、予約LPの強い訴求に置き換えない。短い見出しと具体的な実績で語る。

### 2026-12-18 旧画面の記録（Prism対象の表示は下記を優先）
- --background #FAF7F1、--foreground #232C3B、--surface 白、--accent #3C6FB7、--radius 0.5rem。Zen Kaku Gothic NewとGeist Mono。components/section-heading.tsx の英字は11px・字間0.3em、日本語は2xl→md:3xlの太字。
- components/site-header.tsx は上限1440px、h-16→lg:h-20、横px-4→8→12→16。ロゴタイプの間隔（174cb1d）とトップ復帰（032889e）を保つ。site-footer.tsxとの帰属表示を揃える。
- components/orbital-core.tsx の運動と、news-list.tsx、archive-card.tsxの写真・読み物の静けさを分ける。640/1024/1120前後でカードの流れ、長い見出し、動画プレビューとリンクの操作を確認。

## 正式採用・公開確認済み｜Prism 38
企業サイトの入口を、個々のサービスに偏らない「創作のシステム」として強める。共通原則・他サイトへの変更なし。

- [TOP](app/page.tsx)・[動き](components/prism-motion.js)・[表現](public/prism-home.css)：直線の色面と連続変色、中央の反射とゆっくり公転する英文8項目。強弱のある動き、停止・動きの軽減、見出し拡大とスクロール位置の復元を守る。全体を移動できるヘッダーの光のバーは末尾で再び広く。
- 直近4件は走査線と大きな英文、各右下に ALL NEWS。写真は記事データから。武道館の舞台写真を主画像に、従来の告知画像は本文に残す。続く制作の記録はジャケットとタイポグラフィを主役に。最終メニューは低彩度の小さな盤と社名。
- [下層](public/prism-edition.css)：Geist Mono・Zen Kaku Gothic Newを継承。NEWSはPCも縦の流れで余白の偏りを防ぎ、一覧／グリッド・年・分類・検索を併設。Archiveは濃紺 #0e0c1b、ジャケットと抽象的な光の輪で、アナログ盤の発売と誤認させない。企業・相談・規約・記事は共通ヘッダーと読める本文を優先。

## 正式採用・公開確認済み｜Prism 46
- 全ページの入口を揃える。社名はNoto Sans JP 600、先頭はOrb、信号は #d05a1e・2秒周期。NEWSを含め位置を揃え、動きの軽減設定を尊重。フッターはウォームグレー #e9e7e0／文字 #393933。
- TOPは中央の反射を生かす白抜きUSIとREC表記。下部はチャコール、溝を間引いた白い盤、相談の帯だけプリズムを復帰。Companyは紙色の地に各サイトのOGP画像。共通順はStudio・Rec・Utattemita・Reserve・Yosakoi。
- Archiveの企業案件4件は作品IDごとに白地の公式マーク。TBS・CASIO・JLCは各社公式サイト、オトバンクは提供画像からシンボルのみ表示。年不明は空欄。NEWS見出し・本文・計測・問い合わせ処理は従来どおり。

## 正式採用・公開確認済み｜Prism 57
- TOPはプリズムの4面の速度に彩度・明度を連動。3.4秒で立ち上がり、光の余韻は長く。文字・ORBにフィルターをかけず、動きの低減を尊重。
- 社名は United Studio Inc（末尾の点なし）。共有画像は公式マークとCREATIVE COREを配した全面プリズム [A](public/core-prism-a.jpg)。
- NEWS一覧、Archive作品名、Company紹介3段落は既存のZen Kaku Gothic New 500・字間0.045emで軽やかに。作品年はAvenir Next優先で小さく。Yosakoi Worksの走査線は写真のみ。
- Companyの2面は17秒・12秒。右の面を保ち、斜めの帯は左端の振幅だけ広げて下地を見せる。Contactの動きとは分離。

## 正式採用・公開確認済み｜Prism 62
- Contact は淡い青・ミント・アプリコットの動く面を SELECT PURPOSE まで連続させ、入力の妨げにならないようフォーム手前で紙色へ戻す。Companyと同じ面の周期を使う。
- NEWS一覧は10秒の波形に合わせて帯全体の彩度を38〜100%の範囲で変化させ、音の強弱を表現。動きを減らす設定では静止する。
- Contact・Archive・NEWSは最下部での重なりを避け、上に戻るまでコンパクトなヘッダーを保持。

## 正式採用・公開確認済み｜Prism 63
- TOP下部の白いレコードと社名はモバイルのメニュー停止位置で縦中央付近へ。相談帯を広げ、全ページで[共通フッター](components/prism-footer.tsx)を使用。モバイルナビに矢印を付けない。
- Companyでも末尾でヘッダーを再拡大せず重なりを防ぐ。Archive分類は操作可能と伝わる細い枠と選択時の淡い色面を使い、作品より目立たせない。

## 正式採用・公開確認済み｜Prism 73
背景の光で各ページをつなぎつつ、用途ごとに動きの強さを変える。以下の箇所は従来の記述に優先。動きを減らす設定では静止。
- [TOP下部](public/prism-home.css)：盤の周囲はフッターと同じ紙色 #e9e7e0。面全体の回転と盤の艶を13秒で連動させる。
- [NEWS一覧](public/prism-edition.css)：HERO全体に淡い分光。10秒の波と暖色・寒色の光を重ね、束の輪郭をぼかす。
- [CONTACT・COMPANY](components/edition.tsx)：左右移動・幅・扇の開始位置を読み込み時に変える。CONTACTは各片道12・21・17秒、屈折する光の両側は同期。COMPANYは左右反転し14・25・20秒、左端まで面を延ばし反射なし。文章・フォーム・計測処理は維持。

## 正式採用・公開確認済み｜CONTACT 77
- [CONTACT](app/contact/page.tsx) の[プリズム](public/prism-edition.css)はPR #55からHERO・用途選択の2段のみ。フォーム上端で紙色に溶け込み、入力欄は白。動きの軽減設定では静止。
- 歌ってみたは詳細を説明文のUtattemitaリンク、相談を緑の光点付きLINEリンクに分ける。PCはLINE・Yosakoi・BUSINESS FORMの文字位置を揃え、スマホは縦並び。認証・配送処理は変更しない。

## 正式採用・公開確認済み｜TOP NEWS・CONTACT（PR #51）
- [TOP](components/prism-motion.js)：NEWSがHEROを覆ったら裏のプリズムとORBの描画を休止し、戻ると再開。写真4件の停止位置と緩急を保つ。
- [CONTACT](public/prism-edition.css)：面の横移動と幅を別々に動かし、屈折光は逆方向に補正。スマホではベージュの両端を斜めに広げる。[歌ってみた](app/contact/page.tsx) は従来の説明文内リンクに代え、料金・内容とLINE相談を別リンクで示す。PCで3窓口の主リンク位置を揃える。

- CONTACTの初期表示はランダムな位置で一度静止し、ページとフォントの準備後（待機上限900ms、続く描画タイミングで解除）に面と光を同時に動かす。速度や移動範囲は維持。

### CONTACT 層別アニメーション（PR #57）
初期の引っ掛かりを抑えるため、固定形状の左右の縁を別々に移動し、屈折光の位置を逆補正。暖色面は移動と拡縮で表現。待機解除時に2.5%から約1.5秒で通常速度へ。フォーム上端で背景を終える仕様と動きの軽減設定は維持。

### CONTACT モバイル（PR #59）
幅800px以下は光の面を上部 clamp(340px, 102vw, 560px) に集め、ミント・アクア・ベージュの連続したグラデーションをフォーム直前まで残す。屈折光のマスクは移動枠でなく光自体に適用する。開始位置はランダム、加速とPC表示は維持。

### NEWS・CONTACT（PR #66）

2026-12-26 JST｜[公開実装 58eb376](https://github.com/tetsufujiki/usi-core/tree/58eb37639550b115eb6829b89267e8ebc5842437)。NEWS一覧先頭の20周年のみ、SOLARの光を右へ続け、主題と副題を分離。CONTACTは旧プリズムに代え、白地に各9本の線を3組、7・9・13秒の往復片道と48秒の単色遷移。干渉を抑え、中央の発光なし。動き軽減時は静止。フォーム処理は変更なし。
Cloudflare b3cff921 100%。TOP・NEWS・20周年・CONTACT・CSSの公開応答が本番ビルドと一致。Chrome・WebKitで375/390/430/1440pxを確認。実送信は対象外。

## 正式採用・公開確認済み｜創作の入口と作品からの相談（PR #71）

- [TOP](app/page.tsx)・[動き](components/prism-motion.js)・[外周](components/prism-traces.js)：プリズムを映す白抜きUSIを中心に、8つの入口を維持。常時発光と補助コピーを抑え、光点に近づくと減速、選択時は反射で応答。固定楕円の光は2本とも右回りで、線幅と長さを保ちながら外側だけ加速する。一時停止・動きの軽減・NEWS表示中の休止を維持。
- [入口の文言](lib/site.ts)を上下で統一。TOPのジャケットは[該当作品](components/archive-index.tsx)に直接つなぎ、制作内容別の相談先と朗読者・書名で探せる作品リンクを用意。[CONTACT](app/contact/page.tsx)は録音・制作と予約を含む4窓口。NEWSは既存の構成を維持して画像の重複取得を軽減。

## 正式採用・公開確認済み｜TOP の光とプリズム

2027-01-01 JST｜[外周の光](components/prism-motion.js)の速さのピークを表示直後に移し、約2秒で落ち着く頃に[背景](public/prism-home.css)の色が広がるよう調整。彩度は18%から約2秒で55%、4秒で100%まで。通常の色の変化、右回り、軌跡の長さ・太さ、メニューの速さは維持。本番のChrome 1440px・WebKit 390pxで初動と動き軽減を確認。

## 正式採用・公開確認済み｜CONTACT の波の初動

2027-01-01 JST｜[初期位置](components/edition.tsx)・[波形](public/prism-edition.css)。ページを開く前から流れているように見せるため、旧プリズムの読み込み待ち・加速処理を撤去。7秒の波のみ往路・復路それぞれの25〜75%から始め、折り返しを避ける。ほかの波と色の開始位置は従来どおりランダム。3組の形・速度、48秒の単色遷移、動き軽減時の静止を維持。本番でChrome 1440px・WebKit 375/390/430px、フォント遅延時の動き、静止設定を確認。

## 正式採用・公開確認済み｜モバイルヘッダー

2027-01-01 JST｜[共通寸法](app/globals.css)・[TOP](public/prism-home.css)・[下層](public/prism-edition.css)。モバイルで主見出しとの強弱をつけるため、幅767px以下はヘッダーの英文社名を12px、高さをclamp(56px, 12svh - 17px, 106px)に統一。縮小時は46px（高さ550px以下のTOPは従来の44px）。従来の字間比率・ウェイト・光点・44pxのメニューボタンと、768px以上およびフッターの社名は維持。

## 正式採用・公開確認済み｜NEWS記事とオーディオブック

[記事](app/news/[slug]/page.tsx)の冒頭と本文から前後へ進めるよう、PCは左の欄、スマホはヘッダー直下にナビを配置。#594eb5で区別し、記事ナビのALL NEWSの点はぼかさない。[横スワイプ](components/news-reader.tsx)は左でOLDER、右でNEWER。画面端・縦移動・リンク操作・テキスト選択を優先。末尾の記事名付きリンクを維持。

[月別41記事](lib/news/audiobook-issues.ts)の見出しは制作＋代表書名＋年月。原著出版の新しい順、未確認は末尾。配信確認済みの作品はPC左、スマホ右に書影を置き、[Archive](components/archive-index.tsx)の月別制作記事リンクから該当作品へ。

## 変更履歴

2027-01-02 JST｜[PR #79](https://github.com/tetsufujiki/usi-core/pull/79)・[公開実装 563bcb4](https://github.com/tetsufujiki/usi-core/tree/563bcb43de0303f90e909ac0aae89c7e6f79c6e5)。前後の記事で操作位置を変えずに済むよう、[記事冒頭](public/prism-edition.css)で幅800px超のナビを左欄の上端に揃えた。本番Chrome・WebKitの幅1751/1280/801/800/390pxで4記事を確認。1751pxで149px差が0px。見出し・日付・画像位置とモバイルの追従は維持。実機Safari未確認。

2027-01-02 JST｜[PR #77](https://github.com/tetsufujiki/usi-core/pull/77)・[公開実装 f696832](https://github.com/tetsufujiki/usi-core/tree/f696832d6e5b286c0e178eb6641eb5aea8ef091d)。本番100%配信を確認。全195記事を含む247件一致。Chrome 1360・WebKit 375/390/430で書影と幅、1360/390で作品アンカーを確認。ジェスチャーは隔離環境、実機Safari未確認。

2027-01-01 20:18 JST｜[公開実装 4fb4e6a](https://github.com/tetsufujiki/usi-core/tree/4fb4e6adcc1070e548a7c15983eec488d1bf10eb)（PR #75）。モバイルの英文社名とヘッダー高を調整。Cloudflare 6393f1d1 100%、195記事を含む255件一致。WebKit 360/375/393/430/767/768px、Chrome 390/1440px。393×695のTOPで12px・高さ約67px、メニュー開閉・縮小時も確認。実機Safariは未確認。
2027-01-01 17:48 JST｜[公開実装 5420257](https://github.com/tetsufujiki/usi-core/tree/54202573ee38afa8a00e672a21d90510eb9ebb10)（PR #73）。TOPの外周光と背景の緩急、CONTACTの初動を改善。Cloudflare bb01b348 100%、195記事を含む255件一致。Chrome 1440px・WebKit 390pxで初動・動き軽減、CONTACTは375/430pxやフォント遅延時も確認。実機Safari・フォーム実送信は対象外。
2027-01-01 JST｜[公開実装 edc6213](https://github.com/tetsufujiki/usi-core/tree/edc621324c8c75344e404781c6e2732158cad8b4)（PR #71）。目的に合った入口を選びやすくし、制作実績から相談へ直接つなぐ。Cloudflare 4e117141 100%。195記事を含む255件一致。Chrome 1440px・WebKit 390pxで右回りの2本の光、4作品、全139冊、相談4窓口を確認。実機Safari・実メール送信・GA4での自然発生分は未確認。
2026-12-21 JST｜[CONTACT e33fbc3](https://github.com/tetsufujiki/usi-core/tree/e33fbc32505372fc356c24911e5e59624286f702)（PR #59）。縦長画面での色の分断を軽減。Cloudflare 525ecd53、初回9件差異後955件一致を2回確認。WebKit幅390で光398px、Chromium幅1280で870px、主要5ページ確認。実機・実送信は対象外。
2026-12-21 JST｜[CONTACT ec5b0c1](https://github.com/tetsufujiki/usi-core/tree/ec5b0c1c0d8e27e30e00d9bca670e25b4e0406b7)（PR #57）。Cloudflare 850917ee、955件一致。PC Chromium・スマホ幅WebKitで加速・フォーム境界と主要5ページ確認。実機の体感・実送信は未検証。
2026-12-21 JST｜[CONTACT 69a90c2](https://github.com/tetsufujiki/usi-core/tree/69a90c2828671fca5a1443836dd74d4f319efcda)（PR #55）。初期描画負荷の軽減を狙い、背景の高さを幅1280で1921→870px、幅390で2140→1032pxに縮小。Cloudflare dfe857db。初回39件差異、再検査955件一致。Chromium・WebKitで5ページ確認。実機の体感・実送信は未検証。
2026-12-20 JST｜[CONTACT 初期描画 4452e0b](https://github.com/tetsufujiki/usi-core/tree/4452e0b0322b68336d9fa9b865955c26906dd5d4)（PR #53）。読み込み時の引っ掛かりを軽減。Cloudflare d8c3effb 100%、955件一致。PC Chromium・スマホ幅WebKitで動き出しと5ページ確認。実機・実送信は対象外。
2026-12-20 JST｜[公開実装 9f3be9d](https://github.com/tetsufujiki/usi-core/tree/9f3be9da69324c1ca33d575816724ae787b6131b)（PR #51）。描画負荷とモバイルでの見切れ・案内重複を軽減。Cloudflare 9d1298fa 100%、公開後955件一致。PC Chromium・スマホ幅WebKitで5ページ、TOP復帰・CONTACT導線を確認。実機Safari・実送信は対象外。
2026-12-20 JST｜[CONTACT 77 公開実装 4d102dd](https://github.com/tetsufujiki/usi-core/tree/4d102dd295521963ba489d6732d54fa0923b116e)（PR #48）。Cloudflare c7119e1a 100%。公開後955件一致。PC Chromium・スマホ幅WebKitで5ページ、3つのリンクの配置、歌ってみたの2つのリンク先、白い入力欄と送信ボタン下までの背景を確認。実機Safari、実認証・送信試験は対象外。
2026-12-20 JST｜[Prism 73 公開実装 dc525fa](https://github.com/tetsufujiki/usi-core/tree/dc525fa06c8aa75dbcdb75e76c8066c625d40314)（PR #46）。Cloudflare 80881866 100%。PC Chromium・スマホ幅WebKitで5ページを確認し、公開後955件を照合、不一致なし。COMPANY左端は試作で5位置と静止設定も検証。実機Safari・メール送信は対象外。
2026-12-20 JST｜[Prism 63 公開実装 6c72d4d](https://github.com/tetsufujiki/usi-core/tree/6c72d4da40ea2eb51ad7788aa0322209ab70cd48)（PR #44）。Cloudflare 100%。PC Chromium・スマホ幅WebKitで5ページを確認。955件の照合で不一致なし。縦長画面の余白とページ間の統一感を調整。
2026-12-20 JST｜[Prism 62 公開実装 e151dfd](https://github.com/tetsufujiki/usi-core/tree/e151dfd7eae5f2650fedbd91f7fee28d3d08241f)（PR #42）。Cloudflare 100%。PC Chromium・スマホ幅WebKitで5ページを確認。955件の照合で不一致なし。問い合わせの処理や記事、他ページの末尾動作は変更しない。
2026-12-20 JST｜[Prism 57 公開実装 665f661](https://github.com/tetsufujiki/usi-core/tree/665f661f70e15c09c98d67ab6ba5787ab49ee55d)（PR #40）。Cloudflare 100%。PC Chromium・スマホ幅WebKitで5ページを確認。955件の照合で不一致なし。Contact背景は従来どおり。上記の表示調整とNEWSの分類訂正（RELEASE 4件、STUDIO 14件）。記事本文とURLは維持。
2026-12-20 JST｜[PR #38](https://github.com/tetsufujiki/usi-core/pull/38)・[公開実装 3440fd1](https://github.com/tetsufujiki/usi-core/tree/3440fd1dbb4cba3f3374b8accec97bde04bd1106)。[本番](https://united-studio.com/) Cloudflare 100%。PC・スマホ幅で確認。公開後954チェック（旧URL転送192件を含む）不一致なし。実機Safari・実メール送信は対象外。

2026-12-19 23:57 JST｜[PR #36](https://github.com/tetsufujiki/usi-core/pull/36)／[公開実装 b226054](https://github.com/tetsufujiki/usi-core/tree/b2260546a12e65897f45b31df5889f413fea95ea)。上記Prism 38を[本番](https://united-studio.com/)で確認。Cloudflare usi-core-static 版 fa6adf60。HTML・アセット・転送等951検査で差異なし（193記事、旧URL192件）。Chromium/WebKitでスマホ幅のメニュー、武道館写真・記事から戻る位置、PC幅のNEWS検索・Archive詳細・問い合わせフォーム表示を確認。実機Safariと実メール送信は対象外。デザインの共通版は変更なし。

2026-12-18 JST｜[基準実装 3232073](https://github.com/tetsufujiki/usi-core/tree/3232073f2ab0fda06fefabcb211e21ae874ec684)。GitHub Production 8655442984 success、[公開トップ](https://united-studio.com/) HTTP 200。既存の正式採用表現を維持するため記録。全画面の視覚試験や全草案の採用を意味しない。共通原則の一括適用なし。

[CSS](app/globals.css)・[書体](app/layout.tsx)・[構成](app/page.tsx)が値の確認先。重要な改定は日付／対象・理由／値と例外／実装SHA／検証／公開確認日・未反映事項を追記。軽微な修正はコミット履歴で足りる。
