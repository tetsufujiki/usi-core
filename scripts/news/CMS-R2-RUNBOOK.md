# CMS public image cutover (Core only)

The server-rendered CMS media registry is `lib/news/cms-media-manifest.json`. Preserve existing entries. `cms-pilot` keys, unverified objects, and non-CMS origins never enter the renderer. The original WordPress URL is preserved as the last image fallback. Open Graph and image sitemap use the verified immutable original; BlogPosting's image is emitted only for a registered cover. Existing authored News and unmigrated posts use their current paths.

## 公開画像の配置規則（Codex・手作業共通）

対象は公開許可済みの `usi-core-media` と `https://media.united-studio.com/` のみ。ルート直下、試験用接頭辞、私的な素材、契約前の音源、未確認の添付は不可。FILE EXCHANGEの非公開バケット・認証・キャッシュ・ライフサイクルは共用しない。

| 用途 | キーの例・規則 |
| --- | --- |
| WordPress由来の公開ファイル | `news/cms/v1/original/<sha先頭2桁>/<sha256>.<ext>` |
| 同じ画像の表示用WebP | `news/cms/v1/display/<sha先頭2桁>/<sha256>-w<幅>.webp` |
| 新しい自社NEWS | `news/<slug>/<cover または body-N>-<sha256先頭24桁>-<幅>.webp`。slug の cms は予約語。 |
| 『暁』告知の旧JPEGの互換コピーのみ | `news/kokushimusou-akatsuki-budokan/<cover または body-1>-<sha256>-<幅>.jpg` |
| 作品カタログ専用（将来） | `works/<作品の固定ID>/<cover または gallery-N>-<sha256>-<幅>.<ext>`。専用の検証・登録経路を用意するまでNEWSコマンドを流用しない。 |

イベント告知は被写体にかかわらずNEWS。作品ページを主な掲載先とするジャケット等は作品用。同一素材を別ページでも使う場合、公開許諾範囲とハッシュを確認し、同一用途・仕様なら既存キーを参照する。原稿追加はREADMEの `pnpm news:media` を使用し、静的OG画像・障害時のローカル画像も維持する。作品専用の原本は非公開で保管し、公開用には確認したファイルだけを使用する。

### 公開と整理の手順

1. CMS・Git・公開HTMLの src、srcset、リンク、OGP、JSON-LD、サイトマップを調べ、使用記事、旧URL、公開許可、照合したSHA-256、MIME、寸法、容量、メタデータ判定、移行先を台帳に記録する。公開配信バイトがRESTの記録と違う場合、元のアップロード原本の保存完了とはみなさない。配信版と保全用原本は別に管理する。
2. 対象専用の短期キーで、ハッシュ付き新規キーにのみ条件付き作成。412は既存内容を読み戻し、一致する場合だけ再利用。不一致は中止する。既存オブジェクト、DNS、バケット設定は変更しない。
3. HTTPSで2回読み出し、HTTP 200、ハッシュ、Content-Type、寸法、デコード、Cache-Controlとキャッシュ挙動を照合。検証済みのパスだけを登録する。最大のWebPが小さい場合は `includeFullSize: true` で原本を大画面用候補に含める。未確認の画像は従来経路を残す。
4. 全記事・TOP・一覧をローカルで比較してから公開承認を得る。問題があれば参照先差分だけを戻す。旧URLは互換配信用に残す。SNS・外部リンクはリポジトリ検索だけでは判断できない。
5. ルート直下と `cms-pilot/` の整理は本移行後。参照元・アクセス記録・旧URLごとの代替配信を確認し、外部リンクの維持と切り戻しが可能な場合のみ削除を別途申請する。古い画像を一括転送・自動削除しない。

## Prepare and stage

1. Keep private working bytes outside this repository on restricted storage. Run `node scripts/news/audit-cms-media.mjs LEDGER AUDIT_DIR [NEW_REQUEST_LIMIT]`. This checks only Core-linked records present in the public REST inventory. It uses exact HTTPS paths, one request at a time, saves the journal after every record, and stops on 429/503. Do not use it as publication approval. Identify discrepancies from trusted CMS/host records rather than retrying repeatedly.
2. Explicitly select up to 30 vetted source paths. Use a JSON file with `version: 1` and `approved` entries specifying `path`, `digest`, and `reviewedMetadataFlags` (empty if absent). Confirm that each is intended for public use, visually inspect it, confirm rights, and individually inspect any metadata before adding it to this file. Do not remove signature or rights information merely for compression. Where a source requires private retention or the REST byte count doesn't match, hold it for a separately validated recovery/redaction decision.
3. Run `node scripts/news/migrate-cms-media.mjs prepare AUDIT_DIR LEDGER APPROVAL_JSON BATCH_DIR`. It uses only exact reviewed bytes, deduplicates keys, generates role-appropriate uncropped WebP (with transparency), and leaves all uploads untouched. Inspect `plan.json` and compare quality against the input, including small text and dark gradients.
4. Grant the runner only a short-lived, bucket-scoped R2 S3 credential via a secret provider. The command reads `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY` from process memory. `R2_SESSION_TOKEN` is only for separately issued temporary S3 API credentials; the dashboard's 24-hour User API token needs just its S3 Access Key ID and Secret Access Key, not its REST token value. Never paste values into chat or commit a secret file; never use Reserve/FILE EXCHANGE credentials. Run `node scripts/news/migrate-cms-media.mjs upload BATCH_DIR 6` for the first batch and inspect `upload-journal.json`. Missing or malformed dashboard credentials fail before any request. The bulk wrapper adds a read-only bucket check before the first write. It only records fixed S3 diagnostic labels, never raw error bodies. No DELETE or unconditional PUT exists. Existing keys return 412 and must match the reviewed digest; their metadata is not altered. Continue with the same directory after a pause.
5. Confirm two matching HTTPS responses, type, dimensions, immutable headers and edge behavior per object. Review `verified-registry-additions.json` and merge only its verified mappings into the Core registry on a review branch (manual, never automatically deployed). Compare actual production-format URLs in a protected preview before requesting deployment approval.

## Naming, cache, and rollback

`news/cms/v1/original/<two-hex>/<sha>.<ext>` is an exact duplicate; `news/cms/v1/display/<two-hex>/<sha>-w<width>.webp` is an uncropped derivative. New bytes/version produce a new key. Keep old keys and aliases; do not overwrite or delete. Prefer explicit object `Cache-Control: public, max-age=31536000, immutable`; the four-hour policy measured on the `cms-pilot` namespace is a separate baseline. If the public zone overrides the header, halt registration; propose any exception only for hostname `media.united-studio.com` plus prefix `/news/cms/v1/`, and obtain separate approval. Never purge all cache or modify other services. Mutable aliases, if later needed, keep their separate TTL/redirect policy.

Roll back by reverting only the published registry change or the previous application deployment, leaving both bucket contents and WordPress untouched. Keep the prior CMS source available until distribution, reference coverage, old link preservation, and recovery are proven. Measure Vercel `usi-core` image transformations/logged `/_next/image` against the same weekday window; compare R2 Class A/B, CDN cache, image bytes, and LCP. No deploy or redirect action is performed by the scripts.
