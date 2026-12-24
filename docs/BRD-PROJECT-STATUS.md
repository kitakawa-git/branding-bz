# BRD / branding.bz プロジェクトステータス

> **このファイルは Claude Code・Cowork・Claude Projects の共通ハブです。**
> Claude Code: `/sync-status` スキルで更新
> Cowork: 直接読み書き
> Claude Projects: ナレッジとしてアップロード（週1回推奨）

**最終更新:** 2026-12-24
**更新者:** Claude Code（2026-12-24・**構築ツール「ビジョンマップ」を追加**。PR 確認待ち・未マージ・DB変更なし。詳細は下の「🆕 構築ツール「ビジョンマップ」を追加」）

**2026-12-22 のサマリ:** （**会社の管理者がプランや承認状態を自分で変えられた穴をふさいだ**。`companies_update_superadmin_or_own_admin` は列の制限が無く、公開 API を直接呼べば自社の plan / plan_started_at / plan_expires_at / is_demo / approval_status / competitor_flag / email_domain を書き換えられた。migration `20261222063605_security_guard_companies_operator_columns`（BEFORE UPDATE トリガー）を本番適用。本番のデモ企業で、管理者は42501で拒否・goal_period と name は可、superadmin と service_role は全列可を、巻き戻す取引で確認。アプリのコード変更なし。残り: 登録時のメール確認の追加は未着手）／以下は前回の記録：Claude Code（2026-11-24 その2・**セキュリティ再点検**。10/27 以降の追加（goals・teams の API と RLS・トリガー、brand-score/signup の改修 API）は会社照合・管理者判定・同一会社の強制がそろっており問題なし。**🔴 profiles の anon 公開を廃止**: `profiles_public_card_select`（anon が card_enabled の行＝実質68人全員・16社のメール68件・電話13件を含む全18列を一覧で読めた）を migration `20261124025055_security_drop_anon_profiles_card_select` で削除・本番適用。適用前 anon で68行→適用後0行、`/card/[slug]` は従来どおり表示（lib/public-card.ts が service_role で読む）を確認。低（任意）: 閲覧・フィードバック系4表の anon INSERT（数値の水増しは可能・漏えいなし）、check-domain でドメインから企業名がわかる（仕様）。前回更新者の記録: Claude Code（2026-11-24・**Next.js 16.4.2→16.4.6**（画像最適化の SVG すり抜け・Edge ルートの HttpOnly cookie 露出・use cache のキャッシュ漏れの修正を取り込み）＋ `npm audit fix`（互換範囲のみ・--force なし）で audit 27→3件（`9b476f2`・本番 green）。残り3件は本番に影響なし（brace-expansion は eslint 経由の開発時のみ、exceljs/uuid は修正案が 3.4.0 への降格のため見送り）。React 19.2.3 は据え置き（最新 19.3.1 はマイナー更新）。tsc 0・テスト 27・build green。本番で公開ページ・ログイン画面の 200・表示・コンソールエラーなしを確認（ログイン後の画面はセッション切れのため未確認）。lint は生成物 public/sw.js（gitignore）を除いて 127件。新ルール no-location-assign-relative-destination の警告2件（app/error.tsx・plan-required-toast.ts の意図的な全体再読み込み）は据え置き。前回更新者の記録: Claude Code（2026-11-05 その31・/sync-status）

**2026-09-23 のサマリ（その2・最新）:** **`element_relations` を自社の管理者・メンバーだけが読める形にした**（`4f92357`・本番 green）。未ログインの経路からの参照は0件（サーバー側はすべて service_role、ブラウザで読むのは superadmin 画面のみ）。⚠️ 外した直後に **anon の SELECT が0件ではなく権限エラーになった**＝`element_relations_superadmin_all` が PUBLIC 向けで、anon が実行権の無い `is_current_user_superadmin()` を評価していた。authenticated に絞って解消。実測: anon 0件／デモ企業の管理者・メンバー 2件／superadmin・service_role 42件。本番 REST に anon キーで問い合わせても `[]`。**棚卸しで `USING (true)` の SELECT が17表**。うち公開経路で使うのは6表、会社単位にすべきが9表。**さらに深刻な書き込み側**＝`companies`（INSERT/DELETE）・`profiles`（INSERT/UPDATE/DELETE）・`news`（INSERT/UPDATE/DELETE）・`value_propositions`（ALL）が、**ログインさえしていれば誰でも全行を書き換え・削除できる**。今回は塞いでいない（指示どおり一覧で止めた）。

**2026-09-23 のサマリ（その1）:** **Supabase security advisor の指摘を片付けた**（ERROR 1件・WARN 7件 → 意図して残す WARN 1件のみ）。①**9/14 の退避表4つが9日間、公開 API から読み書きできた**＝RLS 無効・anon / authenticated に SELECT〜TRUNCATE まで全権限。`news_backup_260914` には**非公開の下書き2本の本文**も入っていた。**アクセスがあったかはログの保持期間（24時間）外で確認できない**（直近24時間は0件）。RLS 有効化＋revoke で service_role のみに閉じた。退避表は9/14の決定どおり残す。②**CLAUDE.md の DB変更ルールに「退避テーブルは作成と同じSQLで RLS 有効化・revoke まで行う」を追記**。③**SECURITY DEFINER 関数5つ**（証拠の鮮度管理）から PUBLIC / anon / authenticated の EXECUTE を外した。うち `bump_de_evidence_version` は、未ログインで全社の評価を「要再評価」に見せかけられる状態だった。`is_current_user_superadmin` は10ポリシーが参照するため authenticated を残した。④`validate_element_relation_semantics` の search_path を固定。

**2026-09-14 のサマリ（その4）:** **公開サイトの文言修正（GPTレビュー §1〜§8）がすべて本番反映済み。§9（利用規約・プライバシーポリシー）は論点整理まで完了（条文は未変更）**。コード側はコミット `9e15639` `682f959` `26dc75e` `6c65fa3` `6fec760` `5ee2462` `df84ef8` `7e50f77` `3a99492` `f8e1750` `cd25bbf` `57cf6f1` `6b556d5` `3e47a22` `9cd9936`、DB 側は **§7 ニュース10記事（`news`）と §8 用語集8語（`wiki_terms`）を Cowork 側で更新済み**。実行した SQL は `scripts/news-fix-260914/` と `scripts/wiki-fix-260914/` に記録として保存（本コミット）。退避表 `news_backup_260914` / `news_after_260914` / `wiki_backup_260914` / `wiki_after_260914` は維持。⚠️ **`scripts/wiki-seed/terms.json` は未同期（別セッションの未コミット変更と衝突するため保留）＝同期するまで古い terms.json から再シードしないこと**。残りは「4. 残タスク」の その4 に集約。

**2026-09-14 のサマリ（その3）:** **公開ページの文言を実装に合わせ、スマホ幅の崩れを直した（16コミット・すべて push 済み・本番 green、最終 `9cd9936`）**。商品仕様・プラン・計算ロジックは変更なし。①**ツール画面の「連携」→「ブランド情報に反映」** `26dc75e`／条件表記 `682f959`／表記ゆれ残り `6c65fa3`／営業資料 v8 PDF `6fec760`（本番 MD5 `0623ee29…` 一致）②**トップ・/features の文言（第2弾§2〜3）** `5ee2462` `7e50f77`：計測は「そのすべてを、計測が支えます」、副CTA「機能を見る」、出典不明の「導入の声」を活用説明に③**ヘッダー** `df84ef8`（スマホのラベル折れ解消・360px未満はヘッダー右の「ログイン」を隠す）／`1e61757`（中央ナビ nowrap・表示開始 1100→**1160px**、実測で重なり0は1118px）④**文節で折り返す `components/lp/Phrases.tsx`（「|」区切りの独自記法）** `3a99492` `f8e1750` `cd25bbf`：/features 全カード・ツールカード・/inner-branding。**折り返し対策はここで終了**⑤**/inner-branding（§4）** `3a99492`：スコア＝サーベイ回答のみ（inner-score）、理解度テストは knowledge-gap で組み合わせる、を実装で確認して文言化⑥**ツール4ページ（§5）** `57cf6f1` `6b556d5`：「プロ品質」「WCAG準拠」「最適」「AIが人格を生成」を撤去、STP・ペルソナの画像出力（実装なし）を削除、カラーのCSSは「コピー」、metadata を「無料登録で利用可能」＋PDFは Standard 以上、アプリ内バッジ「AA準拠」→「AA基準（明背景）」⑦**問い合わせ・登録・表記ゆれ（§6）** `3e47a22` `9cd9936`：フッター「導入について相談する」、signup のパスワード条件常時表示、FAQ のサービス説明・サポート条件（伴走は Enterprise）、「理解度×共感ギャップ分析」に統一、Good Action投稿、「つくる」、signup ステップ表示のはみ出し（`data-stepper`）。⚠️ **未確認（ログイン要）**：AccessibilityBadge の実機表示／サービス選択画面のプラットフォームカード幅。⚠️ **§7 ニュース12記事の比較表は途中で中断**（SELECT のみ実施・本番データ未変更）。

**2026-09-14 のサマリ（その2）:** **利用条件と料金表示を実装に合わせた**（コミット「利用条件と料金表示を実装に合わせる」・**その3で push 済み・本番green**）。**商品仕様（料金・権限・回数制限）は変更していない。文言と表示のみ。**①トップのツール節「登録前でも試せる」→「無料登録で、各ツールを月3回まで。ブランディングの第一歩を、ここから。」（4ツールともログイン必須）。②ツール4ページの FAQ「無料で使えますか？」を「無料登録で月3回（毎月リセット）・カード登録不要・PDF出力と branding.bz のブランド情報への反映は Standard 以上」に。CTA のバッジ行にも同趣旨の1行（`pdfExport` / `portalSync` が free:false・standard以上:true であることを確認）。③カラーツールの対話調整「何度でも」→「1セッションあたり5ターンまで」（`FREE_LIMITS.chatTurnsPerSession=5`、`/api/tools/colors/chat` が上限で429）。④料金ページ：1人あたり目安を「50名で ¥396／5名で ¥3,960」「300名で ¥199／50名で ¥1,196」に（旧 ¥1,980 は10名時の値で想定規模と不一致）。根拠と比較範囲を確認できないコンサル費用比較（「1/10以下」は比較範囲の下限で不成立）を外し、年額と機能の表記に。Premium の CTA「フル機能で導入する」→「社内への浸透と効果測定を始める」（Enterprise 限定機能があるため）。共通事項の「（年払い割引は今後検討）」を削除。⑤スコアのプラン：FAQ のスマート名刺の回答から「アウタースコア」を削除（Standard で使えるのは閲覧数・トレンド・ランキング・マイクロFB）。トップの計測帯とプロダクト節のリードは、プラン条件を書かず断定しない形に。⚠️ **表示確認でスマホ幅に語の途中の改行が出たので、文言を変えずに折り位置だけ調整した**＝料金の1人あたり目安は「／」でだけ折る（`whitespace-nowrap` の分割）、トップの計測帯見出し・ツール節リード・プロダクト節リードはスマホ幅だけ読点・句点の後で折る。計測帯の本文は JSX の改行で「数字にします。 次の」と空白が入っていたので1行にした。**検証**＝`next build --webpack` exit 0（488ページ）・tsc 0件。Playwright で7ページ×PC 1280px／スマホ 375px の横はみ出し・ボタン文字はみ出し 0件、変更箇所をスクショで目視。grep で「登録前／登録不要／登録なし」0件、「何度でも」0件、「1,980」「1/10」0件。**TSエラー0件・console.log を含むファイル18件**。

**2026-09-14 のサマリ（その1）:** **検索流入の受け皿とCV地点を新設**（6コミット `79444c9`〜`0e38b0d`・すべて push 済み・本番 green）。①`79444c9` パーソナリティ診断の説明文を実装（Aaker 5次元＋12アーキタイプ）に統一＝トップと /features だけ旧記述「BAVと脳タイプ」が残っていた。②`986e760` **資料請求 `/document` ＋ `POST /api/document-request`**＝`contact_inquiries`（`inquiry_type='document'`・`message` は NOT NULL なので「資料請求」固定）＋Resend に相乗り。申込者へ資料リンク・社内通知の2通（失敗しても送信は成功扱い）、成功時 `downloadUrl` を返して画面でダウンロード。GA4 `document_request`。robots で `/documents/` を disallow（PDF直リンクでフォームを迂回されないため。`/document` は許可）、sitemap・フッター・料金表の下に導線。資料は `public/documents/branding-bz-service-guide.pdf`（営業資料 v6 のPDF・全16ページ）。**本番で DB 登録・メール2通・ダウンロード・GA4 を北川さんが確認済み**。③`6492b57` **インナーブランディングLP `/inner-branding`**＝「インナーブランディング ツール／理念浸透 ツール／MVV 浸透」など導入検討クエリの受け皿で、主CTAは資料DL。4つの打ち手のプラン表記は `entitlements.ts` と一致、FAQPage / BreadcrumbList は表示と同じ配列から生成、**事例・実績・独自の数字は書かない**。全CTAに `lp_cta_click`。`c814073` で見出しを「掲げるだけでは／根づかない。」で折り返し（md以上のみ）。④`b99f149` **トップの柱カードの「詳しく見る」が div で押しても何も起きなかった**のを Link 化（`pillar_click`）。ヘッダーに「資料請求」を追加。⑤`0e38b0d` **ヘッダーの資料請求が「お問い合わせ」と重なった**＝中央ナビが absolute 中央寄せで右クラスタと押し合わない。指示の1280pxを Playwright で実測すると**当たり判定が18.7px重なっていた**ため、重なり0になる約1318pxから逆算して **1320px以上で表示**（北川さん承認済み）。⚠️ **1100〜1319px ではヘッダーから資料請求に行けない**（ハンバーガーも出ない幅）。対応A/B/Cは保留（推奨A）。⚠️ **営業資料 v6（Drive `260914_branding-bz_営業資料_v6.pptx`）の p16 会社概要が「ID 株式会社」（半角スペース入り）**で登記商号「ID株式会社」と1文字違う（p15 は「ID株式会社（ID INC.）」で正しい）。**TSエラー0件・`next build --webpack` 緑・console.log を含むファイル18件**。

**2026-09-02 のサマリ（その2）:** **税表記を「税別」に統一**。`/plan`「¥19,800/月（**税別**）」に対し `/tokusho` が「表示価格は**税込み**です」で、Standard で**月1,980円・年23,760円**の食い違いがあった。**税別を正**と決定（北川さん判断）。`/tokusho` の販売価格を税別表記にし、`/plan` の共通事項の**先頭**に「表示価格はすべて税別」を追加（税表記が Standard/Premium の `priceSuffix` にしか無く、Free と Enterprise は `priceSuffix: null` で**ページ全体としての税表記が存在しなかった**ため。`/tokusho` が「各料金プランページに記載のとおり」と参照する先が弱い）。`/faq` のプラン比較の回答にも1文追加。`priceSuffix: '/月（税別）'` は**2箇所とも残している**（追加であって置換ではない）。`PlanChangeRequestDialog.tsx` は既に税別で正しいので無変更。content-audit の `/tokusho` の必須語に `税別` を追加して再発を見張る。

> ⚠️ **特商法（`/tokusho`）に実態と食い違う記述が3件残っている。文言の承認待ちのため未修正。**
> 1. **支払方法**「クレジットカード（Visa・Master・Amex・JCB）」／**支払時期**「月次（毎月自動更新・自動決済）」 — **決済実装が存在しない**。`package.json` に決済SDKの依存 0件（Stripe/PayJP/PayPal/Square/KOMOJU/GMO/Veritrans/Braintree/Adyen）、Webhook 受け口なし、`plan_expires_at` の自動更新なし。更新経路は `app/api/superadmin/company-plan/route.ts` 経由の**手入力のみ**（`app/superadmin/companies/[id]/page.tsx:390`「Stripe を入れるまでは、ここがプランを変更する唯一の手段です」）
> 2. **キャンセル・解約**「**マイページより**月次契約をいつでも解約できます」 — **マイページに解約 UI が無い**。「解約」の語は `/plan` の共通事項と `/faq` にしか無く、実行導線が存在しない
> 3. **サービス提供時期**「利用登録完了後、直ちにご利用いただけます」 — Free は正しいが、**有償プランは手動反映**なので「直ちに」ではない

> ⚠️ **有償プランの自己申込み導線も無い。** `/plan` の CTA は Free=`/signup` ／ **Standard=`/signup`** ／ Premium=`/contact` ／ Enterprise=`/contact` だが、`app/signup/page.tsx` に `plan` の語は0件で**プラン選択が無い**。Standard の CTA を踏んでも実質 Free 登録にしかならず、有償化は `plan-change-requests` に積んで手動反映する運用。

**2026-09-02 のサマリ（その1）:** **社名表記を登記商号「ID株式会社」に確定**。法人番号 **2011001105974** で確認。カナ社名（アイディ株式会社／アイディー株式会社）は登記商号ではなく、**同名の別法人が複数実在する**（6010701015728 等）ため法人名として使わない。特商法は `ID株式会社` 単独、プライバシーポリシー・利用規約の本文主語も `ID株式会社`、末尾の事業者情報ブロックは `ID株式会社（ID INC.）`（登記商号が先）。マーケティング本文の `ID INC.` は従来どおり。8-31 の「正式名称『アイディ株式会社』に直す」（`9ea43c4`）は**当時の判断であって現在の方針ではない**。あわせて 12日分・17コミットの滞留を push した。

**2026-08-25 のサマリ:** **市場調査スコアの2件の修正＋PWA更新トーストの廃止**。競合の自動抽出が「その他」「あてはまるものはない」を会社として拾い、ベンチマークと順位を汚していたのを除外。段階構成が変わった年どうしを素で引き算すると実態と逆に読める問題に、共通段階での再計算と注記を入れた。「新しいバージョンがあります」のトーストは廃止し、SW を即時有効化に切り替え。**未 push**。

**2026-08-21 のサマリ:** **本番が 504 になった middleware の修正**。matcher が全パスに掛かり、`getUser()`（Supabase Auth への往復）をタイムアウト無しで待っていたため、外部が一度ハングしただけでサイト全体が MIDDLEWARE_INVOCATION_TIMEOUT になっていた。Auth 自体は正常（p99 71ms）で、Vercel edge → Supabase 間のハングと推定。4秒のタイムアウトを付けて失敗しても素通りさせ、matcher はログインが要る経路だけに絞った。

**2026-08-16 のサマリ（その13）:** **スーパー管理の整理**。新規登録の承認を企業一覧の上のアコーディオンへ移設、企業詳細をタブ化、サイドバーに「サイト管理」の見出し。表示語を「企業」から「ブランド」へ統一（アイコンも Sparkles に）。「残存アカウントの削除」は**他社の名刺プロフィールを消せる状態**だったのでスーパー管理へ作り直して移し、溜まっていた孤立アカウント7件を片付けたうえでメニューからは外した。cospark（独自ドメインでない登録）を削除し、デモ判定の誤りも3社訂正。**すべて push 済み**。

**2026-08-15 のサマリ（その6）:** **ポータルの初回表示から Supabase への往復を1回減らした**。データ取得が3段の直列（9本並列 → 1本 → 4本並列）になっており、真ん中の目標クエリ1本のためだけに往復が増えていた。Group 2 に相乗りさせて2段に。実測はできていない（ブラウザのセッションが要るため）ので、体感の確認待ち。

**2026-08-15 のサマリ（その5）:** **セットアップ案内の一本化とダッシュボードのタブ整理**。管理画面とポータルで2種類あったセットアップ案内を `OnboardingChecklist` 1つに統一し（`surface` で面ごとの差だけ切り替え）、独立タブ `/admin/setup` に載せた。未完了のあいだはサイドバーの「ダッシュボード」もそこへ着地する。あわせて4ページ5箇所に複製されていたタブバーを `DashboardTabs` に集約（114行削除）、タブ名を「ラーニング分析／スマート名刺分析／Good Action分析」に整理。ブランドスコアの空状態が名刺を主役に説明していた誤りと、名刺配布リンクの誤りも修正。**すべて push 済み**。

**2026-08-14 のサマリ（その4）:** **プラン変更の依頼をアプリ内で受け取る／メンバー上限の実効化／名刺閲覧数の水増し修正**。アップセル面の CTA を「プラン変更をリクエストする」に変え、スーパー管理で受けて `companies.plan` を書き換える導線を作った（Enterprise 含め受け口は1つ）。定義だけあって一度も呼ばれていなかったメンバー上限を4経路すべてで効かせ、Free は5名にした。名刺の閲覧数は重複排除がRLSで無効化されていた・開発トラフィックが混ざっていた・自社閲覧を数えていた、の3点を修正し、汚れた272件を削除した。**未 push 5コミット**。

**2026-08-14 のサマリ（その1）:** **ブランドスコア画面の高速化＋スーパー管理に最終ログイン列**。集計APIの遅さは行数ではなく Supabase への往復回数だった（outer-score は7回直列）。独立した問い合わせを並列に組み替えて **outer-score 1.4〜1.6秒 → 0.10〜0.19秒／inner-score 最大2.0秒 → 0.21〜0.24秒**。あわせてスーパー管理の企業詳細に従業員の「最終ログイン」列を追加（service_role API 経由で `auth.users` を参照）。**本番 green `8640944`**（本セッションの4コミットを含む。push は別セッションが実施）。

**2026-08-06 のサマリ（その8）:** **ブランドスコアと市場調査をポータルへ／管理者の付与／CSV一括登録**。**PR #9 で main にマージ・本番デプロイ green 確認済み（`521cbc5`・deployment id `5772408830`・state=success・ref 一致）**。①**表示の共通化**＝ブランドスコアを `components/brand-score/BrandScoreView.tsx`、市場調査の結果を `components/brand-score/MarketSurveyResults.tsx` に切り出し、管理画面とポータルで共用。**派生値（総合スコア・5段階の並び・推移グラフの行）もコンポーネント側が持つ**＝呼び出し側で計算すると同じ数字が画面ごとに違う値になる。管理画面は 1,563行→1,023行、市場調査詳細は 940行→535行②**ポータルへの展開**＝`/portal` のダッシュボードにブランドスコア、`/portal/market-survey` を新設。区分ごとの表示設定に `brand_score` / `market_survey` を追加（既定は経営層・管理職に表示）③**管理者の付与・剥奪**＝`admin_users` に行が作られるのは新規登録した本人だけで、各社1人しかおらず抜けると誰も入れない状態だった。アカウント管理に「管理者」列を追加。会社は呼び出した管理者の company_id で確定・自社の members 確認・**最後の1人は外せない**④**CSV一括登録**＝読み込み→行ごとの確認→実行の3段階。解析は純関数（`lib/members/parse-member-csv.ts`・テストあり）で、壊れた行があっても全体を止めず行ごとに ok/error を返す。一度に200件まで。**パスワードは平文でファイルに載る方式**（北川さん判断）なのでダイアログに削除とパスワード変更を促す注意を常時表示⑤**市場調査の「反映する/止める」を廃止**＝実施日で推移に点が打たれるようになり、どれが現行かは実施日から決まる。「実施日が最新で3段階以上スコアが出ている調査」を自動で選ぶ⑥**スコア推移**＝サーベイ終了日・市場調査実施日にも点を打ち、記録日の点と同じ系列につないで1本の線に（塗り丸＝調査日／白丸＝記録日）。集計期間を 6ヶ月/1年/3年/5年/全期間 に変更し既定を1年へ（7日ではログが溜まらずどの会社もほぼ未計測だった。実測で30日=11点／1年=30点）。記録した日の一覧と削除を追加。以下は同日の記録：**外部の市場調査を取り込んでアウタースコアを2本立てにした**＝調査会社のGT集計表（Excel）を取り込み、市場浸透ジャーニー（認知→想起→評価→利用→推奨）としてアウタースコアに反映できるようにした。アウター＝**市場浸透0.75＋デジタル接点0.25**。名刺のアクセスログしか無かった状態（認知率83%の会社のアウターが6.0点だった）を解消。①**GT表パーサ**＝`import-gt-table.ts`。構造的な破綻以外は警告にして取り込みを止めない。実ファイル41ブロック1,608セルを error 0 / warn 0 で取り込み②**自動割り当て**＝取り込み中に5段階へ割り当てて詳細画面へ着地（人手のマッピングは時間的に無理という判断）③**母数下限 n≧50**＝認知者ベースの設問で母数27の会社が順位を歪め、ロイヤリティが「12社中2位」と出ていた（レポートは1位）。除外して調査会社のレポートと一致④**未計測を0点にしない**＝スマート名刺オフ・名刺PV30件未満はデジタル接点を null にして分母から外す⑤**5段階以外の読みどころ5つ**＝市場の期待と自社イメージ／ブランドパーソナリティ／認知経路／事業浸透度／サービス評価。設問コードではなく列見出しと設問文の言い回しで拾う（年度で番号が変わるため）⑥**カード別AI考察**＝`market_surveys.insights`⑦**市場浸透の年次推移**＝スナップショットに転記せず調査の実施日から直接組み立てる。**PR #6 で main にマージ・本番デプロイ green 確認済み（`cf97ff5`）**。以下は前日の記録：⓪**（その4・最新）分析レポートと画面の突き合わせ＋AI考察の導入**＝クライアントの分析レポート（15枚）と画面を照合し、同じデータが「4領域」と「5段階」の2軸で語られていた状態を5段階に一本化。**ダッシュボードのインナースコアも WHY/HOW/WHAT から5段階に変更**し、ダッシュボード→サーベイ詳細で軸が1本に通った。**サーベイ詳細の4カードにAI考察を追加**（`brand_surveys.insights` に保存・未生成時のみ自動生成・再生成ボタン）。生成された数値は全て画面の実測値と突き合わせ捏造ゼロを確認。あわせて記録設定を「自動/任意」の選択＋モーダルに再構成、パンくずの親をリンク化（戻る導線）、部署別スコア表を削除。**`feature/survey-report-alignment` に21コミット・未マージ／未push**。Cowork向けの**レポート修正指示**を Drive `c118_RTM/RTM_ブランド戦略会議/260805_インナーブランディング調査レポート_修正指示_v1.md` に作成済み。以下は同日の記録：①**Googleフォーム回答の取り込み**を新設（複数ファイルを1サーベイにマージ・ドラッグ＆ドロップ・AI不使用の決定論的パース）②**PostgREST 1000行上限バグを修正**（集計が先頭1000行だけの値になっていた既存バグ。毎日3時の cron も影響下）③**ラーニング機能のオンオフ**と**パスワードリセット導線**を追加。ここまで main 反映＋本番デプロイ確認済み（`4bc7d8f`／`7d3eb43`）④**インナーサーベイの評価軸を WHY/HOW/WHAT から5段階（認知→理解→共感→行動→推奨）に統一**し、段階別の詳細と個人単位の累積通過率を実装。**`feature/brand-penetration-journey` に9コミット・未マージ／未push**。survey `3f434cb6`(n=392) で段階スコア5つ・転換率4つ・通過率15マス・部門別・回答者数(SP 243/BO本社 149) すべて Supabase 実測値と一致することを確認済み。以下は前回までの記録：（2026-07-27：2026-08-05：**管理画面全ページのカード間余白を16pxに統一**（縦・横すべてのカード間隔を Tailwind の `4`＝16px に：カード自身の下余白 `mb-6`/`mb-3`→`mb-4`、カードを積むコンテナ `space-y-6`/`space-y-8`→`space-y-4`、カードのグリッド `gap-3`→`gap-4`＋コンテナ `mb-3`/`mb-6`→`mb-4`）。カード**内部**の余白は不変。TSエラー0件・ダッシュボードを実ブラウザで実測しグリッド横16px・カード縦16pxを確認。**admin配下17ファイル・コミット `ca2b9b6`**（`feature/brand-penetration-journey`・未push）。同日その前：新規登録でフリーメール（非企業ドメイン）を拒否する `lib/constants/free-email-domains.ts` を新設し signup/join-company/check-domain で共通化（**main へ push 済み `2211139`**）。以下は前回の記録：2026-07-27：**ブランディング用語wiki（/wiki）を新設・230語を全公開・本番デプロイ済み**（`9a5938d`／`9d1a737`）。**公開の流れ**＝全件 `review` でシード → 基礎・核心23語だけ一時公開してレイアウト検証 → 問題なしを確認し北川判断で**残207語を一括 `published`（計230語・review 0件）**→ push して Vercel デプロイ green（本番 `https://branding.bz/wiki` で index 230語／詳細／カテゴリ全て 200、sitemap 259URL、JSON-LD 発火、canonical 正を実測）。**AI補完176語は未監修のまま公開中**で、Cowork の監修チェックリストを並行で進め修正分だけ後日 UPDATE する運用。GA は root layout の `<GoogleAnalytics gaId="G-CQBED1RNV2" />` が全ルートを包むため `/wiki/*` は自動計測＝追加設定不要。Search Console への sitemap 送信は北川さん側で未実施。以下は実装の詳細：①DB＝`wiki_terms`／`wiki_term_sources`／`wiki_term_quotes`／`wiki_term_relations` の4テーブルを追加（migration `20260726163924`・**本番適用済み**）。公開制御は `wiki_terms.status` 一本で、RLS は `status='published'` のみ public read。関連辺は「両端が公開」のときだけ返す＝未監修用語の存在を関連チップから推測させない。書き込みポリシーは作らず service_role のみ②シード＝`npx tsx scripts/seed-wiki.ts` で **230語／ソース240／引用159／関連653** を投入。**全件 `status='review'`＝公開ページには1件も出ない**。slug で upsert する冪等スクリプトで、すでに published の用語は review に戻さない。`ep_no='?'` の引用は `ep_title`（「第22話-2：…」）から話数を復元して Spotify URL を22件補完（残13件は第34-38話が未配信のため空）。カテゴリ「特化・応用 (ID INC.独自)」は「特化・応用」に正規化し7カテゴリに統一③ページ＝`/wiki`（カテゴリカード7枚＋検索＋カテゴリ/出典絞り込み＋用語グリッド）／`/wiki/[slug]`（一文でいうと→詳しく→関連用語→ID INC.の視点→参考ソース）／`/wiki/category/[slug]`（7カテゴリ全て事前生成）。**マーケLP系 `(site)` グループに配置**しダーク基調・Nav/Footer を既存公開ページと共通化。SSG + ISR 3600s④**データ取得は service_role ではなく anon キー**（`lib/wiki/queries.ts`）＝RLS の published 判定をそのまま公開判定に使い、かつ `SUPABASE_SERVICE_ROLE_KEY` を置かない Preview で generateStaticParams が落ちない（2026-07-16 の API route と同型の事故を予防。`/news` が service_role で済んでいるのは `force-dynamic` だから）⑤SEO＝`DefinedTerm`/`DefinedTermSet`/`Quotation`/`BreadcrumbList` の JSON-LD、sitemap に `/wiki`＋公開済み用語＋カテゴリを追加（未公開のうちは `/wiki` 1本のみ＝監修前をクロールさせない）、robots は既に許可済み⑥ヘッダー（無料ツールの右）とフッター（会社情報列）に導線追加。**TSエラー0件・`npm run build` 緑・localhost:3004 で index/詳細/カテゴリ/関連チップ/Spotify遷移/375px を実機確認**（確認用に `基礎・核心` 23語を一時 published にし、確認後 review に戻して現在 published=0）。**未push**。※以下は前回 2026-07-21（その5）の記録：**ブランド体系の構築度スコア（決定論・非保存）＋到達判定の根を M/V/V 常時に統一**。①「構築完了/構築中」バッジを**「構築度 N（バンド）」**に置換（`09a5ab2`）＝4軸（要素の充足30／接続性30／裏づけ25／ルールの質15）＋未来設計ボーナス+5、配点とバンドしきい値は `lib/brand/build-score.ts` の `WEIGHTS` に集約。接続性・裏づけは既存の共有関数（`buildBrandMapGraph`／`findUnreachableFromPhilosophy`／`backing-targets`）で導出＝チップ・integrity と数字がズレない。バッジクリックで内訳ポップオーバー（軸ごとのミニバー＋改善hint＋該当ステップへの「直しに行く」導線）、企業一覧にも構築度列（7テーブル全社一括取得→メモリ集計）②**到達判定の根を M/V/V 常時に変更**（`d31ce29`）＝旧仕様の mission→vision→value 優先順位フォールバックでは、ミッションがある会社でビジョン/バリューが「理念に届かない」側に落ちる直感に反する挙動だった。共有関数1本の修正でチップと構築度が同時に揃う③構築度バッジを押せるボタン外観に（枠線＋shadow＋chevron＋hover/active/focus-visible）、警告チップ4種のアイコンも 14px・opacity-70 に統一（**実装済み・未コミット**）。**TSエラー0件・build緑・ユニット全pass**。※以下は同日の記録（その4）：**関係語彙の意味制約トリガ導入＋未接続クリックで繋ぎ先AI草案の焦点表示＋孤立ブランドカラー列UI再撤去＋サイドバー用語統一**。①`element_relations` に relation_type の意味制約 DB トリガを追加、`communicatedAs` 廃止、未来設計4種の作成経路整理、裏づけを `evidencedBy` 辺に一本化、出所の構造化（`1b87b5a` 別セッション）②「未接続 N件」チップから要素をクリックするとブランドマップ内でその要素にフォーカスし、繋ぎ先のAI草案を承認/手動入力へ導くフロー実装（`cf64422` 別セッション）③`companies.brand_color_primary/secondary` が 2026-04-06 に一度撤去後復活していた孤立列だと再確認（実データで smart card 参照経路を追跡し `brand_visuals.color_palette.accent_colors[0]` が正本と裏取り）、スーパー管理からUI再撤去（DB列と CIマニュアルPDF 参照は温存, `8f723b6`）④admin ユーザーメニュー「サービス画面」→「ポータル画面」に用語統一（同 `8f723b6`, superadmin/design-system の「サービス画面」語はデザイントークンスコープ用語で別意味のため据置）。**TSエラー0件・全て push 済み**（未コミット2件は別セッション作業）。※以下は同日の記録（その3）：**オントロジーカードの引き算＋「繋がっていない」を1か所に集約**。①AI判定機能を削除（`lib/brand/integrity-ai.ts`／`app/api/superadmin/integrity-ai/route.ts`＝DB書き込みゼロを確認のうえ撤去）②到達可能性の判定を `map-data.ts` の `findUnreachableFromPhilosophy` へ共有化し「理念に届かない 15件」チップを新設（未接続13と重複0を実測で確認）③参考(info)「理念から辿れない要素」26件を廃止④指摘0件なら点検セクションごと非表示⑤補足質問0件時のメッセージ非表示⑥「編集する」パディング16px＋出力テストとの上下入れ替え。**TSエラー0件・build緑**。※以下は同日の記録（その2）：**オントロジーウィザードUI徹底統一＋言葉のルールUI整合＋診断ツール表現ルールライブ表示＋個別 fix**。①ステッパー/ステップ見出し/AIアクションボタン(共通AIButton S)/「編集する」パディング16px/上下余白24px を全ステップで統一（`6529166`〜`552c7fb`）②「編集する」開閉に grid-template-rows アニメ（`c71e459`）③言葉のルールUIをポータルの NG/OK 2カラムに揃え source バッジ追加、scope をUI撤去（DB温存）、AI草案 NG/OK も同カラム化、承認登録失敗 fix（source→manual）（`52405ed`/`1b8bd2f`/`1d58798`/`4f3af9b`/`2c2b475`／docs `4303098`）④パーソナリティ診断ツールに「登録済みの表現ルール」ライブ表示・二重表示解消（`add3089`/`2dc2522`）⑤個別 fix＝◯×問題選択肢IDの文字化け(`33174c5`)／`/admin/members` ダーク化 revert(`0430c1e`)／BrandMap3D 非フルスクリーン背景を白に(`2eb64a7`)。**TSエラー0件・全て push 済み**（未コミット2件は指示待ち）。※以下は同日の記録（その1）：**オントロジーカードのUI刷新（引き算＋3D一本化）＋達成条件フォームのやさしい化**。①**達成条件フォームを非エンジニア向けに刷新**（`e14cd6e`）＝タイプselectを4テンプレカード（数字が目標に届いたら/◯件たまったら/証拠が1つでもあれば/人が見て判断）に、`metric_definitions` 辞書を新設して**指標を名前で選ぶ MetricPicker**（内部キーは自動生成・単位は canonical_unit から自動）、測定値フォームも同ピッカーに統一＝目標と測定値の指標・単位が原理的にズレない。常時プレビュー「こうなったら達成：〜」。あわせて `evaluate.ts` の**「測定値ゼロ」と「測定日なし」の取り違えを修正**（NO_MATCHING_MEASUREMENT / NO_MEASURED_DATE）②**カードをミニマル化**（`4718738`/`4da8fc7`）＝AIレビュー常設・ショートカット3ボタン・現状/構造タブ・提供価値の黄色バナーを撤去し、件数と凡例は「…」メニューへ。既定表示は「ヘッダー→警告チップ→3D→出力テスト→編集する」の5段のみ③**ブランドマップを3Dへ一本化**（`38092b2`/`6d42d31`）＝Three.js不使用のCanvas疑似3D（回転行列＋透視投影＋z順ソート）。2Dの d3-force SVG を廃止し `lib/brand/map-display.ts` に表示定義を集約。獲得目標は上空リング・進捗併記、requires/toBeEvidencedBy は点線。⛶で全画面プレゼンモード（暗背景＋自動回転、Escで閉じ rAF停止）④**出力テストをビフォー/アフター比較ステージに**（`b5ea497`）＝生成前から2パネル常設、右パネルは `lib/brand/output-highlight.ts` でオントロジー由来の語句を決定論ハイライト（AI不使用）⑤**ウィザードを5ステップ化**（`83d6d50`）＝旧ステップ1「基本情報の確認」を削除し、理念・提供価値の未登録は上部の警告チップへ⑥**「編集する」が完了後も開いたままになる不具合を修正**（`f652428`）。**TSエラー0件・build緑・全て本番反映済み**。※以下は前回 2026-07-19 の記録：**ブランドオントロジー「未来設計」を構想からコピーAI注入まで一本通し**。①管理UI(a)(b)(c)＝獲得目標CRUD＋達成条件エディタ／実績への測定値入力／判定・進捗表示（状態バッジ＋進捗バー＋**実証進捗と判定可能率のセット表示**）／人間判断の記録・失効警告・クリア／提供価値の状態遷移と current 昇格（`2931805`・`c753267`）②`desired_evidence_rule_hashes` RPC を本番適用し `fetchCurrentRuleHashes` に結線＝**override の失効判定が実際に機能**（ルール変更→失効→自動評価へフォールバックをデモ企業で実証）③コピーAI **FACT/ASPIRATION 物理分離**（`55b28aa`）＝current の提供価値と測定値を FACT へ、target・transition_candidate の提供価値と未達の獲得目標とビジョンを ASPIRATION へ。ASPIRATION は別セクション注入＋「目指す／これからの形でのみ言及可・断定と数値引用は禁止」を明示、**0件なら注入なしで従来プロンプトと文字列完全一致**④既存バグ修正＝`governance_rules` の `rule_type` 未取得で `bannedTerms` が常に空だった問題（`6361e78`。非実在値 `discouraged_expression` を見ていたのを `banned_word` に是正、純粋関数化＋回帰テスト、実データで空→2件を確認）。**TSエラー0件・build緑・ユニット全pass・検証は全てデモ企業テックブリッジでロールバック運用、実クライアント無変更**。最新コミット `52d65a0`／**11コミット未push**。※以下は前回 2026-07-16 の記録：**SEO土台補修＋3ドメインシナジー実装**の連投。①4ツール（STP/ペルソナ/カラー/パーソナリティ）の無料枠を「月に3回・毎月1日リセット(JST)」に統一（`c719519`）＝ `lib/tools/free-limits.ts` を新設し `MONTHLY_FREE_LIMIT=3`/`getCurrentMonthStartUtcIso`/共通エラー文言/LPバッジ文言を集約、4 sessions/route.ts に月次フィルタ追加、colors は新規に上限チェック実装②4ツールLPに可視FAQ＋FAQPage/BreadcrumbList JSON-LD 追加（`1d44ed2`）＝ `<details>` アコーディオン＋「配列単一ソース」で表示Q&Aと schema を1文字違わず一致担保、Q&A は全て LP表記・コードで裏取り済（無料回数=月3回準拠、colors WCAG/CSS出力/自然言語調整はコード確認、時刻具体化は安全側で回避、aggregateRating は実レビュー無しのため不採用）③**API route の lazy init 化で Preview ビルド復活**（`57c93a2`）＝ `members/create`・`members/register` がモジュールトップレベルで `createClient(URL, SERVICE_ROLE_KEY!)` を呼んで Preview ビルドが collect page data で落ちていたのを `getSupabaseAdmin()` を handler 内で呼ぶ形へ変換、実DBで会員作成/登録が 200+正常INSERT することを確認（テストデータ掃除済み）④**3ドメインシナジー @graph JSON-LD 実装**（`d6ead6f`）＝ `app/layout.tsx` の `<head>` に Organization/SoftwareApplication/WebSite の3ノードを追加、Organization は `parentOrganization`/`publisher` で `https://include.bz/#organization` を親参照、sameAs は include.bz/branding.bz/designnow.design + 公式SNS 6項目で3サイト同一配列に揃え名寄せ担保、SoftwareApplication は有料プラン混在のため offers 省略（0円と偽らない）、WebSite は inLanguage=ja。Footer に DESIGN NOW リンクを追加し include.bz ↔ branding.bz ↔ designnow.design の可視相互リンク3辺完成⑤SEO 引き継ぎ資料 v2 に §11（午後の作業）と §12（route lazy init 完了・`lib/supabase.ts` の潜在リスク）を追記（`2a0d5ed`/`e8c4370`）。TSエラー0件・console.log 0ファイル。最新コミット `d6ead6f`）

---

## 開発状態（ブランチ / マージ / デプロイ）

| 項目 | 状態 |
|------|------|
| 作業ブランチ | **`main`（2026-10-27 その15）** — 目標3層化 `d2821c8` とマイグレーション2本（`20261027131859_goals_three_levels`・`20261027133517_backup_personal_goals`。apply_migration で適用し、ローカルの .sql を実 version で保存）を push・本番 green・**未 push 0件**。以下は前回の記録：**`main`（2026-10-22 その6・/sync-status）** — 指示書A の `feature/security-hardening-a` は main へ fast-forward マージ済み（`5a0a7df`）で、ローカル・origin とも削除済み。`ff750c8`・`228c07a` と本ステータス更新を push 済み・**未 push 0件**。ワークツリーの別セッションの未コミット4件は引き続き含めていない。以下は前回の記録：**`main`（2026-10-22・/sync-status）** — `2b47131`・`fa1bc22`・`9e7cc03` と本ステータス更新を push 済み・**未 push 0件**。ワークツリーの別セッションの未コミット4件（`.claude/launch.json`・`CLAUDE.md`・`scripts/wiki-seed/*` 2件）は引き続きこちらのコミットに含めていない。以下は前回の記録：**`main`（2026-10-06・/sync-status）** — 本日のコミット `f616047`〜`018d06a` はすべて push 済み・**未 push 0件**。一時的に切った `feature/free-plan-expansion`（PR #13・プレビュー確認用）は main への push で MERGED 扱いになり、ブランチは origin／ローカルとも削除済み。ワークツリーには引き続き別セッションの未コミット4件（`.claude/launch.json`・`CLAUDE.md`・`scripts/wiki-seed/*` 2件）が残っていて、こちらのコミットには含めていない。以下は前回の記録：**`main`（2026-09-23 その2）** — `4f92357` と本ステータス更新を push。以下は前回の記録：**`main`（2026-09-23）** — `791ae27` `77684e3` は push 済み・本番 green。`a17c6bf` と本ステータス更新を push。ワークツリーには別セッションの作業（`.claude/launch.json`・`CLAUDE.md` の共通ルール追記・`scripts/wiki-seed/*`）が残っており、こちらのコミットには含めていない。以下は前回の記録：**`main`（2026-09-14 その4）** — ステータス更新と DB 修正 SQL の記録（本コミット）を push 済み。以下は その3 時点の記録: **`main`（2026-09-14 その3）** — **未 push 0件**（`9cd9936` まで push 済み）。以下は その2 時点の記録: `main` — 利用条件と料金表示の修正1件が未 push（その3で push 済み）。ワークツリーの `.claude/launch.json`・`CLAUDE.md`・`scripts/wiki-seed/` 2件は別セッションの作業なので触っていない。以下は前回の記録：**`main`（2026-09-14）** — 本日6コミット（`79444c9`〜`0e38b0d`）はすべて push 済み・**未 push 0件**。ワークツリーの `.claude/launch.json`・`CLAUDE.md`・`scripts/wiki-seed/` 2件は別セッションの未コミット作業なので触っていない。着手時、9/9 20:35 のクラッシュで残った `.git/ORIG_HEAD.lock`・`.git/index.lock`（0バイト）で pull が止まったため、git プロセスが無いことを確認して削除した。`.git/next-index-8.lock`（6/20）は動作を妨げないので残置。以下は前回の記録：**`main`（2026-08-31 その3）** — 本セッションは `4d8e2ee`（資料との食い違い3件）1本。**未 push 12件**（うち5件は別セッションの 2026-08-25 分）。ワークツリーの `CLAUDE.md`（末尾の追記）と `scripts/wiki-seed/` 2件は別セッションの作業なので触っていない。以下は前回の記録：**`main`（2026-08-31 その2）** — 本セッションは `9236cc7`（レイヤー構成の反転修正）1本。CLAUDE.md は引き続き別セッションが末尾を触っているので、`git diff` から自分の hunk だけ `git apply --cached` で staged した。以下は前回の記録：**`main`（2026-08-31）** — 本セッションは `103b575`（営業資料に合わせた表記統一）1本。**未 push 6コミット**＝本セッション1本＋別セッションの2026-08-25分5本。ブランチは切らず main のまま作業（指示どおり）。⚠️ ワークツリーに別セッションの未コミット3件（`scripts/wiki-seed/QUOTE-FILTER-RULES.json`・`terms.json`・CLAUDE.md 末尾の共通ルール追記）が残っている。CLAUDE.md は同一ファイルを両者が触っていたため、`git diff` から自分の hunk だけ切り出して `git apply --cached` で staged した。以下は前回の記録：**`main`（2026-08-25）** — 未 push 4コミット（`5d9f1ce` PWA更新トースト廃止／`e3221de` 受け皿行の除外／`96c92e9` 旧ファイル削除／`9979885` 段階構成の比較）。ワークツリーには別セッションの作業（`CLAUDE.md`・`scripts/wiki-seed/*`）が残っており、こちらのコミットには含めていない。以下は前回の記録：**`main`（2026-08-16 その14）** — `630f71b`（らしさカードの表示スイッチ）まで push 済み・未 push 0件・ワークツリー clean。※ 通常どおり main 直接コミット運用。以下は前回の記録：**`main`（2026-08-16 その13）** — 本セッションの12コミットはすべて push 済み・未 push 0件。ワークツリー clean。以下は前回の記録：**`main`（2026-08-16 その12）** — 本セッションぶん（パンくず・折り返し・タイムライン・検索の12コミット）は `a9a6ff0` まで push 済み・**デプロイ green 確認済み**。⚠️ ワークツリーに未コミット2件（`app/superadmin/companies/page.tsx` ／ `SignupApprovalSections.tsx`）があるが**別セッションの作業中ファイルなので触っていない**。※ 通常どおり main 直接コミット運用。以下は前回の記録：**`main`（2026-08-16 その11）** — 本セッションぶんは push 済み。別セッションの `871c719`（新規登録承認のダイアログ化）も本ステータス更新と同時に push された。※ 通常どおり main 直接コミット運用。以下は前回の記録：**`main`（2026-08-16 その10）** — **未 push 0コミット**（`2e902cd` まで push 済み）。本セッションは新 split の見え方調整5本。※ 通常どおり main 直接コミット運用。以下は前回の記録：**`main`（2026-08-16 その9）** — **未 push 0コミット**（`6d868cd` まで push 済み）。本セッションは計測 split 入れ替え5本＋セキュリティ修正4本。※ 通常どおり main 直接コミット運用。以下は前回の記録：**`main`（2026-08-16 その8）** — **未 push 0コミット**（`63686c4` まで push 済み）。本セッションは計測の split 入れ替え5本＋セキュリティ修正1本。※ 通常どおり main 直接コミット運用。以下は前回の記録：**`main`（2026-08-16 その7）** — **未 push 0コミット**（`ae1d4d7` まで push 済み）。本セッションは入力サポートのログイン内完結・スコア推移のプラン修正・ポータルのお知らせ整理で計21コミット。※ 通常どおり main 直接コミット運用。以下は前回の記録：**`main`（2026-08-15 その6）** — 未 push 16コミット。うち本セッションは `cc49393`（ポータルの往復削減）1本のみで、残り15本は別セッションの「入力サポート」まわり（ダイアログの体裁・カレンダー方式への変更・依頼メール通知）。※ 通常どおり main 直接コミット運用。以下は前回の記録：**`main`（2026-08-15 その5）** — 本セッションの12コミットはすべて別セッションが push 済みで origin/main に入っている。未 push の13コミットは別セッションの表記統一・サポートカードまわり。※ 通常どおり main 直接コミット運用。以下は前回の記録：**`main`（2026-08-15 その4）** — 13コミット。カード角丸の統一 `a751e04`（47ファイル）／表記統一 `a643695` `5dc0aaf` `d3fa084` `86297c2` ／入力サポートの見た目調整。※ 通常どおり main 直接コミット運用。以下は前回の記録：| 作業ブランチ | **`main`（2026-08-15 その3）** — 32コミットが**未 push**（複数セッションの作業が混在）。管理画面のセットアップ案内 `98e5f2d`〜`d8be552` ／ Good Action 改称 `f781146` `e393177` ／ 入力サポート `0635387` ／ 着地先の修正 `1e3d598`。※ 通常どおり main 直接コミット運用。以下は前回の記録：| 作業ブランチ | **`main`（2026-08-15 その2）** — しくみ説明カードの作り込みとプラン外の穴埋めで23コミット。`7411273`〜`c06c4c6` がカードの配色・文言・レイアウト、`7c046fd` `2d74763` が名刺プレビューのロック。※ 通常どおり main 直接コミット運用。以下は前回の記録：| 作業ブランチ | **`main`（2026-08-15）** — オンボーディング再設計ほか16コミットが**未 push**（`c415de0` free専用ステップ → `115cfec` 5分割 → `7f6bb97` パーソナリティ独立 → `bebea12` カード全体クリッカブル → `34f8b2a` `1b995e6` 行を押すとその場で開く → `cbd13e5` `055b459` `e2e3001` 体裁と文言 → `6f6c04f` `2433ab8` 空状態 → `e8fa3e7` `7bb0ee5` アップセル面のボタン → `ceda558` 戻り方の吹き出し → `85b0603` 青のトークン化 → `f68d504` しくみ説明カード）。※ 通常どおり main 直接コミット運用。以下は前回の記録：| 作業ブランチ | **`main`（2026-08-14 その5）** — オンボーディング6コミット（`81f94ba` バナー／`a6f58ee` プラン外非表示／`aee0ac9` Free人数表記／`469eb96` セットアップ案内／`226ffdc` 準備完了通知／`56a69a2` 通知の会社別基準値）。push 済み（`9ed341d..56a69a2`）。※ 通常どおり main 直接コミット運用。以下は前回の記録：| 作業ブランチ | **`main`（2026-08-14 その4）** — 未 push 5コミット（`fbec112` プラン外ページのエラートースト／`2c70495` CIマニュアルのアップセル面／`5de1de9` Enterprise も依頼ボタン／`2e23334` ポータルのロックバッジ配色／`37cd848` 別セッションの機能トグル）。ワークツリーには別セッション作業中のファイルが8件あり、こちらのコミットには含めていない。以下は前回の記録：**`main`（2026-08-14 その3）** — 用語統一 `866abe2` ／ ロックバッジ配色＋Tailwind content 修正 `d4be02e` ／ プラン説明文 `778c00b`。このセッション開始時点で **main は origin より16コミット先行**しており（大半は並行セッションの作業）、今回まとめて push。※ 通常どおり main 直接コミット運用。以下は前回の記録：| 作業ブランチ | **`main`（2026-08-14 その2）** — プラン制限の Phase 1〜4 で12コミット。`7e6e0c9` Phase1 → `bd06d81` Phase1.5 → `b69f282` Phase2 → `e47f3ab` Phase3a → `9314c60` Phase3b → `a9b77a1` Phase3c → `f8f6c5d` Phase4、＋セキュリティ修正5本（`fef77de` `3827c65` `24165fe` `17ef232` `8cfd1da`）。※ 通常どおり main 直接コミット運用。以下は前回の記録：| 作業ブランチ | **`main`（2026-08-14 時点）** — 本セッションの4コミット（`772b999` 料金CTA / `6dd2e52` ポータル高速化 / `908287b` 管理画面高速化 / `c90fffa` 最終ログイン列）は **別セッションが push 済みで origin/main に入っている**。**未 push は 27 コミットで、すべて別セッションの料金ページ改訂（その10）**。ワークツリーは clean。以下は前回の記録：**`main`（2026-08-06 その10 時点。料金ページ改訂の 27 コミットが未 push）** — 途中で `feature/survey-report-alignment` から `main` に切り替わっている（PR #10 マージ後）。その10 の作業はすべて `main` に直接コミットしており、**push していないので他セッション・本番には出ていない**。ワークツリーは clean。以下は前回の記録：**`feature/survey-report-alignment`（PR #10 で main にマージ済み・`6f5ca0d`／その後さらに 2 コミット先行・未マージ）** — マージ後もこのブランチで作業を続けている。未マージ分＝その9（サーベイ選択の「（終了）」除去 `c7e255b`／スコアカードから各調査結果へのリンク `da4e98d`）。どちらも Vercel Preview green。以下は前回の記録：**（PR #9 で main にマージ済み・`521cbc5`）** — その8まで反映。⚠️ **PR作成時に CONFLICTING になった**＝#6〜#8 がスカッシュマージされたため同じ内容が別コミットとして main とブランチの両方に存在し、履歴だけがずれていた。main 固有のファイル・内容がゼロであることを確認したうえで `git merge -s ours origin/main` で履歴だけ繋いだ（**merge 前後の tree ハッシュが一致することを確認済み**＝ツリーは1バイトも変わっていない）。以下は前回の記録：**（PR #8 マージ後もそのまま作業継続中）** — その7（役職区分の仕上げ／page-cache／サイドバー表示）まで push 済み・Vercel Preview green。ワークツリーは clean。以下は前回の記録：**（main にマージ済み・PR #6 `cf97ff5`）** — 2026-08-06 の市場調査取り込み／アウター2本立て 36コミット。**GitHub の PR 経由でマージ**（別セッションの未コミット作業が20ファイル分あり、ローカルの checkout を避けたため）。⚠️ **マージ直前に Vercel のプレビューが落ちた**＝`page.tsx` で `SnapshotScheduleCard` に `recordSlot` を渡す変更だけをコミットし、受け取る側のコンポーネントを staging に入れ忘れていた。ローカルの `npm run build` は未コミットの作業ツリーを見ているため通ってしまい気づけない。`63e19d7` で修正しプレビュー green を確認してからマージ。以下は前回の記録：（`fac3803`） — 2026-08-05 その4のレポート整合／AI考察／ダッシュボード5段階化 21コミット＋ステータス更新。`feature/brand-penetration-journey`（浸透ジャーニー／評価軸5段階統一）から派生しており、その9コミット＋余白統一 `ca2b9b6` も**このマージで初めて main に入った**。**ワークツリーを切り替えず `git push origin HEAD:main` で FF マージ**（別セッションの未コミット作業が15ファイル分あったため checkout を避けた）。※通常は `main` 直接コミット運用。ブランチ作成・切替・マージは北川さんの明示指示まで行わない |
| 本番デプロイ | ✅ **`5a0a7df`（指示書A のマージ）以降 push 済み・green**（2026-10-22。本番で未ログイン時に outer-score / shared-profile / schedule / cron が 401、トップ・管理画面ログイン・ポータル・構築ツール・ニュース・wiki・名刺ページが 200。以降は docs のみの変更）。以下は前回の記録：✅ **`9e7cc03` まで push 済み・green**（2026-10-22。`2b47131` も Vercel success を確認）。以下は前回の記録：✅ **`018d06a` まで push 済み・green**（2026-10-06。本日の各 push〔`f68c961`・`bdef88f`・`6a8055b`・`e97d2f6`・`018d06a` ほか〕はすべて Vercel success を確認）。以下は前回の記録：✅ **`4f92357` まで push 済み・green**（2026-09-23 その2。`a17c6bf`・`09d9c3e` も green）。以下は前回の記録：✅ **`77684e3` まで push 済み・green**（2026-09-23 確認。`791ae27` も green）。以下は前回の記録：✅ **`9cd9936`（FAQのサポート条件・登録画面のステップ表示）まで push 済み・green**（2026-09-14 その3。途中の `6fec760` `df84ef8` `1e61757` `cd25bbf` `6b556d5` もそれぞれ green を確認）。以下は その2 時点の記録: ✅ **`9f436de`（サービス資料PDFを営業資料 v7 に差し替え）まで push 済み・green**。本番PDFの MD5 `17b7760a…` 一致を確認。⚠️ **利用条件と料金表示の修正（本コミット）は未 push＝本番未反映**。以下は前回の記録：✅ **`0e38b0d` まで push 済み・デプロイ green 確認済み**（ref 一致・`state=success`）。資料請求 `/document`・インナーブランディングLP・トップの柱リンク・ヘッダー資料請求（1320px以上）まで反映。以下は前回の記録：⚠️ **未 push 12件＝本番未反映**。資料との整合（4区分→3ステップ＋横串／社名／Free の制限明記／アップセル帯／マイクロFB）はすべてローカルで tsc 0件・build 緑・実画面確認まで済んでいるが本番には出ていない。以下は前回の記録：⚠️ **未 push＝本番未反映**。レイヤー構成の反転修正・社名の修正・営業資料との表記統一はいずれもローカルで検証済みだが本番には出ていない。以下は前回の記録：⚠️ **未 push 6コミット＝本番未反映**。営業資料に合わせた表記統一（4区分・/signup 統一・用語wiki 280語・特商法の住所）は、ローカルで tsc 0件・build 緑・localhost:3004 の4ページ目視確認まで済んでいるが**まだ本番には出ていない**（push は明示指示待ち）。以下は前回の記録：⚠️ **2026-08-25 の4コミットは未 push＝本番未反映**。以下は前回の記録：✅ **middleware の 504 修正まで push 済み**（2026-08-21）。以下は前回の記録：✅ **`630f71b` まで push 済み・デプロイ green 確認済み**（ref 一致・`state=success`）。らしさカードの表示スイッチまで反映。以下は前回の記録：✅ **`b9a2527` まで push 済み・デプロイ green 確認済み**（ref 一致・`state=success`。tsc 0件／`npm run build` 緑を push 前に確認）。スーパー管理の整理一式とデザイントークンの統合まで反映。**push 前に消し残しを確認**＝`ds-accent`（`ds-app-accent` を除く）のコード参照は0件。以下は前回の記録：✅ **`a9a6ff0` まで push 済み・デプロイ green 確認済み**（ref 一致・`state=success`）。パンくずの戻り導線・表の折り返し防止・タイムラインの12px統一・ヘッダー検索・フィルタの横スクロールまで反映。以下は前回の記録：✅ **`c0e22b1` まで push 済み・デプロイ green**。カード内カード化・見出し追加・グラフ中央揃え・お知らせの未読フィルタまで反映。以下は前回の記録：✅ **`2e902cd` まで push 済み**。スコア推移の凡例修正・ポータル2カラム・余白統一まで反映。以下は前回の記録：✅ **`6d868cd` まで push 済み**。無認証で叩けた company-scoped API 25件の是正まで反映。以下は前回の記録：✅ **`63686c4` まで push 済み・デプロイ green**。計測の split 入れ替えと AI生成ルートのセキュリティ修正まで本番反映済み。以下は前回の記録：✅ **`ae1d4d7` まで push 済み・デプロイ green**。入力サポートのダイアログ／相談キュー／メール通知／スコア推移のプラン修正／お知らせのカード整理まで本番反映済み。以下は前回の記録：⚠️ **未 push 16コミット＝本番未反映**。ポータルの往復削減と、別セッションの入力サポートまわりはまだ本番に出ていない。以下は前回の記録：**本セッションの12コミットは push 済み**（セットアップ案内の一本化・タブ整理・タブ名変更・空状態の修正）。⚠️ **別セッションの13コミットは未 push＝本番未反映**。以下は前回の記録：⚠️ **未 push 23コミット＝本番未反映**（`origin/main` は23コミット遅れ）。しくみ説明カード（`PortalIntroCard`）と名刺プレビューのロックは、まだ本番では出ていない。**その前のオンボーディング再設計16コミットも同じ塊に含まれる**＝free 専用ステップ・カード全体クリッカブル・空状態・戻り方の吹き出しも本番未反映。`npm run build` 緑・TSエラー0件は確認済みなので、push すれば Vercel は通る見込み。以下は前回の記録：⚠️ **プラン変更リクエスト・メンバー上限・名刺閲覧数の修正は push 済みで本番反映**（`2a81fca` `ccb0f35` `a5829c6` を別セッションが push）。**未 push の5コミットは本番未反映**＝プラン外ページのエラートースト・CIマニュアルのアップセル面・Enterprise の依頼ボタン・ポータルのロックバッジ配色は、まだ本番では直っていない。以下は前回の記録：**プラン制限 Phase 1〜4（`f8f6c5d`）まで push・本番反映**。ブラウザ確認17項目は北川さんが実施済み。**DB 側の migration 6本は push より前に本番適用済み**（カラム追加とポリシー変更が先に入り、コードが後から追いつく順序＝プランを読むコードが無い間も既存挙動は不変だったため安全）。以下は前回の記録：| 本番デプロイ | **`8640944` まで green 確認済み**（Production deployment `5886153336` / `state=success` / 2026-08-13T10:20:53Z）。本セッションのブランドスコア高速化と最終ログイン列はこれに含まれる。⚠️ **料金ページ改訂の 27 コミットは依然 未 push＝本番未反映**。以下は前回の記録：⚠️ **その10（料金ページ改訂 27 コミット）は未 push＝本番未反映**。本番の料金ページは今も Card を含む4プラン（Free/Brand Card/Brand Standard/Brand Premium）のまま。検証は localhost:3004 の実画面で実施済み。以下は前回の記録：**済み・green 確認済み** — 2026-08-06 の PR #10 マージ（`6f5ca0d`・Production `state=success`）まで反映＝その6・その7（役職区分の未設定廃止／page-cache／サイドバー表示／説明文改訂）が本番に入った。**その9（`c7e255b`／`da4e98d`）は Preview green だが main 未マージ＝本番未反映**。以下は前回の記録：2026-08-06 その8（ポータル展開／管理者付与／CSV一括登録）まで反映（`521cbc5`・deployment id `5772408830`・state=success・ref 一致を確認）。以下は従来の記録：市場調査取り込みまで（`cf97ff5`・deployment id `5764435659`・state=success・ref 一致を確認）。以下は従来の記録：2026-08-05 その4まで反映（`fac3803`・deployment id `5758949011`・state=success・ref 一致を確認）。**浸透ジャーニー／評価軸5段階統一／カード間余白16px統一／レポート整合／AI考察がすべて本番に入った**（これまで未pushだった分を含む）。※AI考察は Anthropic API のクレジット残高に依存する。残高切れの間は生成されず、画面は考察なしで表示されエラーはトーストのみ。以下は従来の記録：2026-07-27 の用語wiki（`9d1a737`）まで反映。`https://branding.bz/wiki` を本番で疎通確認（index 230語／詳細／カテゴリ全て 200、sitemap 259URL、DefinedTerm+BreadcrumbList+Quotation の JSON-LD 発火、canonical 正）。以下は従来の記録：2026-07-21（その5）まで反映（Vercel 自動デプロイ・最新 `d31ce29`・deployment success 確認済み）。構築度スコアと到達判定の根 M/V/V 常時まで push 済み。**未コミットの構築度バッジのボタン外観・アイコン統一のみ未反映**。以下は従来の記録：（最新 `8f723b6`）。関係語彙の意味制約トリガと未接続→AI草案焦点フロー・孤立ブランドカラー列UI再撤去・admin用語統一まで push 済み。※前記の「fb5d027以降4コミット未push＋DB CHECK違反リスク」警告は、その3〜その4の間にすべて push 済み・整合復帰済みで既に解消 |
| 2026-10-07〜10-27 UI統一・PWA・読み込み高速化（**main 直 push・本番 green**） | 10/07: 公開サイトのボタン（`28eaa11`〜`fdf5353`）・見出し（`f07322b`）・文節折り返し（`53cc7d7`・`104fed2`）。10/27: PWA 引っ張り更新（`0ebee7b`・`34d5693`・`50ee62c`）／サイドメニュー開閉の保持（`05cd44c`）／前回内容の即時表示（`bd80548`・`f08210d`・`2a86643`・`6d32cb1`・`f5e07d0`）／Functions を hnd1 に（`df3239d`）／フェードイン（`e5af4b3`）ほか表示の手直し。最終 `ac40082` green。DB・migration の変更なし（デモ用アバター画像1枚を Storage で上書き） |
| 2026-10-22 その2 セキュリティ強化 指示書A（**main へ fast-forward マージ済み（`5a0a7df`）・本番 green**） | `17dfe4c` next / eslint-config-next 16.4.2＋server-only（npm audit critical 0）／`81f9ec5` 共通ヘルパー `lib/auth/caller`（Bearer と cookie の両方。既存の guard・learning/auth・copy/api-auth は委譲）＋`lib/supabase-admin` に server-only（scripts は `tsx --conditions=react-server`）／`791f765` body・query の ID を信用していた API を修正／`15a62dd` cron を CRON_SECRET 未設定時に閉じる（Vercel Production の CRON_SECRET は 2026-10-22 に設定・本番再デプロイ済み）／`8fc8cca` migration `20261022150000_security_narrow_public_profiles_news`（**2026-10-22 本番適用済み**・MCP の apply_migration。anon の news は公開8件のみ・下書き0件、profiles は30件（全件 card_enabled）を確認。名刺ページ・/news 200）。build green・tsc 0・単体テスト全件 pass |
| 2026-12-22 セキュリティ（**本番DB適用済み**） | `companies` の運営専用の列をトリガー `guard_companies_operator_columns` で保護（`20261222063605`。MCP の apply_migration で適用し、同じ SQL を実 version で保存）。戻し方は migration の末尾。新しく運営だけが変える列を足すときは、この関数の比較にも足すこと |
| 2026-10-22 セキュリティ（**本番DB適用済み・Auth 設定変更済み・push済み**） | ①`2b47131` `members/create` に管理者認証（未ログイン 401・admin_users でなければ 403・会社はセッションから。body の company_id は superadmin のみ）。②`fa1bc22` 招待登録画面のトークン確認を `GET /api/members/register`（service_role）に移した。③migration `20261022120000_security_close_invite_storage_analytics` を MCP の apply_migration で本番適用（本番の履歴は `20261022014741 security_close_invite_storage_analytics`。ファイル名と番号が違うので `supabase db push` は使わない）。④Auth `disable_signup=true`（Management API の PATCH）。適用前に本番で「適用→ロールを切り替えて件数比較→例外で ROLLBACK」の空実行済み |
| 2026-10-06 DB 権限修正（**本番DBに適用済み・push済み**） | migration 4本（いずれも MCP の apply_migration で本番 wfabdmfgngjtihhlrrpk に適用）。①`20261006120000_rls_free_timeline_announcements` Good Action・お知らせの書き込み6ポリシーに free/card を追加（Free 範囲拡大）。②`20261006150000_rls_lock_write_four_tables` ログインしていれば他社データを書き換えられた companies / profiles / news / value_propositions を自社管理者・本人・superadmin に限定（公開 SELECT は不変）。③`20261006170000_rls_lock_read_survey_responses_and_timeline` サーベイ回答は service_role のみ、Good Action の読み取りは自社の有効なメンバー・管理者のみ。④`20261006171000_rls_timeline_write_own_company` Good Action の書き込みを自社に限定（他社の company_id で書き込めた穴）。②〜④はデモ企業のテストユーザーで計111件＋画面で検証し、テストデータは全削除 |
| 2026-10-06 リリース（**push済み・本番green**） | ①`f616047` OGP 画像をデザイン済み PNG 13枚に差し替え。②`4ff0817` `f68c961` Free 範囲拡大（反映・Good Action・お知らせを Free に／PDF ボタンの「Standard から」バッジと料金案内／AI 構築ツールの月3回を会社単位に／ブランド掲示の閲覧を Free でも記録）。③`bdef88f` 料金カードから「1人あたり目安」を削除。④`3334ed3` メンバー上限エラーを内部コードでなく日本語で表示。⑤`6a8055b` ブランド戦略の保存で会社情報が 400 で保存されていなかった不具合を修正。⑥`e97d2f6` サイトで配るサービス資料を営業資料 v13 に差し替え（URL 不変・本番の PDF が v13 と一致することを確認）。詳細は「3. 完了済み機能」の 2026-10-06 各項 |
| 2026-09-23 DB 権限修正（その2・**本番DBに適用済み・push済み**） | **`element_relations` のテナント分離**。①`20260923053239_tenant_scope_element_relations_select`＝`element_relations_public_select`（USING true）を削除し、`element_relations_select_own_company`（authenticated・自社の admin_users または members）を新設。②`20260923053312_element_relations_superadmin_policy_to_authenticated`＝`element_relations_superadmin_all` を PUBLIC → authenticated。旧定義は両ファイル冒頭にコメントで残した。 |
| 2026-09-23 DB 権限修正（**本番DBに適用済み・push済み**） | **Supabase security advisor 対応**。migration 3本（すべて `apply_migration` で適用し、同じ SQL を `supabase/migrations/` に保存）。①`20260923050331_enable_rls_on_260914_backup_tables`＝退避表4つに RLS＋`revoke all from anon, authenticated`（ポリシー無し）。行数 news 10/10・wiki 8/8 は不変。②`20260923051726_revoke_api_exec_on_evidence_bump_functions`＝下表の5関数から `public, anon, authenticated` の EXECUTE を外す。**PUBLIC にも付いていたので anon だけ外しても PUBLIC 経由で呼べた**。③`20260923052054_fix_validate_element_relation_semantics_search_path`＝`set search_path = public, pg_temp`。advisor の残り＝`authenticated_security_definer_function_executable` の `is_current_user_superadmin` 1件（意図して残す）と INFO の `rls_enabled_no_policy` 25件（service_role 専用表なので想定どおり）。 |
| DB データ修正（2026-09-14・**Cowork 側で本番実行済み**） | **§7 `public.news` 10記事**／**§8 `public.wiki_terms` 8語**（`short_def`・`long_def`・`updated_at` のみ）。SQL＝`scripts/news-fix-260914/`・`scripts/wiki-fix-260914/`（01 退避・事前確認 → 02 更新〈1トランザクション・条件不一致で全体中止〉 → 03 事後確認・スナップショット → 04 復元）。**退避表4つ（`news_backup_260914`／`news_after_260914`／`wiki_backup_260914`／`wiki_after_260914`）は削除しない**。2フォルダは **Cowork 側で作成し、Cowork 側で本番実行した記録**（README も実行済みの記載に更新済み・退避表の DROP は実行しない旨を明記）。ニュース下書き2本（video-learning-categories／web-push-notifications）は非公開のまま。用語集ページは `revalidate = 3600` のため反映まで最大1時間 |
| 2026-09-14 リリース（その3・**push済み・本番green**） | **公開ページの文言を実装に合わせる＋スマホ幅の崩れ修正**（仕様変更なし・16コミット）。`682f959` ツールページのPDF出力・反映の条件表記／`26dc75e` ツール画面「連携」→「ブランド情報に反映」（14ファイル・表示文言のみ）／`6c65fa3` 表記ゆれ残り／`6fec760` 営業資料 v8 PDF／`5ee2462` トップと機能紹介の文言／`df84ef8` スマホヘッダー／`1e61757` 中央ナビ表示開始 1160px／`7e50f77` `f8e1750` `cd25bbf` 文節折り返し（`components/lp/Phrases.tsx`）／`3a99492` インナーブランディングLP／`57cf6f1` `6b556d5` ツール4ページの説明を実装に（コントラスト・出力形式・診断・CSSコピー・無料登録）／`3e47a22` 問い合わせ・登録・表記ゆれ／`9cd9936` FAQサポート条件・signup ステップ表示。各段階で本番をヘッドレス Playwright で確認（375px／1280px、FAQ表示と FAQPage schema の一致、meta/og/JSON-LD） |
| 2026-09-14 リリース（その2・**push済み・本番green**） | **利用条件と料金表示を実装に合わせる**（仕様変更なし）。①トップ「登録前でも試せる」→無料登録で月3回 ②ツール4ページの無料範囲と Standard 以上の条件を FAQ とバッジ行に明記 ③カラー調整「何度でも」→1セッション5ターン ④料金ページの1人あたり目安の対象人数を明記・コンサル費用比較を削除・Premium CTA 変更・「年払い割引は今後検討」削除 ⑤FAQ スマート名刺からアウタースコアを削除、トップの計測表記をプラン条件なしの形に |
| 2026-09-14 リリース（PDF・**push済み・本番green**） | `9f436de` サービス資料PDFを営業資料 v7 に差し替え（p16 社名「ID株式会社」）。本番の MD5 一致を確認 |
| 2026-09-14 リリース（**push済み・本番green**） | **資料請求とインナーブランディングLP**。①`79444c9` パーソナリティ診断の説明文を実装に統一 ②`986e760` `/document` ＋ `/api/document-request`（contact_inquiries ＋ Resend・`document_request`・robots で `/documents/` を disallow） ③`6492b57` `/inner-branding`（主CTA=資料DL・`lp_cta_click`・FAQPage/BreadcrumbList）＋`c814073` 見出しの折り返し ④`b99f149` トップの柱カードを Link 化（`pillar_click`）・ヘッダーに資料請求 ⑤`0e38b0d` ヘッダーの資料請求を1320px以上に（1280pxで当たり判定18.7px重なりを実測） |
| 2026-08-31 リリース（その3・**push済み**）（2026-10-27 確認：origin/main に反映済み） | **営業資料 v2 との食い違い3件を修正** `4d8e2ee`。①Free カードの注記に「PDF出力・本体への反映は Standard 以上」を明記（`pdfExport`/`portalSync` とも free:false）②アップセル帯の副題をカードと統一（Premium「浸透する」→「構築＋浸透＋発信」／Enterprise「計測＋伴走」→「すべてを、伴走つきで」）③features の発信グループに マイクロフィードバック を追加（実装済みだが一覧から漏れていた）。⚠️ 資料側に残る誤り2件（社名の割れ・p4 の Free 記述）は Cowork の担当 |
| 2026-08-31 リリース（その2・**push済み**）（2026-10-27 確認：origin/main に反映済み） | **レイヤー構成を「構築 → 浸透 → 発信。計測が全部を貫く」に修正** `9236cc7`。同日の `103b575` で入れた逆の構造（計測が独立ステップ・発信が横串）を破棄。①LP の Hero副文・見出しを3語に戻し、柱は3枚のまま。3枚の下に横串の帯を新設（上端の線が3枚を貫く見た目）②features の計測2機能を独立させ、発信のあと・サポートの直前へ。lead は「構築・浸透・発信の3つを、横串で数字にする。」③ドキュメント3件を同内容に。overview には「なぜ計測が横串か」の実装上の根拠まで記載④「4レイヤー構造」の呼称は廃止 |
| 2026-08-31 リリース（**push済み**）（2026-10-27 確認：origin/main に反映済み） | **営業資料を正としたサイト表記の統一** `103b575`。①レイヤー構成を3区分→4区分（構築 → 浸透 → 計測。発信が全部を貫く）＝LP の Hero副文・柱の見出し・柱を4枚に（グリッドは `sm:grid-cols-2 lg:grid-cols-4`。1280px で4列1段・900px で2列2段を実測）②features の計測2機能を浸透グループから独立させ、順を 構築→浸透→計測→発信→サポート に。meta description 2箇所も4区分に③ドキュメント3件（glossary／overview／CLAUDE.md）を同時更新。overview の「計測が横串」を「発信が横串」に改めた④「無料で始める」を /signup に統一（/tools/colors はログイン画面で行き止まりだった）⑤用語wiki 238→280語（本番DB実測）／特商法の所在地に番地を追加 |
| 2026-08-16 リリース（その14・**push済み・本番green**） | **「私たちの『らしさ』」カードの表示スイッチ** `630f71b`。①サイドバー見出しの右にスイッチ（`components/portal/rashisa-card-visibility.tsx` 新設・context で状態共有・Provider は `PortalLayoutClient`）②**既定は非表示**。表示を選んだときだけ localStorage（`portal-rashisa-card-shown`・端末ごと）③開閉は `grid-rows-[0fr]↔[1fr]` ＋ `margin-bottom` ＋ `opacity` を 300ms で補間（常時マウント。条件レンダリングだとスペースが一瞬で詰まる）④スイッチは `-translate-y-[0.5px]`＝和文の字面中心が箱の中心より 0.6px 上に来るぶんの補正（実測 0.6px→0.07px） |
| 2026-08-16 リリース（その12・**push済み・本番green**） | **戻り導線／表の折り返し／タイムラインの余白と検索**。①`1290923` `c3da1a1` `8fea784` パンくずの親から一覧へ戻れるように（スーパー管理は `section` を `{label, href}` へ、ポータルは `parent` を追加）②`c60c8ad` ページ内の「← 戻る」を削除（パンくずと二重）③`2261882` `c8cae9b` `89150bd` 一覧表の折り返しを止める（列名・バッジ＝nowrap／社名＝truncate＋title）④`f52e79c` `1183979` タイムラインのカード内側・カード間を12pxに、いいね/コメントは PC だけ1段階詰め（モバイルは44px維持）⑤`40e83ff` `98a97f5` 検索をヘッダーの虫眼鏡へ（クリックで1つの箱が伸びる／`PortalSearchProvider` ＋ `useRegisterPortalSearch` で画面側から登録）⑥`a9a6ff0` フィルタのバッジを横1列＋横スクロールに（**スクロールバーは非表示＝手がかり無しは保留**）⑦別セッション：スーパー管理の「企業」→「ブランド」`0cc228e` `544e6f4`、アイコンを `Sparkles` に統一 `268e9aa` `8c6e223`、企業詳細のタブ分け `ab8bb78`、承認をアコーディオンへ `dd2f1da`、孤立アカウント整理 `c48d02a` `94a696c`、サイドバー見出し `82540f2` |
| 2026-08-16 リリース（その11・**push済み・本番green**） | **ポータルのスコア表示の仕上げ＋お知らせの未読フィルタ**。①`ac3ae22`→`fd9876d` スコア表示を「カードの中にカード」に（外＝グレー地の器／中＝白カード2枚。らしさカードと同じ入れ子）②`ac0d363` 器に「ブランドスコア」の見出し（下 12px）＋グラフを縦中央（上下 18px）③`c0e22b1` 最新のお知らせを未読のみ3件に（取得は limit 20 に拡大。全件既読ならカードごと消える＝仕様）④別セッション：`bea7cb5` 表示設定アイコンを ToggleLeft に／`871c719` 新規登録の承認をダイアログ化 |
| 2026-08-16 リリース（その10・**push済み**） | **新 split の見え方を実画面で詰めた**。①`2577224` スコア推移の凡例から「総合」「アウター」を除去（`<Line>` を描画したままだと Recharts が凡例だけ出す）②`ad1af6c` ポータルのスコア表示を2カラム（左=インナースコア／右=スコア推移。`readOnly && !isFull` 限定）③`df859d0` 系列1本のときは説明文と凡例を出さない④`2e902cd` ブランドスコアの塊の下余白を mb-8→mb-4（他カードと統一）⑤`938a771` 入力サポートのバナーをカード全体クリックに（中の CTA は span 化。**目視未確認**）⑥`252e4b7` ポータルの Premium で総合スコアカードを出さない（basic では下のインナースコアカードと同じ数字が2回出ていた） |
| 2026-08-16 リリース（その8・**push済み・本番green**） | **計測のプラン split 入れ替え＋AI生成ルートの無認証穴を塞ぐ**。①`b4e477d` entitlements の split を入れ替え（brandScoreBasic→**brandScoreInner**〈premium〉／brandScoreFull→**brandScoreIntegrated**〈enterprise〉／`innerSurvey` を premium へ）②`c4b4979` BrandScoreView の variant を反転し、API ゲートを付け替え（inner-score / surveys/trend / knowledge-gap → Premium、market-surveys 系 → Enterprise）③`de64c4c` 料金ページ・features・FAQ・用語集を追随④`8af70bc` サイドバーとポータルの計測まわりを追随（ロック文言は `minimumPlanFor` から自動生成のため修正不要）⑤`63686c4` **generate-questions 2本の無認証穴を塞ぐ**（`requireCompanyMember()` 新設＋`ai_feature_usage` 記録） |
| 2026-08-16 リリース（その7・**push済み・本番green**） | **入力サポートをログイン内で完結＋依頼のメール通知＋スコア推移のプラン修正**。①`5ea9e75` バナーの導線を外部フォームからダイアログへ（見た目不変）②`2dc33be` `setup_support_requests` 新設（1社1件 pending・RLS 自社 select のみ）③`9c2056b` 完了判定を `lib/onboarding/status.ts` に切り出し、相談に**サーバ側で数え直した進捗**を控える④`97c79ea` スーパー管理 `/superadmin/support-requests` ＋未対応バッジ⑤`1d3aa79` 日時指定を Popover+Calendar の候補日方式（最大3件・「お任せ」併設）。**API・DB は不変**で `preferred_slots` に1行整形して渡す⑥`7452386` `51e83ba` 文面から「担当者」を外す（Free に専任担当は付かない）＋プラン変更ダイアログの体裁も統一⑦`cf998dd` 依頼が入ったらスーパー管理宛にメール（Resend／`CONTACT_NOTIFICATION_EMAIL` に相乗り・env 追加なし・実機で2通着信確認）⑧`8787f2d` **スコア推移カードの `isFull` 囲み漏れを修正**（Premium にアウター1本のグラフが出ていた）⑨`bba0542` `7520e20` `69a6e56` `ae1d4d7` ポータルのお知らせを1枚のカードに集約し、行を1行に畳んで見出しもカード内へ |
| 2026-08-25 リリース（**push済み**）（2026-10-27 確認：origin/main に反映済み） | **市場調査スコアの2件＋PWA更新トースト**。`e3221de` 競合の自動抽出から受け皿行（その他・あてはまるものはない 等）を除外。判定は新設の `lib/brand-score/market-labels.ts` に集約し market-extras と共有／`9979885` trend API に `scored_stages` を追加し、`lib/brand-score/market-trend.ts` で共通段階だけの増減を算出。市場調査一覧に「前回比」＋構成差の注記、`BrandScoreView` の推移グラフにも注記／`5d9f1ce` 更新トーストを廃止し `skipWaiting:true` に。`PWAUpdatePrompt` → `PWARegister` に改名／`96c92e9` 改名時に消し忘れた旧ファイルを削除。 |
| 2026-08-21 リリース（**push済み**） | **middleware の 504 修正**。`lib/supabase/middleware.ts` の `getUser()` に4秒タイムアウト（custom fetch の `AbortSignal.timeout` ＋ `Promise.race`、敗者タイマーは `finally` で `clearTimeout`）を付け、失敗しても `supabaseResponse` を返して素通りさせる。`middleware.ts` の matcher を `/admin` `/superadmin` `/portal` `/mypage` `/api`（cron・card-view・analytics を除く）に限定。障害は 2026-08-21 15:09 JST・`hnd1::knrsh-1787292599032`。Auth 自体は正常で、edge → Supabase 間のハングと推定。 |
| 2026-08-16 リリース（その13・**push済み**） | **スーパー管理の整理**。`dd2f1da` 新規登録の承認を企業一覧の上のアコーディオンへ（サイドバー項目は削除・バッジは企業一覧へ・旧URLは転送）／`c48d02a` 残存アカウントの削除をスーパー管理へ作り直して移設（他社の profiles を消せた穴を塞ぐ）＋`94a696c` 7件を片付けてサイドバーから外す／`ab8bb78` 企業詳細をタブ化（基本情報／ブランドオントロジー）＋タブバー複製の解消／`82540f2` サイドバーに「サイト管理」の見出し／`3093978` メニューの「アカウント」→「メンバー」／`0cc228e` `544e6f4` `268e9aa` `8c6e223` 表示語を「企業」→「ブランド」に統一しアイコンも Sparkles に／`eb10d30` 承認カードの重複した「ドメイン:」表示を削除／`871c719` 却下確認を AlertDialog に／`6253c4c` アカウント管理の「有効」の折り返し修正／`ae3f803` `bea7cb5` 「設定」→「表示設定」＋ToggleLeft／`b9a2527` デザイントークンの重複1件を統合。 |
| 2026-08-15 リリース（その6・**push済み**）（2026-10-27 確認：origin/main に反映済み） | **ポータルの初回表示から往復を1回減らす** `cc49393`。`app/portal/page.tsx` のデータ取得が Group 1（9本並列）→ `personal_goals` 1本 → Group 2（4本並列）の3段だった。真ん中の1本は Group 1 の `currentPeriodId` にしか依存しないので、クエリの組み立てだけ先に済ませて Group 2 に5本目として相乗りさせ、3段→2段にした。KPI の絞り込みは目標 ID が要るため Group 2 の後ろへ移動。**実測なし**（ブラウザのセッションが要るため再現できず）。 |
| 2026-08-15 リリース（その5・**push済み**） | **セットアップ案内の一本化とタブ整理**。①`98e5f2d` `ddb4e13` セットアップ案内を `OnboardingChecklist` に一本化し独立タブ `/admin/setup` へ（`surface` プロパティで portal/admin の差だけ切り替え）。②`d8be552` 未完了のあいだはサイドバーの「ダッシュボード」も進捗タブに着地。③`2cf1ca6` タブバーを `app/admin/components/DashboardTabs.tsx` に集約（4ページ5箇所の複製を解消・114行削除/11行追加）。④`8acdd85` `1c89901` `59f9b95` `c47e2d2` タブ名を ラーニング分析／スマート名刺分析／Good Action分析 に。3系統（タブ・パンくず・ページタイトル）を毎回揃えた。⑤`e393177` 「Good Actionタイムライン」→「Good Action投稿」12箇所。⑥`8a88a51` ブランドスコアの空状態の説明が名刺を主役にしていた誤りを修正＋「市場調査を取り込む」の入口を追加。⑦`91f4c47` 「名刺を配布する」の遷移先を QR のある `/admin/card-template` に。⑧`419ea74` オンボーディング案内文を「Standard プランから」に。 |
| 2026-08-14 リリース（**push済み・本番green**） | **ブランドスコア画面の高速化＋スーパー管理に最終ログイン列**（`main` 直接コミット・`8640944` に含まれる）。①**アウター/インナー集計APIの並列化** `908287b`＝outer-score の7回直列を2段に、inner-score の4回直列を2段に、`calculateMarketScore` の候補ごとのループを `.in()` の1回に。社員数と profile_id 一覧は count 付き1本へ統合。管理画面の「前回記録」はクライアント直読みをやめ記録一覧API（service_role）の末尾から取得（RLS の食い違いも解消）。**実測: outer-score 1.4〜1.6秒 → 0.10〜0.19秒／inner-score ID INC. 1.3〜2.0秒 → 0.21〜0.24秒・リィツ 0.45秒 → 0.29秒。値は不変（リィツ 総合62.0・市場79・n=220）**。②**ポータルの初回表示の段階描画** `6dd2e52`＝5本のfetchを全部投げたうえで inner+outer が返った時点で描画し、推移グラフはスケルトンで待つ。`fetchAllRows` を4ページ並列に（テスト `lib/brand-score/fetch-all-rows.test.ts` 追加）。③**スーパー管理の企業詳細に「最終ログイン」列** `c90fffa`＝新規 `GET /api/superadmin/company-logins/[id]`（service_role・認可は company-view と同方針）で `profiles → members → auth.users` をたどる。「アカウント未作成」「未ログイン」「日時」の3状態を出し分け。④**料金ページのCTAボタンの高さ揃え** `772b999`＝CSS subgrid（`grid-rows-subgrid`＋`row-span-3`）で4枚のカードの行を横断で揃えた。 |
| 2026-08-14 リリース（その4・**push済み**）（2026-10-27 確認：origin/main に反映済み） | **プラン変更の依頼／メンバー上限／名刺閲覧数**。①**プラン変更リクエスト** `2a81fca`（push済み）＝新 API `POST/GET /api/plan-change-requests`（契約者・管理者のみ）と `GET/POST /api/superadmin/plan-change-requests`（superadmin）、ダイアログ `components/billing/PlanChangeRequestDialog.tsx`、ページ `/superadmin/plan-requests`、サイドバーの未対応件数バッジ。承認で `companies.plan` を書き換える。②**Enterprise も依頼ボタンに統一** `5de1de9`（未 push）＝未使用だった `contactInstead` prop と Enterprise の自動分岐を削除。③**メンバー上限の実効化** `ccb0f35`＋`a5829c6`（push済み）＝4経路に `checkMemberCapacity`。Free 1名→5名。④**名刺閲覧数の水増し修正**（push済み）＝重複排除を service_role で、本番トラフィックのみ記録、自社閲覧は数えない。⑤**プラン外ページの不具合** `fbec112` `2c70495` `2e23334`（未 push）。 |
| DB マイグレーション（2026-08-15 適用・入力サポート） | ✅ `create_setup_support_requests`(20260815120000) — **本番適用済み**。新規テーブル1本のみで既存テーブルには触れていないため既存挙動は不変。列＝`company_id`／`progress_done`・`progress_total`（依頼時点の進捗）／`preferred_slots`（候補日を1行に整形した文字列。text のまま）／`note`／`requested_by`・`requested_by_email`／`status`（pending/done/cancelled）／`handled_note`・`handled_at`・`handled_by`。1社1件の部分ユニーク索引（status=pending）＋(status, created_at desc) 索引。RLS は自社 select のみで、書き込みは service_role の API を通す。⚠️ 提案時の SQL から `scheduled`/`scheduled_at` を落とした＝日程確定を記録する UI が無いのに列だけ用意すると使われない状態が残るため |
| DB マイグレーション（2026-08-14 適用・プラン変更依頼） | ✅ `create_plan_change_requests`(20260814090000) — **本番適用済み**。新規テーブル1本のみで既存テーブルには触れていないため既存挙動は不変。列＝`company_id`／`current_plan`（依頼時点の実効プランを控える）／`requested_plan`／`note`／`requested_by`／`requested_by_email`／`status`(pending/approved/rejected)／`handled_note`／`handled_at`／`handled_by`。**pending は1社1件**を部分ユニーク索引 `plan_change_requests_one_pending_per_company` で担保（ダミー行で2件目が弾かれることを確認済み）。RLS は自社ぶんの select のみ許可し、書き込みは service_role の API を通す。 |
| DB マイグレーション（2026-08-14 適用・プラン制限） | **6本すべて本番適用済み**。①`add_company_plan`(20260814100000) — companies に plan / plan_started_at / plan_expires_at / is_demo を追加＋既存12社の割り振り＋approval_status の既定を pending に。check 制約は `('free','standard','premium','enterprise')` で **card は含めない**（販売終了。コード側の Plan 型にのみ温存し、復活は SELLABLE_PLANS に1語足すだけにしてある）②`fix_goal_tables_tenant_isolation`(20260814110000) — 🔒 goal_kpis / goal_periods が `USING true / WITH CHECK true` の1本だけで、**ログインさえしていれば他社の目標・KPI を読み書きできた**のを塞ぐ③`personal_goals_company_scope`(20260814120000) — 🔒 自分名義のまま他社の company_id を差し込めた／UPDATE に WITH CHECK が無く付け替えできたのを塞ぐ④`personal_goals_admin_delete`(20260814130000) — 管理画面の「メンバーの目標を削除」が 0 行削除で静かに失敗していたのを直す（子 goal_kpis は FK が既に ON DELETE CASCADE で、参照整合性アクションは子の RLS を迂回するため追加実装は不要と実データで確認）⑤`rls_plan_conditions`(20260814140000) — **プラン条件**。判定関数 `company_plan_allows(company_id, allowed_plans)` を新設し、期限切れは free に落としてから比較する。timeline 3表・announcements は standard 以上、goal_kpis / goal_periods は premium 以上。WITH CHECK だけに足した（USING に足すと解約後に自分の投稿を消せなくなる）。announcements_update は USING しか無く更新後が無検査だったので WITH CHECK も新設⑥`timeline_likes_delete`(20260814150000) — **いいね解除が DELETE ポリシー欠落でずっと動いていなかった**のを直す（0行削除がエラーにならないため気づけなかった） |
| DB マイグレーション（2026-08-06 適用） | ✅ `role_category_default_staff`(20260806150000) — **2026-08-06 に MCP の apply_migration で本番適用済み**。適用前に null だったのは22人（テックブリッジ6／ID INC.4／ナチュラルキッチン3／アーバンクラフト2／TAKUMI・うま屋・Kiitos・リィツ・cospark・CTD・MEGUTAMA 各1）で、全員 staff にバックフィル。適用後は staff 22／manager 2／executive 2、`column_default='staff'::text`・`is_nullable=NO` を確認。**この22人はポータルで目標・KPI／サーベイ結果／ブランドスコア／市場調査が見えなくなった**（既定設定の場合。admin_users にいる管理者はバイパスされるので影響なし）。もともと未設定だった人と元から従業員だった人の区別は付かなくなる（巻き戻しSQLは無い）。以下は適用前の記載： `role_category_default_staff`(20260806150000) — `profiles.role_category` の既存 null を staff にバックフィルし、`default 'staff'`＋`NOT NULL` を付ける。**まだ本番に当てていない**。北川さん側で Supabase Studio の SQL Editor から実行する。適用前の確認は `select role_category, count(*) from profiles group by role_category order by 1 nulls last;`、適用後の確認は `information_schema.columns` で `is_nullable=NO` / `column_default='staff'::text` を見る。**加算ではなく既存列への制約追加**なので、当てる前に対象行数を見ること。※コード側は null でも staff 扱いにフォールバックするため、未適用でも壊れない |
| DB マイグレーション（2026-08-05〜06 適用・市場調査） | **本番適用済み・すべて新規テーブル/加算のため既存挙動は不変**：`create_market_surveys`(20260805192005) — 5テーブル（`market_surveys`／`market_survey_blocks`／`market_survey_cells`／`market_survey_stage_mappings`／`market_survey_stage_scores`）＋RLS ／ `add_outer_market_to_snapshots`(20260805192100) — `brand_score_snapshots` に `outer_market`／`outer_digital`／`outer_market_stages`(jsonb)／`outer_market_survey_id` ／ `add_market_survey_impression`(20260805213000) — `market_surveys.impression_score`(numeric)＋`impression_detail`(jsonb) ／ `add_market_survey_insights`(20260806094500) — `market_surveys.insights`(jsonb)＋`insights_generated_at`(timestamptz) |
| DB マイグレーション（2026-08-04〜05 適用） | **本番適用済み・すべて加算のため既存挙動は不変**：`add_survey_insights`(20260805141726) — `brand_surveys.insights`(jsonb)＋`insights_generated_at`(timestamptz)。カード別のAI考察を保存し、明示的な再生成まで使い回す ／ `add_survey_import_fields`(20260804113753) — `brand_surveys.source`(text NOT NULL DEFAULT 'internal') ／ `respondent_count`(int)。外部調査の取り込みで `survey_participants` が無くても回答率の分子を持てるようにする ／ `add_learning_enabled`(20260805094500) — `companies.learning_enabled`(boolean NOT NULL DEFAULT true)。11社すべて true で適用 ／ `add_inner_stages_to_snapshots`(20260805103000) — `brand_score_snapshots.inner_stages`(jsonb)。浸透段階ごとのインナースコアを保存 ／ `add_respondent_id_to_survey_responses`(20260805103100) — `brand_survey_responses.respondent_id`(uuid)＋既存データ採番＋インデックス。個人単位の通過率算出に使う |
| DB マイグレーション（2026-07-27 適用） | `create_wiki_terms`(20260726163924) — 用語wiki 4テーブル（`wiki_terms`／`wiki_term_sources`／`wiki_term_quotes`／`wiki_term_relations`）＋RLS（published のみ public read）＋インデックス。**新規テーブルの追加のみ＝既存挙動は不変**。ローカル `.sql` は実 version にリネーム済 |
| 2026-08-06 リリース（その10・**push済み**）（2026-10-27 確認：origin/main に反映済み） | **プラン構成の第2〜3弾改訂（料金ページ＋FAQ・公開ページのみ／entitlements は未着手）**。`main` に 27 コミット・**push していない**。①**Card 削除＋Enterprise 新設** `f7b7891`＝`PLANS` から card を落とし末尾に enterprise（個別見積・300名超・メンバー無制限・専任担当）を追加。`ctaStyle: 'secondary'` は Card 専用だったため削除しないと TS2367（到達不能な比較）でビルドが落ちる②**Enterprise の文言調整** `a64baca`／`2d39b8e`＝「個別見積」は金額と同じ 4xl だと字面が重いので `price` が `¥` 始まりかで判定して一段下げる（プランごとのフラグを増やさない）。description は他カードと字数を揃えて 53→48字③**プラン名の統一** `36536fc`＝`Brand Standard`／`Brand Premium` → `Standard`／`Premium`。Free・Enterprise だけ接頭辞なしという不揃いを解消し、アップセルパスの表記とも一致④**v3 の反映** `52f0edc`＝Free に「ブランド掲示 編集＋閲覧」を降ろし、計測グループを Premium から Enterprise へ移動、Premium の subtitle から「＋計測」を除去⑤**features の構造化**（`10fb441`〜`215f338` の10コミット）＝`― 構築 ― / ― 浸透 ― / ― 発信 ―` の区切りで各カードを整理。Free に構築ツール4本の内訳を出し、Standard は「Free全機能に加えて：」で始めて重複列挙を削除、表記を `AI構築ツール（各 月3回まで）` / `AI構築ツール（使用無制限）` と主語を揃えて括弧内だけでプラン差が読めるようにした⑥**タイムライン・お知らせ配信を Premium → Standard へ** `5bc3c65`（⚠️ 指示書 v1.2 の機能マップと不一致・要確定）⑦**Premium に「ブランドスコア（簡易版）」を追加** `d049dbc`（⚠️ 簡易版の範囲が未定義・実装は1つのみ）⑧**Enterprise のサポート欄を人の支援4項目に** `909a7b7`／`e2ce97d`＝クリエイティブサポート／四半期レビュー／市場調査手配／ブランド研修・ワークショップ。**未実装だった「SSO・監査ログ等（対応予定）」「マルチブランド管理（対応予定）」を削除した結果、公開ページから「（対応予定）」の但し書きが全て消えた**⑨**実装のない「部署別ヒートマップ」を削除** `87da540`（plan／faq×2／features／トップの4ファイル） |
| 2026-08-06 リリース（その9・**main反映済み**）（2026-10-27 確認：origin/main に反映済み） | **ポータルのスコアカードから各調査結果へ飛べるようにする＋サーベイ選択の表記整理**（`feature/survey-report-alignment`・**Vercel Preview green**・main より 2 コミット先行）①**スコアカードのリンクを props 化** `da4e98d`＝`BrandScoreView` の「サーベイ管理」「市場調査」リンクは `!readOnly` でハードコードされており、ポータルでは何も出せなかった。`innerLink` / `outerLink`（`{href,label}` または `null`）を追加し、**未指定なら従来の管理画面リンク＋`readOnly` で非表示**にフォールバック（管理画面の呼び出し側は無変更）。ポータルは `BrandScorePortalSection` に `surveyHref` / `marketSurveyHref` を渡す形にし、`app/portal/page.tsx` が `isPortalPageVisibleForRole` で `survey` / `market_survey` を判定して**見られる場合だけ href を渡す**（見られない区分にはリンク自体が出ない）。表示位置は管理画面と同じ＝インナーは回答率の下、アウターはサンプル数の下②**サーベイ選択から「（終了）」を外す** `c7e255b`＝読み手には実施中/終了の別が操作に影響しないのでタイトルだけを出す。未使用になった `STATUS_LABELS` も削除（一覧の絞り込み条件 `active`/`closed` は不変） |
| 2026-08-06 リリース（その8・**main反映済み**） | **ブランドスコア/市場調査のポータル展開＋管理者の付与＋CSV一括登録**（PR #9 `521cbc5`・**本番デプロイ green 確認済み**）①**コンポーネント化**＝`components/brand-score/BrandScoreView.tsx`（715行）と `MarketSurveyResults.tsx`（619行）を新設。`SurveyResults.tsx` と同じ読み取り専用・自己完結の作り。`readOnly` で管理画面へのリンクとボタンを出し分ける。**派生値もコンポーネント側が持つ**②**ポータル**＝`/portal` にブランドスコア（`BrandScorePortalSection` が取得を担当・期間は1年固定・印象一致度は出さない）、`/portal/market-survey` を新設（`/portal/survey` と同じ作り）。サイドバー「浸透」に市場調査を追加、パンくずとタイトルを登録（`/portal/survey` のパンくずも未登録だったので同時に追加）③**管理者**＝`GET/POST/DELETE /api/admin/members/admin-role`。アカウント管理に「管理者」列。⚠️ **`admin_users` は RLS で自分の行しか読めない**ため、一覧は必ずサーバー経由（service_role）で取ること。最初クライアントから select して全員 OFF に見えていた④**CSV一括登録**＝`POST /api/members/bulk-create`＋`MemberCsvImportDialog`＋純関数 `lib/members/parse-member-csv.ts`（テスト `parse-member-csv.test.ts`）。見出しのゆらぎを吸収し、氏名/メール/パスワードの空・形式・6文字未満・区分の誤り・ファイル内重複を行ごとに弾く。`.csv` と `.xlsx` に対応⑤**市場調査の status 運用を廃止**＝`calculateMarketScore` が status で絞らず「実施日が最新で3段階以上」を選ぶ。取り込み時の status を draft→active に。一覧のバッジは保存値ではなく状態から導出⑥**スコア推移**＝`GET /api/brand-score/surveys/trend`／`market-surveys/trend` を新設し、調査日の点を記録日と同じ系列に入れる。`computeSurveyScores` を切り出してスナップショットと推移APIで同じ式を使う。`DELETE /api/brand-score/snapshots` で記録日を削除可能に |
| 2026-08-06 リリース（**main反映済み**） | **外部市場調査の取り込み＋アウタースコアの2本立て**（PR #6 `cf97ff5`・**本番デプロイ green 確認済み**）①**アウターの2本立て**＝算出式を `lib/brand-score/outer-metrics.ts` に一本化（API とスナップショットに完全複製されていた）。`OUTER_TRACK_WEIGHTS = { market: 0.75, digital: 0.25 }`。**未計測は0点にしない**＝スマート名刺がオフの会社（名刺ページ自体が非公開でログが溜まらない）と名刺PVが `MIN_CARD_VIEWS_FOR_DIGITAL=30` 未満の会社はデジタル接点を null にして分母から外す。リィツは名刺オフのためアウター＝市場浸透79.0（従来は50.0）②**GT集計表の取り込み**＝`lib/brand-score/import-gt-table.ts`。`PTable####` ブロック・`〜・計` の NET 列・行ごとの base N を読む。構造的な総数の破綻以外は警告にして取り込みを止めない（severity=error だけが commit を止める）。数値回答ブロックは型行をラベル行に使うため専用分岐＋`isPercentCell` で実数行/列の範囲チェックを飛ばす。実ファイル41ブロック1,608セルを error 0 / warn 0③**自動割り当て**＝`market-auto-map.ts`（列見出しの慣習 `認知・計`／`導入・購入経験あり・計`／`ロイヤリティあり・計`／`推奨意向あり・計` と設問文の `【第1想起】` で決定論的に候補を出す）。取り込み中に実行して詳細画面へ着地④**母数下限 `MIN_BENCHMARK_BASE_N=50`**＝「各企業認知者ベース」の設問は認知率が低い会社ほど母数が小さい。n=27 の 81.5%（22人）を n=182 の 78.0% と同列に並べていたためロイヤリティが「12社中2位」と出ていた（レポートは1位）。除外して**調査会社のレポートと5段階の値・競合順位が一致**⑤**5段階以外の読みどころ**＝`market-extras.ts`。市場の期待と自社イメージ（Q5×Q6・選択肢が同一なので順位で突き合わせ・母数が違うため%の引き算はさせない）／ブランドパーソナリティ（SD法の `Aに近い・計`）／認知経路／事業浸透度／サービス評価。**設問コードでは判定しない**（調査会社・年度で番号が変わる）⑥**カード別AI考察**＝`market_surveys.insights`。プロンプトに「想起は純粋想起なので%が構造的に低い」「重視点とイメージは分母が違い順位でしか比べられない」を明記⑦**市場浸透の年次推移**＝`GET /api/brand-score/market-surveys/trend`。スナップショットには転記しない（総合＝インナー×50%＋アウター×50% の合成値なので、市場調査だけ実施日に差し込むと意味が壊れる）。調査の実施日と段階スコアから直接組み立てるので、割り当てを直せば推移も自動で追随⑧**UI**＝アウターの系列色を緑に統一（スコア推移グラフの凡例と対応）／凡例とリンクの**文字は黒**（識別は色印が担う）／ダッシュボードの入口を `/admin/brand-score` に統一（`/admin` と パンくずが `/admin/dashboard`＝タイムライン分析に着いていた）／市場調査カードの日付を日まで出す（月までだと「2026/06 〜 2026/06」になり期間が読めなかった）。**純関数のテスト**＝`import-gt-table`／`market-stage-score`／`market-auto-map`／`market-extras`／`outer-metrics` |
| 2026-08-05 リリース（その2・**main反映済み**）（2026-10-27 確認：origin/main に反映済み） | **インナーサーベイの評価軸を5段階に統一＋ブランド浸透ジャーニー**（`feature/brand-penetration-journey`・`3bf9c18`〜`e684629` の9コミット・**未push**）。WHY/HOW/WHAT から **認知→理解→共感→行動（反転点）→推奨** へ評価軸を移行。同じ設問を「何が弱いか（構成要素）」と「どこで止まっているか（浸透段階）」の2軸で見る設計①**`lib/brand-score/funnel-stages.ts` 新設**＝段階マップ（32問構成／30問構成）・`resolveStage`（`reference_data.stage` 上書き → sort_order 対応表 → null）・`calcFunnel`・`calcGroupFunnels`・パターン判定4種・`PASS_THRESHOLD=3.5`。**対応表は定点観測の基準なので変更禁止**（変えると前年比が無意味になる）。単体テスト `funnel-stages.test.ts` で正規化式・重み付け・判定順・5段階が揃わない場合の null を網羅②**総合スコアの算出式を変更**＝`calculate-snapshot.ts` を WHY35%/HOW30%/WHAT35% の加重平均から**全32問の単純平均**へ。移行時点では両者とも 62.0 で一致したが**偶然の一致**であり、過去スナップショットは旧式のまま＝推移グラフは基準が混在する③**段階スコアをスナップショットに保存**＝`inner_stages` jsonb に `{"awareness":59.3,...,"environment":62.0}`。手動API・cron 両方の INSERT に列を追加④**画面**＝総合＋5段階のスコアカード（5段階は1枚のカードに集約・行動は反転点として淡インディゴ＋リング）／**段階別の詳細**（段階ごとに全社バー＋本社=オレンジ・現場=緑の丸印、最下位設問、転換率と「最大の漏れ」バッジ、共感⇄行動間に反転点の破線）／**段階の通過率**（個人単位。各段階平均3.5点以上を通過とし、上流をすべて通過した人だけを数える累積。人数は実カウントで丸め計算しない）／設問別スコアは既定を浸透段階にしタブを 浸透段階/構成要素 の順に。**WHY/HOW/WHAT のマトリクス・役職別スコア・部署別スコアは軸統一と矛盾するため削除**（部門比較は段階別詳細と通過率に統合済み）⑤**検算**＝survey `3f434cb6`(n=392) で段階スコア5つ・転換率4つ・累積通過率15マス・部門別スコア・回答者数(SP 243/BO本社 149) がすべて Supabase 実測値と一致 |
| 2026-08-05 リリース（その4・**main反映済み**）（2026-10-27 確認：origin/main に反映済み） | **分析レポートとの軸統一＋カード別AI考察＋記録設定の再構成**（`feature/survey-report-alignment`・`00fa799`〜`baee859` の21コミット・**未push**）①**軸の一本化**＝クライアントの分析レポート（PPTX 15枚）は30問を「4領域（理念浸透/ブランド理解/行動体現/文化・定着）」で切り、画面は5段階で切っていたため、同じデータで最下位が食い違っていた（レポート＝行動体現3.37／画面＝理解57.1）。原因は Q24「自部門の貢献を説明できる」が設問番号の並びでは行動体現の塊に入るが意味は「説明できるか」＝理解であること。**領域軸を画面から削除**し、設問別スコアの軸を「浸透段階（既定）／設問タイプ WHY・HOW・WHAT」の2つに整理。**ダッシュボードのインナースコアも WHY/HOW/WHAT から5段階に変更**（段階が解決できないサーベイのみ従来表示にフォールバック）②**カード別AI考察**＝`app/api/brand-score/surveys/[id]/insights/route.ts` を新設。inner-score の集計結果を要約して渡し「与えられた数値だけを根拠にする」と縛って4カード分の考察を生成、`brand_surveys.insights` に保存。**未生成のときだけ初回表示で1回**走らせ、以降は保存分を表示（毎回APIを叩かない）。作り直しは「AI考察を再生成」ボタン。生成された数値（10.9pt差・19.4pt差・149人中32人など）を全て画面の実測値と突き合わせ**捏造ゼロを確認**③**記録設定の再構成**＝有効/無効トグルを「自動／任意」の選択に変え、自動を選んだときだけ頻度・起点日をモーダルで設定。内部的には `enabled` の true/false に対応するのでスキーマ・Cron は不変④**表記と体裁**＝本社/現場→**BO（本社含む）/SP** に統一・**SPを先に**並べる（母数が大きい側）／最弱段階はオレンジ・最強段階は青（棒は系列色のまま）／サーベイのタイトルをどの状態でも編集可（blur/Enterで即PATCH）／**パンくずの親をリンク化**して戻る導線に（詳細→一覧、ダッシュボード系4タブ→ダッシュボード）／ブランドスコアの操作行を左寄せ・期間を先頭に／**部署別スコア表を削除**（サーベイ詳細のSP/BO別表示に統合済み）⑤**Cowork向けレポート修正指示**を Drive `c118_RTM/RTM_ブランド戦略会議/260805_インナーブランディング調査レポート_修正指示_v1.md` に作成（単位を0〜100へ・4領域→5段階・30問→32問・通過率スライド新設・ドライバー分析とDO NOTは残す） |
| 2026-08-06 リリース（その7・**main反映済み**・PR #9/#10） | **役職区分の仕上げ＋ポータルのスコア読み込み改善**（`feature/survey-report-alignment`・**Vercel Preview green**・main より 23 コミット先行）①**区分の「未設定」を廃止** `05f2291`＝migration `20260806150000_role_category_default_staff.sql`（既存 null → staff バックフィル、`default 'staff'`＋`NOT NULL`）を追加。**本番未適用**。UI 側は一覧セレクト・編集フォームから「未設定」を削除し、初期値を staff に。`memberRoleLabel(null)`→「従業員」／`isStaffRole(null)`→true／`isPortalPageVisibleForRole` は区分未指定を staff として判定するよう変更（従来は「区分未設定なら常に表示」だった）②**ポータルのブランドスコアを page-cache 化** `71e6938`＝`portal-brand-score-{companyId}` に inner/outer/snapshots/2種の推移/前回比をまとめて保存し、再訪時はキャッシュを `useState` の初期値に流し込んで**スケルトンなしで即描画**、裏で5本を再取得して差し替える（stale-while-revalidate）③**サイドバー会社ヘッダーの表示** `769a9f8`／`473cc59`／`b0bb6b1`／`5fd4290`＝区分ラベル追加→スローガン除去→**従業員はスローガン・経営層/管理職は区分ラベル**に整理。判定は `isStaffRole` を使い、migration 未適用で `role_category` が null の行でもスローガン側に入るようにした④**設定の説明文改訂** `4d8aa76`／`6754bc4`＝「区分・未設定のメンバーは常に表示」を削除し、既定が「従業員」であることを明記して1文に統合⑤**メンバー一覧の名前セルを `whitespace-nowrap`** `e2c5cd7`（「山田尊明」が「山田尊／明」と折り返していた）。**管理者バイパスは現状維持**（`isAdmin` は区分に関わらず全ページ表示）＝区分の効きを実機確認するには非 admin の staff アカウントが要る |
| 2026-08-06 リリース（その6・**main反映済み**・PR #9/#10） | **ダッシュボード周辺の微整**（`feature/survey-report-alignment`・**Vercel Preview green・main 未マージ**）①**ポータルトップのスローガンと挨拶の装飾・上下入れ替え** `62e9b3b`＝挨拶（ようこそ、○○ さん）を大見出しに、スローガンを小さな副題として下段に置く。DOM 順を挨拶→スローガンに、className だけを swap ではなく順序も入れ替え（h1 タグは温存）②**タイムライン分析の指標カードを1行に収める** `beb7cef`（別セッション）。**本セッションの staging は `git add -p` で私の hunk のみ選別**し、`app/portal/page.tsx` に混在していた KPI 区分ゲート差分（他セッションの WIP）は working tree に温存 |
| 2026-08-05〜06 リリース（その5・**main反映済み**）（2026-10-27 確認：origin/main に反映済み） | **メンバー区分＋区分ごとの表示設定＋サーベイ結果のポータル表示＋ダッシュボード既定タブ＋記録ボタン移動**（`feature/survey-report-alignment`・**`02e49ee` として commit・push 済み・Vercel Preview green 確認**・main 未マージ）①**メンバー区分**＝`profiles.role_category`(executive/manager/staff・migration `20260805150000`・**本番適用済み**)。アカウント管理の一覧インライン選択＋編集フォームで設定。サーベイの role_category と同語彙②**区分ごとの表示設定**＝`companies.portal_role_visibility`(jsonb・migration `20260805153000`・**本番適用済み**)。管理画面「設定」に「区分×ページ」のトグル表を新設し会社ごとに保存。判定は `lib/constants/member-roles.ts` の `isPortalPageVisibleForRole` に集約（管理者・区分未設定は常に表示／機能トグルオフは区分に関わらず非表示）。既定は目標・KPIとサーベイ結果を従業員に非表示。反映先＝ポータルのサイドバー＋各ページ(kpi/timeline/learning/survey)＋ダッシュボードのKPIカード③**サーベイ結果のポータル表示**＝管理画面の結果ビューを `components/brand-score/SurveyResults.tsx`（data/questions/insights を props に取る自己完結・読み取り専用）へ切り出し、`/portal/survey`（一覧から選択→フル結果）で表示。区分で出し分け。**管理画面詳細ページの重複解消（同コンポーネントへの差し替え）は未実施**④**ダッシュボード既定タブ**＝サイドバー「ダッシュボード」の遷移先を `/admin/dashboard`(タイムライン分析)→`/admin/brand-score`(ブランドスコア)に変更⑤**記録ボタン移動**＝ブランドスコアの「スコアを記録」を上部ツールバーから「記録設定」カード内へ（`SnapshotScheduleCard` に `recordSlot` prop 追加）。TSエラー0件・実データで動作確認済み。※`app/portal/page.tsx` は北川さんのスローガンWIPと私のKPI出し分けが混在（コミット時要切り分け） |
| 2026-08-05 リリース（その3・**main反映済み**）（2026-10-27 確認：origin/main に反映済み） | **管理画面全ページのカード間余白を16pxに統一** `ca2b9b6`（`feature/brand-penetration-journey`・**未push**）。ページごとに `mb-6`(24px)/`mb-3`(12px)/`space-y-6`/grid `gap-3`(12px) とバラついていたカード**間**の余白を、縦・横すべて16px（Tailwind の `4`）へ統一。①カード自身の下余白 `mb-6`/`mb-3`→`mb-4`②カードを積むコンテナ `<div>`/`<form>` の `space-y-6`/`space-y-8`→`space-y-4`（brand系5ページ＋company 計11）③カードのグリッド `gap-3`→`gap-4`＋コンテナの `mb-3`/`mb-6`→`mb-4`（dashboard/analytics/brand-score 計11）。**カード内部の余白（`CardContent` 内 space-y 等）は不変**。admin配下17ファイル。TSエラー0件・grepで非16px残ゼロ・ダッシュボードを実ブラウザで実測（グリッド横16px・カード縦16px・崩れなし）。※`app/portal/page.tsx` の未コミット変更（スローガン入れ替え）は別作業のため本コミットに含めていない |
| 2026-08-04〜05 リリース（その1・**main反映済み**） | **Googleフォーム回答の取り込み＋ラーニング機能のオンオフ＋パスワードリセット導線**（`4bc7d8f`／`7d3eb43`・**本番デプロイ確認済み**）①**Googleフォーム取り込み**＝`/admin/brand-score/surveys` に「回答を取り込む」を新設。Excel/CSV をドラッグ＆ドロップ（複数可）。職種別にフォームを分けた場合は**複数ファイルを1サーベイにマージ**し、ファイルごとに部署ラベルを付けて部署別比較できる。設問は文言一致で同一視し、片方にしかない設問は追加設問として登録（**設問文は書き換えない**）。回答ラベル→1〜5は決定論的な接頭辞マッチで**AIを使わない**。変換できないラベルが1つでもあれば取り込みを拒否（黙って欠落させない）。失敗時はサーベイごと削除して巻き戻す。取り込みぶん（`source='imported'`）は closed でも削除可能②**1000行上限バグの修正**（既存バグ）＝PostgREST の既定上限により、回答が1000行を超えるサーベイで集計が先頭1000行だけの値になっていた。エラーも警告も出ないため気づけない状態（実例: 243名×30問=7,290行で約1.1pt のズレ）。`lib/brand-score/fetch-all-rows.ts` を新設しページングで全件取得（inner-score／calculate-snapshot／knowledge-gap の3箇所）。**毎日3時のスナップショット cron も影響を受けていた**③**ラーニングのオンオフ**＝`learning_enabled` を feature-toggles に追加。設定画面のトグルでポータル・管理画面の該当メニューとページを非表示に（データは保持）④**パスワードリセット導線**＝`/forgot-password`・`/reset-password` を新設。Site URL が LP（Supabase クライアントを読まない）だったためリンクを踏んでもトップが開くだけだった問題を解消。`resetPasswordForEmail` に `redirectTo` を明示し Site URL に依存しない。メールアドレスの存在有無は画面に出さない（総当たり対策）⑤**その他**＝4ファイルに重複していたダッシュボードのタブ定義を `lib/constants/dashboard-tabs.ts` に集約／役職 `staff` の表示を全画面「従業員」に統一／ダッシュボード系4ページのパンくずを「ダッシュボード › タブ名」形式に統一 |
| 2026-07-27 リリース | **ブランディング用語wiki（/wiki）新設・230語を全公開** `9a5938d`＋`9d1a737`（**本番デプロイ済み**）。`app/(site)/wiki/` に index／詳細／カテゴリ別の3ルート、`components/wiki/` に TermCard・TermDetail・QuoteBlock・RelatedChips・SourceList、`lib/wiki/queries.ts` に anon キーの公開データ取得、`lib/types/wiki.ts` にカテゴリ7件と型、`scripts/seed-wiki.ts` にシード。**段階公開の予定を変更し、北川判断で230語を一括 `published` に**（基礎・核心23語でレイアウト検証 → 問題なしを確認のうえ残207語を UPDATE）。カテゴリ別内訳＝基礎・核心23／構造・管理28／命名・言語18／視覚・デザイン25／顧客・市場26／戦略・マーケ連携54／特化・応用56。**AI補完176語は未監修のまま公開中**＝Cowork 側の `AI補完監修チェックリスト.xlsx` を並行で進め、修正が必要な用語だけ後日 terms.json 更新＋個別 UPDATE で直す運用 |
| DB マイグレーション（2026-07-21 適用） | `metric_definitions`(20260721005131) — 会社ごとの指標辞書（metric_key/display_name/canonical_unit・UNIQUE(company_id,metric_key)・RLS superadmin_all＋select）。**加算のみで既存挙動は不変** |
| DB マイグレーション（2026-07-18〜19 適用） | **本番適用済み・全て加算で既定値のため既存挙動は不変**：`desired_evidence`(20260718133238) ／ `proof_point_measurements`(141811) ／ `desired_evidence_evaluations`＋失効スナップショットトリガ(141841) ／ `value_propositions.lifecycle_state`(141907) ／ `element_relations` relation_type +4種(141920) ／ `desired_evidence_rule_hashes` RPC(20260719025247)。ローカル `.sql` は実 version にリネーム済 |
| DB マイグレーション（2026-07-16 適用） | **DDLなし**（アプリ層のみ）。※2026-06-30 適用分（既記載）: `blocked_competitor_domains` / `companies.approval_status` / `companies.competitor_flag`。※2026-07-14 その5分: `companies.representative_profile TEXT` も引き続き有効 |
| 2026-07-21 リリース（その4） | **関係語彙の意味制約＋未接続→AI草案焦点フロー＋孤立ブランドカラー列UI再撤去＋admin用語統一**①**関係語彙の整理と意味制約DBトリガ** `1b87b5a`（別セッション）＝`element_relations` の relation_type に意味制約 DB トリガを追加、`communicatedAs` を廃止し未来設計4種の作成経路を整理、裏づけは `evidencedBy` 辺に一本化、出所を構造化②**未接続クリック→AI草案の焦点表示** `cf64422`（別セッション）＝「未接続 N件」チップから要素をクリックするとブランドマップ内で該当要素をフォーカスし、繋ぎ先のAI草案を承認/手動入力へ導くフローを実装③**孤立ブランドカラー列UI再撤去** `8f723b6`（本セッション）＝`companies.brand_color_primary/secondary` は 2026-04-06 に「AI・表示側の参照を brand_visuals へ移行」の際にスーパー管理から一度撤去されたが復活していた孤立列。実データで smart card の参照経路を追跡（`/card/[slug]/page.tsx:187-193` は `visuals?.color_palette.accent_colors[0].hex` を読み、ID INC. は `#06B6D4` で `companies.brand_color_secondary=#0055ff` は未参照と確認）してから UI のみ再撤去。DB列と唯一の残存参照 CIマニュアルPDF (`lib/ci-manual/data-fetcher.ts`) は温存④**admin ユーザーメニュー用語統一** 同 `8f723b6`＝サイドバー内「サービス画面」→「ポータル画面」に変更。superadmin/design-system の「サービス画面」語はデザイントークンスコープ用語（LP系 vs shadcn系）で別意味のため触らず |
| 2026-07-21 リリース（その2） | **オントロジーウィザードUIの徹底統一＋言葉のルールUI整合＋診断ツール表現ルールライブ表示＋個別 fix**①**ステッパー/ステップUI 統一**（`6529166`/`3bbb120`/`16febed`/`e6e64d0`/`1ca05a5`/`2b1210c`/`552c7fb`/`05e06fc`）＝ステッパー線の先頭丸からのはみ出し修正／「AI草案を生成」をステップ見出し行の右端へ移動／全ステップのAIアクションを共通 `AIButton(S)` に統一／ステップ見出しをツール側と同じ体裁に統一＋「Step N:」表記＋ステップパネル囲い解除／「編集する」展開部パディング16px統一／ステッパー上下余白 16→24px②**「編集する」開閉アニメ**（`c71e459`）＝grid-template-rows 0fr↔1fr で高さアニメーション③**言葉のルールUI整合＋AI草案 fix**（`52405ed`/`1b8bd2f`/`1d58798`/`4f3af9b`/`2c2b475`）＝ポータル表示に合わせて NG/OK 2カラムボックス化＋sourceバッジ追加／NG/OK例をカード全幅に拡張／scope 列は UI 撤去（DB列・機構は温存）／AI草案の NG/OK例も登録済み一覧と同じ2カラムボックスに／AI草案の承認登録が失敗する不具合を修正（source を manual に戻す）＋docs更新 (`4303098`)＝表現ルール追加生成（診断ベース）を設計済みバックログとして記録④**パーソナリティ診断ツールに表現ルールライブ表示**（`add3089`/`2dc2522`）＝診断ツールに「登録済みの表現ルール」をライブ表示／表現ルールを1セクションに統合（診断由来の二重表示を解消）⑤**個別 fix**（本セッション: `33174c5`/`0430c1e`/`2eb64a7`）＝理解度テスト管理の◯×問題で選択肢IDの `'true'/'false'` が `uppercase` 描画で幅からはみ出し「TRUE しい」等の文字化けを起こしていた問題を修正（`single_choice` 時のみ id バッジ表示）／2026-07-15 に `/admin/members` だけダーク化したものを他 admin ページとの一貫性のため revert（`fe9e4ac` の revert）／superadmin ブランドマップ埋め込み表示の背景を `#f8fafc` → 白 `#ffffff` に統一（フルスクリーンのダークは維持） |
| 2026-07-16 リリース | **SEO土台補修＋3ドメインシナジー実装の連投**①**4ツールの無料枠を「月に3回・毎月1日リセット(JST)」に統一** `c719519`＝新規 `lib/tools/free-limits.ts` に `MONTHLY_FREE_LIMIT=3` / `getCurrentMonthStartUtcIso(now?)` / 共通エラー文言 `MONTHLY_LIMIT_REACHED_MESSAGE`（「翌月1日 0:00（日本時間）にリセットされます」）/ LPバッジ文言 `FREE_TIER_BADGE_LABEL`（「無料で月に3回まで利用可能」）を集約。4つの sessions/route.ts（stp/persona/personality/colors）に `.gte('updated_at', 月初JST)` フィルタを追加、colors は上限チェックが未実装だったため新規に追加（`in_progress` チェック後、新規作成前に月次カウント→403）。4LP の CTA バッジを共通定数参照に統一。JST 月初境界テスト4ケース通過。実DB影響評価: 切替により新規ブロックされる既存ユーザーは実質ゼロ②**4ツールLPに可視FAQ＋構造化データ追加** `1d44ed2`＝各LPの CTA 直前に `<details>` アコーディオンで4問Q&A、`FAQPage` + `BreadcrumbList` JSON-LD を出力（既存 `SoftwareApplication` は維持）。**表示Q&Aと FAQPage schema は「配列単一ソース(`FAQ_ITEMS`)」で構造的に完全一致担保**（Node 検証で4LP×4問=16ペアの1文字一致を実測確認）。BreadcrumbList は「ホーム→各ツール名」の2階層で schema のみ（画面表示なし）。Q&A 内容は全て LP表記・コードで裏取り済（無料回数=`FREE_TIER_BADGE_LABEL`準拠、colors の WCAG/CSS出力/自然言語調整は HIGHLIGHTS+コード確認、時刻具体化は安全側で回避、aggregateRating は実レビュー無しのため不採用）③**API route の lazy init 化で Preview ビルド復活** `57c93a2`＝`app/api/members/create/route.ts` と `app/api/members/register/route.ts` がモジュールトップレベルで `createClient(URL, SERVICE_ROLE_KEY!)` を呼んでいたため、`SUPABASE_SERVICE_ROLE_KEY` を Preview に置かない方針下で Preview ビルドが `Collecting page data` フェーズで落ちていた。既存の `getSupabaseAdmin()` を handler 内で呼ぶ lazy init に変換（ロジック・レスポンス一切不変）。他 createClient を使う route 24本は helper 関数内呼び出しで既に安全（触っていない）。**実DB で会員作成・登録が 200+ 正常INSERTすることを確認**（テックブリッジ企業借用でテストデータ作成 → 検証 → 直後に auth.users/profiles/members/invite_links を削除して痕跡ゼロ）④**3ドメインシナジー用 @graph JSON-LD 実装** `d6ead6f`＝`app/layout.tsx` の `<head>` に Organization/SoftwareApplication/WebSite の3ノードを追加。Organization は `@id=https://branding.bz/#organization`、`parentOrganization`/`publisher` で `https://include.bz/#organization` を親参照、`logo=https://branding.bz/logo.svg`、`sameAs` は `[include.bz, branding.bz, designnow.design, facebook.com/include.bz, instagram.com/include.bz/, twitter.com/include_bz]` の6項目で include.bz/designnow.design と同一配列（名寄せ担保）。SoftwareApplication は有料プラン混在のため `offers` を意図的に省略（有料SaaS本体を 0円と偽らない方針）、description に「無料ツールも公開」を明記。WebSite は `inLanguage=ja`。**Footer の会社情報カラムに `https://designnow.design/` (DESIGN NOW) リンクを追加** し include.bz ↔ branding.bz ↔ designnow.design の可視相互リンクが3辺揃った。全13公開ページで3ノード発火を実測確認⑤**SEO 引き継ぎ資料 v2 に午後作業を追記** `2a0d5ed`/`e8c4370`＝§11（GA4 発火確認・4LP FAQ 実装・**★重要**: Google が2023-08以降 FAQ リッチリザルトを政府/医療限定にしたため一般企業の FAQPage schema はリッチリザルト表示されない知見・被リンク設計確定版：include.bz Tips 5記事から各ツールLPへ1リンク差す表）＋§12（route lazy init 完了、`lib/supabase.ts` module-top-level `createBrowserClient` の潜在リスク：現状は env が入っているので実害ゼロだが env オペミス時に再発する構造） |
| 2026-07-15 リリース（その2） | **公開LP＋認証周辺の大規模統一**①**フッターCTA強化型へ刷新** `4a87dec`＝ポータルCTA・SNS・会社リンクを1コンポーネント化し `components/Footer.tsx` に集約（`components/lp/Footer.tsx` は削除、全公開ページで同一）②**ページ遷移フェードイン＋#アンカースムーズスクロール＋FinalCta統一** `02938f2`＝`components/lp/PageTransition.tsx` を `(site)/(marketing) layout.tsx` に挿入し `key={pathname}` で毎遷移 0.45s fade-in／`html { scroll-behavior:smooth }` + `[id] { scroll-margin-top:5rem }`（固定ヘッダ64px+余白）／FinalCta の文面・見出しサイズを features 下部に統一③**フッター機能列のリンク切れ修正** `513d6e9`→`4902ab2`＝一旦全部 `/features` に集約→`GlowCard` に `id` prop を追加し `/features` 各カードに `feature-brand/timeline/kpi/score/card` の id 付与→フッターを `/features#feature-xxx` に戻す（実測: スクロール後 top=80px＝5rem オフセット効き済み）④**LP共通コンポーネント化** `0e160e4`＝(a)`components/lp/tools.ts`（構築ツール4種の href/label/icon/color/desc をSSOT）(b)`components/lp/ToolCard.tsx`（グラデーション付きカード本体）(c)`components/lp/FinalCta.tsx`（青ラジアル装飾カード末尾CTA、default title/lead/primary＋secondary/note で features とトップを共有／注意書き「※業種業態によってはご利用をお断りする場合があります」をデフォルト表示）(d)`app/(site)/features/page.tsx` の構築セクションにツールカード追加＋「ブランド掲示」を浸透セクション先頭へ移動＋ツール説明文を2行に拡充(e)規約・プライバシー・特商の3ページヒーローを `PageHero` に統一し「最終更新日」を children で受ける形に統一（features/news と font/color/margin 完全一致・実測で18px/white60/mt-24 一致確認）⑤**規約本文 pt-6 統一＋FAQアコーディオンアニメ** `1a6d795`＝3ページ本文セクションに `pt-6` を追加（padding-top 24px 実測一致）／FAQ をネイティブ `<details>` から `components/lp/FaqItem.tsx`（`useState`＋grid-rows[0fr→1fr] トリック）に置換し 300ms ease-out で滑らかに開閉（実測: grid-template-rows 0px→111px, transition-duration 0.3s, cubic-bezier(0,0,0.2,1)）⑥**/admin/members ダーク化** `fe9e4ac`＝layout.tsx で親レイアウトの padding を負マージンで打ち消し、`bg-[#08080a] text-white` でページ全域を染める／Card/Table/Skeleton/Input/バッジ/amber リクエスト box を公開LP同等のトーン(border-white/10, bg-white/[0.03], emerald/rose)に統一。**サイドバー・AdminHeader は他 admin ページと共有のため未変更**（部分適用）⑦**認証ゲート/スプラッシュを共通化＝11ページを `/admin/login` に統一** `55d3a4c`＝新規 `components/admin/GateShell.tsx`（リキッドグラス+Specular+BottomLogo、cardStyle は `/admin/login` と完全一致、primary/secondary ボタン対応）＋新規 `components/admin/AuthSplash.tsx`（白背景+text-black/40 の中間画面）。AdminDataProvider / PortalDataProvider / SuperAdminShell のゲート画面3種（承認待ち・権限なし・ローディング）を GateShell + AuthSplash に統一／OAuthコールバック2ページ（`/portal/auth/callback`, `/admin/login/callback`）＋後方互換リダイレクト5ページ（`/portal/login`, `/tools/{stp,colors,persona,personality}/auth`）を AuthSplash に統一し白フラッシュを解消⑧**404/500/loading をブランドデザインで実装** `a044e29`＝`app/not-found.tsx`（リキッドグラスカードで「🔍 ページが見つかりません」）／`app/error.tsx`（GateShell で「⚠️ エラーが発生しました」＋再試行/トップへ）／`app/loading.tsx`（AuthSplash）。Next.js デフォルトの英語 404 画面を置換⑨**ゲート画面の絵文字を lucide アイコンに置換** `9e7362e`＝🚫→`ShieldAlert`（PortalDataProvider/SuperAdminShell と統一）／⏳→`Hourglass`／🔍→`SearchX`／⚠️→`AlertTriangle`。全て size=48・GateShell 側の text-white/70 を継承 |
| 2026-07-15 リリース（その1） | **スーパー管理サイドバーの整備**①**承認待ちの通知バッジ** `3e12092`＝`companies.approval_status='pending'` の件数をサイドバー「新規登録の承認」に赤バッジ表示（0件なら非表示・100件以上は`99+`）。初回/ページ遷移時に再取得＋承認/却下直後は `signup-requests-changed` カスタムイベントで即時反映。`rounded-full` は**globals.cssの本文14px底上げ対象外**にする意図も兼ねる②**バッジを項目の上下中央へ** `ad5b019`＝shadcn `SidebarMenuBadge` 既定の `top-1.5`(上寄せ)で中心が4px上にずれていた。同じ peer variant キーで上書きし `top-1/2 + -translate-y-1/2`（実測: 153px→157px＝テキスト中心と一致）③**アクティブ/ホバー背景を背景色に馴染ませる** `27d0923`＝背景を無彩色(`0 0% 10%`)に変えた際にアクセントが紺(`213 45% 35%`)のまま取り残され明度+25pt・色相ありで浮いていた→通常管理画面と同じ「背景と同色相・明度+8pt」の関係に合わせ `0 0% 18%` に（border も無彩色化）。識別は白文字＋`font-semibold` が担う（コントラスト13.6:1）④**ロゴをbzマークに差し替え** `47971b8`→`8525291`→`53e0c2e`＝ShieldCheck＋琥珀色背景を廃止し、北川さん提供の元画像を `public/logo-mark.png` として採用（Desktop の `Group 8963.png` 1024x1024 を `cmp` でバイト一致確認。一旦作った再現SVGは削除＝二重管理を残さない）⑤**ロゴ外線** `066e549`→`8964aba`→`ea9b6ad`→`cf45508`＝`border-gray-300`→`500`→`600`→`700`(#374151) と段階調整。下限の目安＝`gray-800`(#1f2937)は画像背景 #222222 と同化し外線の意味が消える⑥**サイドバートグルのサイズ統一** `3353dfd`＝スーパー管理だけ既定 `h-7 w-7`(28px/アイコン16px)のままで、通常管理画面・ポータルの `size-11 [&_svg]:size-6`(44px/24px)と不揃いだった→同一指定に統一（CLAUDE.mdのタップ領域44px基準にも合致）⑦**ファビコン・PWAアイコンを提供のbzマーク画像に差し替え** `68ce83b`＝`public/logo-mark.png`（濃グレー背景#222222＋白マーク）を**正本**にし、`scripts/gen-pwa-icons.mjs` をベクターパス描画（白背景＋濃マーク）から**画像リサイズ方式**へ書き換え。出力＝`icon-192`/`icon-512`/`icon-maskable-512`/`apple-icon`(180)＋**新たに favicon も生成対象に**（`app/icon.svg` 削除→`app/icon.png`(512) へ置換、`app/favicon.ico` を64pxで再生成）。ImageMagick不在のため .ico は **PNG-in-ICO をNodeで自作**（sipsで可読・ICOヘッダ type=1/count=1 を検証）。**2026-06-07 の白黒反転（`85b04b1`＝濃背景＋白マーク→白背景＋濃マーク）を再反転して元の濃背景＋白マークへ戻した形**。素材が全面塗りのため purpose:any も角丸なしの正方形になる（iOS/Androidは自動マスクのため実害なし）。**iOSはホーム画面に再追加しないと更新されない** |
| 2026-06-30 リリース（未記載だったので追記） | **新規owner登録を superadmin 全件承認制に＋競合ドメイン警告** `8449c72`（設計書: `Documents/Claude/ID_bzサービス開発/260630_新規owner登録_競合ドメイン承認制_設計_v1.md`）。目的＝**ID INC. の競合（同業ブランディング会社）が branding.bz を不用意に覗きに来るのを防ぐ**（§4「同業者対策」の残タスクだった承認制ゲートの実装）。①`/api/signup` が企業を `approval_status='pending'`・members を `status='pending'`/`is_active=false` で作成（**行は作る＝パターンA**）。自動ログインを廃止し signup step4「承認待ち画面」へ②登録メールドメインを `blocked_competitor_domains` と照合し `competitor_flag`。**一致しても自動ブロックせず**承認キューで⚠警告（誤検知対策・フリーメールは判定不可のため人手判断）③superadmin へ承認依頼メール（競合一致は件名に⚠）④`AdminDataProvider` が `approval_status='pending'` の企業を「承認待ち」画面でブロック（superadminは対象外）⑤`/superadmin/signup-requests` に承認/却下UI＋API。**承認**=company active＋members有効化＋本人へ承認メール、**却下**=本人へ却下メール後に members/profiles/admin_users/companies/auth user を削除。同ページ下部で競合ドメインの手動CRUD（RLSで直接）。**設計の肝**＝承認待ちでも members 行を作るので oauth-gate（下記）が孤児と誤判定して削除しない |
| 2026-06-21 リリース（未記載だったので追記） | **Googleログインを既存メンバー専用化＋新規登録の開発者通知** `29ef82f`。「Googleで続ける」は `signInWithOAuth` が `auth.users` を自動作成するが、新規登録(`/api/signup`)と違い members を作らないため、**members無しで詰まる＋メールアドレスを占有して再登録が衝突**していた（実際に孤児アカウント2件を発見・削除）。`/portal/auth/callback` が `POST /api/portal/oauth-gate` を呼び、members（status問わず）と admin_users がどちらも無い孤児なら service_role で `auth.users` ごと削除→signOut→`/portal/auth?error=not_registered`。**pending member / admin は削除しない**。併せて `/api/signup` 成功時に開発者へ通知メール（env `SIGNUP_NOTIFICATION_EMAIL`、未設定なら `CONTACT_NOTIFICATION_EMAIL`）。**方針A**（Google＝既存者専用・新規はメール登録）を採用 |
| 2026-07-14 リリース（その5） | **代表者プロフィール機能＋ポータル微整**①**代表者プロフィール新設** `853fb28`＝`companies.representative_profile TEXT` を追加、管理画面 基本情報の代表者名の下に `AutoResizeTextarea`「プロフィール（任意・改行可）」、ポータル `/portal/about` は当初 事業内容の上に別ブロックで表示 → `c43bfb4` で「代表者」行の名前直下に段落として統合（whitespace-pre-wrap で改行反映、空なら非表示）②**180字超はもっと読むトグル** `a1e4ce8`＝先頭180文字＋「…」表示、「もっと読む/閉じる」で切替③**開閉に高さアニメーション** `a8d58b2`＝サブコンポーネント `RepresentativeCell` を新設、`useRef`＋`useEffect` で `scrollHeight` を実測し `height: 0 → scrollHeight → auto` の3段階遷移で確実に animate（300ms ease-out、初回マウントは `didMount` ref で発火抑止）④**ポータル「私たちについて」を接し方の下へ** `685f160`＝「私たちの『らしさ』」グループ内の最下段（順: 考え方→感じられ方→見え方・聞こえ方→接し方→私たちについて）⑤**会社名主/副の言語トグル追従** `591ac8c`＝ポータル `/portal/about` のヘッダ会社名表示を `companies.name_display_lang` に連動（`ja`: H1=日本語表記/下段=英語表記, `en`: H1=英語表記/下段=日本語表記）。両モードで実データ切替→表示確認済、現在は日本語モードに戻し |
| 2026-07-14 リリース（その4） | **ポータルナビ再編＋基本情報フォームの精整**①**ポータル「私たちについて」を「私たちの『らしさ』」グループの先頭（考え方の上）へ移動** `23684bb`＝ユーザーメニュー内の項目は削除。事実情報（会社名・設立・代表者・事業内容）→らしさ（考え方/感じられ方/見え方・聞こえ方/接し方）の順で読める導線に②**ポータル『私たちについて』事業内容カードのミニマル化** `72200e8`＝左端の青バー（`bg-ds-app-accent`）と通し番号 01/02.. を削除、単純な枠だけのカードに③**基本情報「概要」見出し・説明文を削除** `28f95bf`＝h2「概要」と説明文「ポータルの『私たちについて』ページに表示されます（任意）」を除去。設立/代表者フィールドは残置④**「ウェブサイトURL」→「ウェブサイト」に短縮** `fe5eb6e`（表示側ポータルは「公式サイト」のまま。用語統一は保留）⑤**各セクション間の余白を20→32pxに統一** `1417689`＝全7セクション（ロゴ/企業名/設立/代表者/業種/ウェブサイト/事業内容）の `mb-5→mb-8`、実測で全gap=32px⑥**設立/代表者を1カラム独立セクションに分割** `13a7e03`＝旧 `grid-cols-1 sm:grid-cols-3` 内2セルから、各 `mb-8` の独立ブロックに（他セクションと同じ32pxリズム）⑦**設立/代表者の小ラベルをh2装飾に統一** `df15f3b`＝旧 `<p className="text-[11px] text-gray-500 mb-1.5">` → `<h2 className="text-xs font-bold mb-3">`。7見出し全て H2/14px/700/mb-12px/同色⑧**代表者の入力幅を日本語表記と同じに** `21fef26`＝`sm:grid-cols-2` の1カラム分でラップ（実測 328.5px＝日本語表記と一致） |
| 2026-07-14 リリース（その3） | **ポータル「私たちについて」新設＋会社情報フォーム再編**①**ポータル会社概要ページ新設**＝`/portal/about` を追加（会社名 日/英・ロゴ・設立/代表者/業種/公式サイト・事業内容を表示。サイドバーナビ/パンくず/タイトル登録, `0b77a14`）→「私たちの『らしさ』」の下へ移動 `cc7da98` →サイドバーヘッダー（会社名ブロック）のリンク先を `/portal/about` に `f8f1b18` →最終的にユーザーメニュー（マイプロフィールの上）へ移動しメインナビの独立項目は廃止 `74a91a6` ②**名称/アイコン統一**＝「会社について」→「私たちについて」に統一（会社限定でなく中立に、管理画面セクションも「概要」に, `f36a63a`）／アイコンを Building2→Users に `2fb6f04`（プレースホルダー修正 `c172d5d`／スローガン表示を削除 `52fc9f7`）③**事業内容の移動**＝編集を「ブランド方針」→「基本情報」へ、ポータル表示を「考え方」→「私たちについて」へ移動 `d66838b`。共通コンポ `components/shared/BusinessContentEditor.tsx` を新設。データは `philosophy_elements` の `element_type='service'` 行、表示順は `brand_guidelines.business_content_sort`。guidelines の `syncPhilosophyElements` は service を触らない（value/action_guideline のみ同期）ため service 行と衝突しない④**基本情報「設立」を年/月ドロップダウン化** `d015429`＝沿革（`2011年5月` 文字列保持）と共通ヘルパー `lib/year-month.ts`（`parseYearMonth`/`formatYearMonth`/`YEAR_OPTIONS`）に切り出し、沿革も import 差し替え⑤**基本情報から「競合企業・サービス」欄を削除** `f1d5f92`（UIのみ。`companies.competitors` 列と shared-profile ツール連携、`/api/admin/competitors/suggest` は温存。competitors を load/save から除去）⑥**基本情報から「所在地(address)」欄を削除** `f3b6061`（UIのみ。列は残置）⑦**基本情報の並び順入れ替え** `4344e3d`＝概要（設立/代表者）を業種の上へ。新しい並び: ロゴ→企業名→概要→業種→ウェブサイトURL→事業内容⑧**会社情報の競合カラードット** `9594609`＝未指定は #888888 でフォールバック、空値のドットは非表示 |
| 2026-07-13 リリース（その2） | **フォーム機能拡張（スローガン説明文・沿革入力改善・画像並べ替え/複数UP・企業名トグル）＋ポータル微調整**①**スローガン説明文**＝管理画面ブランド方針のスローガン下に「説明文（任意）」を追加、ポータル「考え方」でスローガン直下に本文canonicalで表示（`brand_guidelines.slogan_description`, コミット `62c8846`）②**沿革入力の刷新**（`app/admin/brand/guidelines/page.tsx`）＝年をフリーテキストから「年ドロップダウン＋月ドロップダウン（任意）」に（year フィールドに "2011年"/"2011年5月" の整形文字列で保持＝DB/ポータル不変・既存データ互換, `f551a1a`/月幅圧縮 `59b1bb9`）／各行をドラッグ並べ替え可能に（SortableHistoryItem, `0d8e1ca`）／出来事欄を複数行入力（AutoResizeTextarea, `bb8e2b3`）＋ポータル沿革の出来事に `whitespace-pre-wrap` で改行反映（`31db652`）③**ポータル「考え方」余白**＝行動指針・事業内容の項目間を 8px→12px（space-y-3, `0b14443`/`e17fef3`）④**ポータル「見え方」ロゴ基本形**＝`PortalImageCard` に `fit="width"` を追加し画像を幅フィット表示（左右レターボックス余白解消, `efc9f66`）＋角丸なし・画像間 gap-2→gap-4（16px）（`75df6c5`）⑤**管理画面ビジュアルの画像操作**＝ロゴ基本形画像をドラッグ並べ替え（`4eb8882`）／ロゴガイドラインは「登録順/カスタム」トグルを廃止し常時ドラッグ並べ替えに統一（`0fbd9b7`）＋セクション自体もドラッグ並べ替え（SortableSection, `65bce2e`）／画像アップロードを複数選択対応（ロゴ基本形・各セクション・参考画像の3スポットに `multiple`＋順次アップロード、10枚上限は残り枠まで, `1017df4`）⑥**会社情報の企業名を日本語/英語＋表示トグルに一本化**（`app/admin/company/page.tsx`, `2a3fb1c`→`a1ab1fd`）＝単独の「企業名またはブランド名」入力を廃止し「日本語表記」「英語表記」＋表示トグル（日本語/英語, 既定=日本語）に再構成。保存時に `name` を選択表記へ同期（選択側が空なら他方→従来nameでフォールバック）→スマート名刺・サイドバー・ポータル等は既存の `name` 参照のまま表示が切替（30+ファイル不変）。旧単一 name は初回読込で ASCII→英語表記/他→日本語表記へ移行。読み方は一旦追加後に撤去（`name_reading` カラムは残置・無害）。**実データ設定**: ID INC. の日本語表記を「アイディ株式会社」に設定＋トグル日本語で保存済（表示が「アイディ株式会社」に。英語へ戻すはトグル英語で保存） |
| 2026-07-13 リリース（その1） | **管理画面ブランド基盤の編集UI再構成＋本文/ラベル装飾の全面統一**（コミット `3e72a14`・32ファイル）①**カード整理**＝ブランド方針/ビジュアル/バーバル/パーソナリティ/ブランド戦略の各ページでカードのマージ・分割・並べ替え。セクション間余白を32px（`space-y-8`/`mb-8`）に統一。バーバルは「コミュニケーションスタイル＋表現ルール」を1枚に統合、パーソナリティは「概要＋特性」を統合、ブランド戦略は「ターゲット概要＋主なターゲット＋ターゲット適合マップ」統合・「自社の立ち位置＋ポジショニングマップ」統合＋カード順を整理②**ラベル装飾統一**＝ビジュアル（カラーカテゴリ/フォント）・バーバル・ブランド戦略（軸ラベル/プロット項目/プレビュー）の小見出しを共通ラベル `FieldSubLabel`（text-[11px] text-gray-500）に統一③**ブランド戦略の編集機能追加**＝(a)自社の強み/競合の特徴をポジショニングマップの各プロット項目カード内で編集可能化（自社=`companies.strengths` / 競合=`competitors_analysis[].traits`、名称が会社名と一致する項目を自社判別）。読み取り専用だった「自社の強み」「競合分析」カードは廃止 (b)自社の立ち位置を管理画面で編集可能化（ターゲット名/ステートメント/なぜなら、`brand_stance_statements` を brand_personas row0 に保存）④軸選定の根拠を軸ラベルの下へ移動＋枠（bg-gray-50 rounded p-3）を撤去、「各企業の配置根拠を見る」detailsを撤去⑤ビジュアルの「ロゴの基本形…」補足をロゴ基本形タイトル直下へ移動⑥サイドバートグルのアイコンサイズをポータルに合わせる（`size-11 [&_svg]:size-6`）⑦ポータル・構築ツール・共有コンポーネント（TargetDeepDive/PositioningMapAndStance/PersonalityRadar/BrandPersonalityCard等）の本文を canonical（`text-base text-foreground/80 leading-relaxed`）に統一、セカンダリラベル/余白/カード装飾を微調整 |
| 2026-07-11 リリース | **STP UI整理: Step3/4/5 のマップ・ターゲット表示を統一**①**Step4（ポジショニング）**＝「自社・競合の一覧」カードを廃止しマップに完全統合。要素追加/選択はマップ上で完結（右上に "競合他社を追加" ピルボタン）、点クリックでフローティングパネル（位置スライダー＋AI根拠）→「詳しく編集」でモーダル（名前/色/traits/削除）。「AIで再生成」を「ポジショニング」見出し右へ移動、説明文は「このポジショニングをもとに」を削り「各ターゲットに対して自社が何者として…」だけを残す。ポジショニングマップ見出し右にAIボタン、要素追加ボタンはマップ内右上に。軸選定オーバーレイとマップ本体の余白を80→96pxに調整②**Step3（ターゲティング）**＝「ターゲット市場候補」と「ターゲット適合マップ」を1枚のCardに統合、罫線なしで連結。適合マップのスライダーカード内に軸選び方セレクターを内包、"軸を確定/変更可" ボタンの状態表示化（従来 "軸を確定/ロック解除"→現在の状態を示す "軸を固定中/軸を変更可"）、二重表示の軸固定中バッジを削除。グレーセグメントに `animate-pulse` を追加（クリック促進）。「軸の選び方」行をカードとマップの間へ、AIで提案生成ボタンとの左右関係を入れ替え。「購買決定要因」のラベルを「ターゲットは何を重視して選ぶか」に変更。メインターゲットカード右上の AIで提案生成 ボタンをタイトル行の縦中央に整列（top-3→top-4）③**Step5（確認・出力）**＝戦略整合性スコアパネルを削除（未使用の checkConsistency import と useMemo も掃除）。「自社の強み」「競合分析」を "ターゲット" セクションから "ポジショニング" カード内（マップの下）へ移動。共通コンポ `PositioningMapAndStance` に `belowMap` slot を追加。自社の強み本文を白カード（rounded-md border p-3）で囲み、競合分析カードと意匠統一。競合分析にマップと同じ色丸（18px h/w、白ボーダー2px、opacity 0.85）＋社名テキストも同色に④**全ツール横断の見出し余白統一**＝共通コンポ `FieldHeading` に mt-8 デフォルトを追加（+ 全ページ最初の h2 のみ `mt-0` で打ち消し）。h2＋AIButton のフレックス行ではボタン(28px)との items-center 整列オフセット分だけ mt を減らして（mt-7=28px or mt-3=12px + オフセット4px）合計32pxを維持。ToolStep1BasicInfo.tsx の "現状の顧客層" と "競合企業・サービス" セクション、colors Step1 の "既存のブランドカラーがある"、STP Step3 "ターゲット適合マップ"、STP Step4 "ポジショニングマップ" で修正⑤**メイン/サブターゲットカード意匠統一**＝STP Step3/Step4/Step5・portal/strategy・admin/brand/strategy・共通 PositioningMapAndStance/TargetSegmentCards の**6ファイル**でメインカード・サブカードとも境界線を `border-2` に統一⑥**Step5「ターゲット別立ち位置」カード内のターゲット名文字を 18px（text-lg）に統一**。TagInput の内側パディングを 8px に戻し（一時 16px 検討→revert）、Step4のAI推奨ラベル「軸ロック中」表示を削除⑦**STP Step3で「自社の強み」を Step4 に完全移動**（AI生成・必須制約もStep4側へ）＋Step3の「競合分析（任意）」を Step4「自社・競合の一覧」に統合。既存セッションの `session_data` から `positioning.items[].traits` が抜けた分を、`companies.strengths`/`companies.competitors_analysis` から Step4 マウント時に**空欄のみ**自動バックフィル |
| 2026-07-10 リリース | **STP分析ツール T/P表示のコンポーネント化＋ポータル/Step4との共通化**（コミット `e797452`）①`components/shared/` に `TargetSegmentCards`・`TargetDeepDive`・`TargetFitMapPreview`・`PositioningMapAndStance` を新設し STP Step5・Step4・`portal/strategy` の3箇所で共通利用②ポータル `portal/strategy` にターゲット深掘り情報を新規表示③STP Step5 のセグメンテーション（S）セクションと外枠カードを削除しシンプル化④STP Step4 で自社の立ち位置カードを先頭配置、軸選定根拠テキスト削除⑤STP Step3 の `pr-24` をメインカードのみに限定⑥`SurveyBanner.tsx` の見出し文字色をアクセントカラーに⑦segmentation は本体（brand_personas/companies）への同期廃止。**修正コミット** `e797452` で `PersonaCarousel` の `title` prop 未コミット分を追加し本番ビルドエラーを解消 |
| 2026-07-09 リリース | **ペルソナビルダー UI 微調整＋丸型ピル/タグ 14px 統一**①ペルソナビルダー Step4（ジャーニー）＝「感情カーブ（優先度の注釈）」見出しを 18px、ペルソナ名アコーディオンを 16px、「タッチポイント候補プール」上の区切り罫線を削除し余白を mt-5+pt-5(40px) → mt-8(32px) に整理。加えて Step2（ペルソナ生成）の各ペルソナ見出し「ペルソナN」を 18px に（コミット `520f2f1`）②**システム全体**＝`globals.css` の「本文最低14px」一括ルールの除外から `.rounded-full` を撤去し、丸型ピル/タグ（期待印象タグ・各ツールのタグチップ等）を本文と同じ 14px に統一（アバターは text-2xl 等で対象外・ボタン/タブ/Badge/ステッパーは除外維持）。※ personality の Step4 診断結果表示は一旦入れて revert 済み（元の「実行専用ステップ」仕様に戻す） |
| 2026-07-02 リリース | **カラー定義ツールの UX 全面改修＋ブランドステージ削除**（コミット `f1c31f3`）①**Step1（基本情報）**＝補足テキストを見出し直下へ移動＋文言リライト、業種セレクトの背景を白に統一②**Step2（イメージ入力）**＝「追加の質問」を常時表示化、キーワード選択エリアを白カードで括り「ブランドイメージを表すキーワード（3〜5つ）」見出し追加、カテゴリラベルを `FieldSubLabel` で統一、キーワードチップのパディングを 10x12、選択済みリストを独立コンポーネント（`SelectedKeywordList`）に切り出して「選択済み＋追加の質問」を1枚の白カードに統合、ムードボードのラベルを「前のボード/次のボード」に③**Step3（AI提案）**＝見出し「提案パレット + 件数」追加、「AIで再提案」を Sサイズで同一行右端に、パレットカード全体クリックで選択（`role="button"`＋キーボード対応、タブとボタンは `stopPropagation` で保護）、「提案理由」「プレビュー」を `FieldSubLabel` に統一、区切り罫線＋16px間隔で整列、タブUIをスライドインジケーターでアニメーション化＋文字を太字に④**Step5（確定・出力）**＝STP/ペルソナと同じ `ToolConnectActions` パターンに再構成、スティッキーフッターに PDF ダウンロードを移動、CSS 変数コピーはゴーストボタンで温存、連携済み時のグリーンサクセスボックス追加⑤**ブランドステージのコード全消し**＝実効がプロンプト1行のみで機能への影響が薄いため、色ツール入力/バリデーション/state/保存、`generate` プロンプト、`competitors/suggest` プロンプト＋SELECT列、管理画面の編集UI/型/定数/保存の**全参照を削除**。`companies.brand_stage` カラムは後回し（アプリからの参照は消滅済み） |
| 前回リリース（2026-06-27〜28） | STP分析ツールの一連の改修①段階1の決定論化（temperature=0・軸両端ラベル）②ターゲット適合マップを C案（推奨即生成＋遅延切替＋キャッシュ）へ③死蔵データ表示④根拠データを本体へ⑤ConnectModal 累積バグ修正 |
| 前々回リリース（2026-06-24） | ①管理画面ペルソナ保存を id保持sync 化②ペルソナTier1パラメータを離散カラム化＋編集可能に③未使用voice／孤立フィールド撤去④Step4名称を「ジャーニー／タッチポイント」に統一 |
| 未コミットWIP | **2026-10-27 時点：0件**（2026-08〜09 から別セッションで残っていた4件を整理して commit・push。`.claude/launch.json` autoPort=false と `CLAUDE.md` 共通ルール追記＝`2314d86`、`scripts/wiki-seed/` の引用品質ルールと terms.json＝`2455e1e`。terms.json の引用202件は本番 DB の wiki_term_quotes 202件と一致＝DB は投入済みでリポジトリだけ遅れていた）。以下は前回の記録：**2026-10-06 時点：変更4件（すべて別セッション作業・触っていない）** — `.claude/launch.json`（autoPort）・`CLAUDE.md`（共通ルール追記）・`scripts/wiki-seed/QUOTE-FILTER-RULES.json`・`scripts/wiki-seed/terms.json`（用語 wiki の監修）。持ち主のセッションで commit が必要。12アーキタイプの wiki ページ追加はこの `terms.json` の commit 待ち。以下は前回の記録：**2026-09-14 その4 時点：変更4件（すべて別セッション作業・2026-08-19 から放置・触っていない）** — `.claude/launch.json`／`CLAUDE.md`／`scripts/wiki-seed/QUOTE-FILTER-RULES.json`／`scripts/wiki-seed/terms.json`（+468/−326行）。SQL の2フォルダは本コミットで記録済み。以下は その3 時点の記録: **2026-09-14 その3 時点：変更4件（別セッション作業・触っていない）＋未追跡1フォルダ** — `.claude/launch.json`／`CLAUDE.md`／`scripts/wiki-seed/QUOTE-FILTER-RULES.json`／`scripts/wiki-seed/terms.json`／**未追跡 `scripts/news-fix-260914/`**（ニュース更新SQL一式 01〜04＋README、20:56〜58 作成）。※訂正（その4）: `scripts/news-fix-260914/`・`scripts/wiki-fix-260914/` は別セッションのファイルではなく、**Cowork 側で作成し、Cowork 側で本番実行した記録**。**TSエラー0件・console.log を含むファイル18件**。以下は 2026-08-25 時点の記録: **2026-08-25 時点：3件（すべて別セッション作業）** — `CLAUDE.md`／`scripts/wiki-seed/QUOTE-FILTER-RULES.json`／`scripts/wiki-seed/terms.json`。**TSエラー0件・console.log を含むファイル18件**。以下は前回の記録：**2026-08-16（その13）時点：なし**（ワークツリー clean）。**TSエラー0件・console.log を含むファイル17件**。以下は前回の記録：**2026-08-16（その11）時点：なし**（ワークツリー clean）。**TSエラー0件・console.log を含むファイル17件**。以下は前回の記録：**2026-08-16（その10）時点：なし**（ワークツリー clean）。**TSエラー0件・console.log を含むファイル17件**。以下は前回の記録：**2026-08-16（その9）時点：なし**（ワークツリー clean）。**TSエラー0件・console.log を含むファイル17件**。以下は前回の記録：**2026-08-16（その8）時点：なし**（ワークツリー clean）。**TSエラー0件・console.log を含むファイル17件**。以下は前回の記録：**2026-08-16（その7）時点：なし**（ワークツリー clean）。**TSエラー0件・console.log を含むファイル17件**。以下は前回の記録：**2026-08-15（その6）時点：なし**（ワークツリー clean）。**TSエラー0件・console.log を含むファイル17件**。以下は前回の記録：**2026-08-15（その5）時点：なし**（ワークツリー clean）。**TSエラー0件・console.log を含むファイル17件**。以下は前回の記録：**2026-08-14（その5）時点：0件**（ワークツリー clean・`origin/main` と同期）。**TSエラー0件・console.log 0箇所（app/配下）**。以下は前回の記録：| 未コミットWIP | **2026-08-14（その4）時点：8件（すべて別セッション作業）** — `app/(site)/plan/page.tsx`（本セッションの Free 5名表記もここに同居）／`app/api/plan-change-requests/route.ts`（管理者のみに絞るガード追加）／`app/portal/` 配下6件。**TSエラー0件・console.log を含むファイル16件**。以下は前回の記録：**2026-08-14（その2）時点：なし**（ワークツリー clean）。**TSエラー0件・console.log 0件（app/配下）・npm run build 緑・entitlements.test.ts 全ケース pass**。以下は前回の記録：| 未コミットWIP | **2026-08-14 時点：なし**（ワークツリー clean）。**TSエラー0件・console.log を含むファイル 15件（app/・lib/・components/ 合計）**。以下は前回の記録：**2026-08-06（その10）時点：なし**（ワークツリー clean）。ただし **`main` に 27 コミットが未 push** で残っている＝コミット済みだが未共有。以下は前回の記録：**2026-08-06（その9）時点：`lib/brand-score/funnel-stages.ts` 1件**（別セッション作業・本セッションでは触っていない）。内容＝`StageScore` に生の平均 `avg`(1〜5) を追加し、`stageScoreOf` を `stageStatsOf` に置き換えて平均と0〜100スコアを同じ計算から返すようにするもの。**丸めた 0〜100 から平均を逆算すると小数第2位がずれる**（実例: BO の推奨は生の平均 3.1252＝3.13 だが 53.1 から逆算すると 3.12）という、既出の「丸めた値を再集計すると誤差が拡大する」教訓と同型の対処。以下は前回の記録：**2026-08-06（その7）時点：なし**（ワークツリー clean・stash は `stash@{0}` の古い別件のみ）。※ セッション途中で別セッションの CSV 一括登録 WIP により `app/admin/members/page.tsx(615)` で `Upload` の未 import による TS エラーが出ていたが、`7e8f9fa`「CSVでアカウントを一括登録できるようにする」の commit で解消済み。以下は前回の記録：**2026-08-06（夕方）時点：`app/portal/page.tsx` の KPI 区分ゲート差分1件のみ残存**（別セッションの WIP。挨拶・KPI カード条件の `kpiEnabled` を `kpiVisible = kpiEnabled && isPortalPageVisibleForRole(company,'kpi',...)` に差し替え）。※上記の その5 セット（14ファイル＋新規6件）は `02e49ee` で commit・push 済み・Vercel Preview green 確認。以下は前回の記録：**2026-08-06 時点で14ファイル＋新規6件（すべて別セッション作業・本セッションでは触っていない）**: メンバー区分（`lib/constants/member-roles.ts`＋migration `20260805150000`）、ポータルの区分別表示制御（migration `20260805153000`）、ポータルのサーベイ結果（`app/portal/survey/`＋`components/brand-score/SurveyResults.tsx`）、admin/portal 各所。**互いに参照し合っているだけで main のビルドには影響しない**ことを確認済み。※`SnapshotScheduleCard` の `recordSlot` は本セッションのコミット漏れだったため `63e19d7` で回収済み。以下は前回の記録：**2026-08-05 時点で15ファイル＋新規6件**: ポータルのサーベイ回答画面（`app/portal/survey/`）、役職カテゴリ（`lib/constants/member-roles.ts`＋migration `20260805150000_add_member_role_category`）、ポータルの役職別表示制御（migration `20260805153000_add_portal_role_visibility`）、`components/brand-score/`、admin/portal 各所。※別セッションが `SnapshotScheduleCard` に `recordSlot` prop を追加中（記録ボタンをカード内に入れる作業）。以下は前回の記録：(a) `app/admin/brand/visuals/page.tsx`, (b) `lib/page-cache.ts`。※前記録のフルスクリーンアニメと3amberボタン強化は別セッションが `c697373 ui(superadmin): プレゼンモードの開閉にフェード＋スケールのアニメーションを追加` として先に本流へ取り込んで消化済み。stash 0件 |

---

## 1. プロジェクト概要

| 項目 | 内容 |
|------|------|
| プロダクト名 | branding.bz |
| 運営 | ID INC.（アイディー株式会社、CEO: 北川巧） |
| カテゴリ | 中小企業向けブランディングSaaS |
| コア機能 | ブランド構築→浸透→発信の一貫支援 |
| 本番URL | https://branding.bz |
| デプロイ | Vercel自動デプロイ（git push） |

### Supabase
- Project URL: https://wfabdmfgngjtihhlrrpk.supabase.co
- RLS: **全テーブル有効**（旧「無効」記載は実態と相違）。ポリシーはテーブルごとに異なり多くが緩い（authenticated=true 等）ため本番前に精緻化が必要。読み書きは service_role の API Route が基本。新規テーブル（learning_*）は**ポリシー無し=deny-all**でservice_roleのみ
- Storage: avatars, logos, brand-assets, timeline-images

---

## 2. 現在のフェーズ

**Phase 2 進行中 — タイムライン・KPI・Brand Score**

### 開発フェーズ履歴
- ✅ Phase 0: スマート名刺プロトタイプ
- ✅ Phase 1: ブランド掲示＋スマート名刺＋管理画面＋ポータル
- 🔄 Phase 2（現在）: タイムライン、KPI、Brand Score（サーベイ・マイクロフィードバック・ダッシュボード）
- ⬜ Phase 3: ミニアプリ群（STP・カラー定義・ペルソナビルダーは完了）

### 3レイヤー構造
1. **構築**（ミニアプリ群）— 理念・コピー・カラー・ペルソナをAIで策定。無料〜フリーミアム
2. **浸透**（branding.bz本体）— ブランド掲示・Good Jobタイムライン・KPI・学習。月額サブスク
3. **発信**（スマート名刺）— QRコードから個人プロフィール＋企業ブランド表示

---

## 3. 完了済み機能

### 🆕 構築ツール「ビジョンマップ」を追加（2026-12-24・**PR 確認待ち・未マージ**・DB変更なし）

- **何か**: ミッション・ビジョン・バリュー・行動指針を1枚の図（A3 横）に組む、branding.bz への呼び水の無料ツール。`/tools/vision-map`（紹介）・`/tools/vision-map/app`（本体）。言葉を入れる→型を選ぶ→PDFにする、の3手順。AI なし・月次回数に数えない。
- **北川さんの決定（2026-12-24）**: 作るのは**登録なし**。**PDF は無料登録で、審査前でも渡す**。ブランド方針への反映は審査のあと。
- **型は4つ**（北川さんの決定 2026-12-24・最初の公開から4つ）: A 行動からたどる／B 3列で並べる／C 中心へ向かう（バリューと行動指針の説明文は載せない）／D 未来への道のり（いま→中期ビジョン→ビジョンを道で結ぶ。行動指針の説明文は載せない）。型を替えても入れた言葉は残る。D の景色は図形だけで組み、色は会社のメインの色から作る。中期ビジョンが空なら途中の道しるべごと消える。ビジョンの時期（`visionWhen`）は D にだけ出て、DB には反映しない。
- **紙面は1か所で組む**: `lib/vision-map/layout.ts` が描く部品の一覧を出し、画面（SVG）と PDF（react-pdf）は同じ一覧をそのまま描く。改行と「あと○字」は両方で必ず一致する。文字幅は `lib/vision-map/metrics/*.json`（`node scripts/build-vision-map-metrics.mjs` で `public/fonts` から作る。**書体のファイルを替えたら作り直す**）。
- **文字は縮めない**: 決めた大きさで入らなければ「あと○字削ってください」と出し、PDF は保存できない（API 側でも止める）。
- **入力は保存しない**: 作りかけは localStorage だけ。ログイン中の下書きには持ち主を付け、別の人・ログアウト中には出さない。ログアウトで消す。
- **反映**: `/api/tools/vision-map/connect`。項目ごとに選び、書き換えは確認必須（409）。**`philosophy_elements` の行は消さない**（消すと `element_relations` と目標の結びつきが道連れになる。Good Action は行動指針の題名の文字で分類している）。読み込んだときの行 ID → 同じ題名 → 追加 の順に合わせる。題名が変わるときは画面で警告。
- **Free の PDF** は右下に小さく「branding.bz」。Standard 以上は無し（`visionMapUnbranded`）。既存の `pdfExport`（Standard 以上）とは別扱い。
- **登録の流れ**: `/signup?from=vision-map` のときだけ、完了画面から登録したばかりのアカウントでログインして作りかけへ戻る。`/portal/auth?from=vision-map` もツール選択を挟まず戻る（`lib/auth/after-login.ts`）。
- **計測（GA4）**: `vision_map_start` / `_type` / `_pdf_click` / `_signup_click` / `_pdf_download` / `_reflect` / `_contact_click`、`sign_up` に `from` を追加。
- **確認**: `lib/vision-map/vision-map.test.ts`。偽の Supabase を相手に、未ログインで作成→登録→審査前の PDF 保存→反映 API が 403、Standard の管理者で自動読み込み→PDF（表記なし）→反映→ログアウトで下書きが消える、までを通した。**本物の DB・CAPTCHA あり・Google ログインでの確認はまだ**。
- **未対応**: 専用の OG 画像（今は og_default.png）／裏面・A4 折り・多言語。会社のメールアドレスでないと登録できない（既存のルール）ため、フリーメールの人は PDF まで進めない。
- ⚠️ **見つけた既存の問題（未修正）**: `public/fonts/NotoSansJP-Regular.ttf` と `-Bold.ttf` は中身が同じ可変フォントで、既定の太さが 100（極細）。Noto Serif JP の2つも同じ構成。これを使う既存の PDF（STP・ペルソナ・CIマニュアル等）は、細字で太字が効いていない可能性がある（出力した PDF での確認はまだ）。ビジョンマップは使っていない。

### 🆕 ログインなしの公開読み取りを廃止（2026-11-05 その31・**本番適用済み・green**）

- `/card/[slug]` を `lib/public-card.ts`（service_role・列指定・行の絞り込み）経由に変更（`4c0379c`）。未承認の会社の名刺は404、理念は `status='published'` のみ。
- `20261105040609_remove_anon_select_brand_tables` を適用: `companies`・`brand_guidelines`・`brand_visuals`・`philosophy_elements` の anon 向け SELECT を削除し、自社用・superadmin 用を authenticated で追加。
- **方針: 公開ブランドページを作るときも anon の SELECT を戻さず、`lib/public-card.ts` に必要な列だけ足す。**
- [x] ~~**未対応: `profiles_public_card_select`。** anon が68人全員の18列（メール含む）を読める。コードからは未使用になった。削除は別途判断。~~ → 2026-11-24 削除・本番適用（anon 68行→0行）
- [ ] 名刺の404画面の HTTP ステータスは200のまま。原因は `app/loading.tsx`（全ページ共通の Suspense）。一時退避で404になることを確認。直すなら loading の置き場所の見直しが必要。
- [ ] スーパー管理画面の実操作確認は北川さん。

### 🆕 入力サポートのバナーをブランドごとに切り替え（2026-11-05 その30・**push済み・green**）

- スーパー管理のブランド詳細に「ポータルの表示 > 入力サポートのバナー」のスイッチを追加（`c12c774`）。押すとすぐ保存する。
- `companies.setup_support_banner_enabled`（既定 true・適用済み）。ポータルのサイドバーの表示条件に追加。
- 管理画面 `/admin/setup` のバナーは対象外。

### 🆕 ポータル速度の調査と改善（2026-11-04 その29・**push済み・green**）

**間欠遅延の主因が判明: DB のメモリ不足によるスワップ。** `/customer/v1/privileged/metrics` の実測で MemTotal 431MB（Nano 相当）、スワップ使用 約430〜590MB、起動以来のスワップ入出力 各約14億ページ。テスト負荷を止めた75秒でも swap in 98,103ページ（約380MB）・iowait 37%。実行計画がすべて shared hit の同じクエリが 265ms → 3,462ms に悪化し、主キー検索も1〜16秒かかる。ブラウザの CPU 処理は計0.2秒程度で主因ではない。

- [x] **compute を Nano → Micro（1GB）に変更**（2026-11-04 20:22 JST・北川さん指示）。料金は変わらず（確認画面 `+$0.00 per month`）。本番APIの中断は約1分。
- 遅い回線の再現（往復150ms・10Mbps・CPU 1/4、デモ会社、3回中央値）: `/portal` 3.2→2.5秒、`/portal/survey` 2.4→2.2秒、`/portal/market-survey` 2.7→2.4秒、`/portal/visuals` 2.2→1.8秒、`/portal/strategy` 6.0→1.9秒、`/portal/about` 2.2→1.8秒。
- [ ] **ritz@include.bz での再計測は QA が実施**（リィツの回答11,760行はデモの条件では再現しない）。

コード側の変更（`65248c7` `3bcda89`）:
- 先読み（`next-router-prefetch`）では middleware の getUser を省略。
- 初回は getSession で進め、getUser は3秒後に検証。失効は 401/403 でログインへ戻す（改ざん JWT で確認）。getUser は supabase の内部ロックを持つので、すぐ呼ぶと最初のデータ取得が待たされる。
- `members` に会社とスローガンを埋め込み、最初の取得を2往復から1往復に。
- 機能オフの会社ではタイムライン・KPI・お知らせを取りに行かない（タイムライン・KPI オフで7本削減）。
- `/api/onboarding` の同時呼び出しを1本に。
- closed サーベイの集計を `unstable_cache` でキャッシュ（`lib/brand-score/survey-score-cache.ts`）。サーベイ・設問の更新で無効化（デモ会社で即反映を確認）。キーにデプロイ SHA を含む。
- 市場調査 API を並列化し、`?view=summary` で生セルを省略（デモ 87KB → 7KB）。

市場調査の総合スコア欄（`df1ad60` `d59a42c` `951d38e`）: 見出しを「総合」にし、ランクバッジとバーをサーベイ結果に揃えた。色は市場調査の緑のまま。

### 🆕 QA 再確認の残件（2026-11-04 その28・**push済み・green**）
- **構築ツールLPのヘッダーのログイン** `1c0dd52`：`from` を付け、ログイン後にサービス選択画面を挟む。
- **STP一覧に「ポータルへ戻る」** `2079c0c`：一覧だけ STPHeader を使わず独自ヘッダーだったため漏れていた。
- **登録完了の見出し** `2079c0c`：新規企業でも「参加リクエストを送信しました」と出ていたのを「登録を受け付けました」に。
- **仕様の整理**：「別の企業として新規登録」は新会社を pending で作成し、承認者は ID INC.（superadmin）固定。既存企業への参加のみ、その企業の管理者が承認。
- **参加先の候補を承認済みの企業に限定** `e79eea3`：`check-domain` と `join-company` に `approval_status='active'` を追加。承認待ちの会社に参加すると、オーナーがログインできず止まり、却下時は参加者のアカウントも消えるため。
- **QAデータは削除済み**（北川さんが SQL Editor で実行）：QAテスト／QAテスト2／QAテスト3 の3社、`mail.grokbot.com` の3アカウント、投稿2・セッション4・カラープロジェクト1・行動指針1。他テーブルの件数は削除前と同じ。
- **チケット継続**：ポータルの間欠遅延は、その29 で DB のメモリ不足（スワップ）が主因と判明。

### 🆕 QA 不具合調査の対応（2026-11-04 その27・**push済み・green**）

- **#1 投稿後に一覧が更新されない**: 投稿の INSERT 後、取り直しの GET が失敗・遅延すると空のままになっていた（モックで再現）。`usePostComposer` が保存行を受け取り、取り直しを待たず一覧とページキャッシュへ反映。取得失敗を0件扱いしない。
- **Service Worker**: Supabase の通信が defaultCache の cross-origin（NetworkFirst・10秒打ち切り・認証付き応答をディスク保存）に入っていたので、公開画像以外を NetworkOnly に。旧キャッシュの REST 応答も activate で削除（本番で確認）。
- **#2 登録が遅い**: サーバーの DB 処理は実ログで約2.2秒（createUser 0.5秒）。通知メールを `after()` で応答後に送信し、画面に5秒超の待ち表示と30秒の打ち切りを追加。**実登録での再計測は未実施**（アカウント作成とメール送信を伴うため）。
- **#3 読み込み**: ポータル初回の白画面「読み込み中...」を `PortalShellSkeleton` に。ページ内遷移では本文が空白になる画面なし。
- **#4 行動指針**: 1つだけなら自動選択。未登録時は「未分類で投稿」の案内と登録リンク、押せない理由を表示。
- **#5 プラン表記**: オンボーディングの Standard 案内を実際のプラン差（スマート名刺・PDF書き出し）に修正。
- **#6 もっと見る**: キャッシュ表示の再訪時に初期値 true のままだったのを修正。
- **#7 構築ツール**: ヘッダーに「ポータルへ戻る」。空セッションは1人1ツール1件に限られ、残り回数は完了分だけ数えるので変更なし。

**未解決（要調査）: Supabase 側の応答遅延スパイク。** `edge_logs` の `response.origin_time` で、主キー検索のような軽いクエリも同時に数秒〜18秒かかる時間帯がある（例: 2026-11-04 03:38 / 03:45〜03:51 / 03:59 UTC。同時間帯に QA 計測の負荷も含む）。`pg_stat_statements` の平均は小さく、アイドル後の同時30件は約1秒で再現せず、原因は未特定。SW の有無とは無関係（順序を入れ替えた比較で確認）。次は Supabase ダッシュボードの CPU・Disk IO を同時間帯で確認する。


### 🆕 ロゴ規定ツールの画面を他の構築ツールのトンマナに統一（2026-10-29 その26・**push済み**）

- 独自ヘッダー（「BRAND ASSET QA」＋タブ）をやめ、他ツールと同じ構成に: `StepProgressBar`＋「Step N: 見出し」（text-2xl bold）＋説明文（13px）、下部固定の「戻る／次のステップへ」（丸ピルのボタン）。実寸校正の状態と取り込み数は見出しの右に小さなバッジで表示。コンテナは `mx-auto max-w-4xl px-5 py-8`、背景は白。
- パネルは他ツールと同じ薄いグレーのカード（`rounded-xl border bg-[hsl(0_0%_97%)] p-5`・見出し text-sm bold・説明 13px）、中の箱は白・`rounded-lg`。ボタンは丸ピル（主ボタン＝黒 `bg-primary`、選択チップ＝アクセント青 `ds-app-accent`、h-9）、小さなバッジも丸ピル。アクセント色は `--ds-app-accent` に統一（スライダー・チェックボックスも）。ボタン内の 9〜10px の文字は 11〜14px に。
- 検証ステップの冒頭の説明は見出しの説明文に統合（2重表示の解消）。
- 確認: localhost（テックブリッジ・藤堂）で取り込み→測定→規定→検証→仕様（Markdown コピー）まで表示と操作、コンソールエラーなし。lint エラー0・`next build --webpack` 成功。

### 🆕 構築ツール「ロゴ規定ツール」を追加（2026-10-29 その25・**push済み**）

- **もと**: include.bz の `/tools/logo-checker`（`components/tools/logo-checker/LogoValidator.jsx`・約2,500行の自己完結 React コンポーネント）。branding.bz では `app/tools/logo-checker/components/LogoValidator.jsx` にほぼそのまま移植（UI は元のまま）。
- **中身**: 取り込み（実寸校正・組み合わせロゴの自動分割／版ごとの個別読み込み）→測定（版×出力条件＝カラー・単色・白抜き・1bit の実寸ラダーで最小サイズを記録・自動アシスト）→規定（最小サイズ・クリアスペース）→検証（アプリアイコン・ウェブヘッダー・ファビコン・名刺）→仕様（Markdown でコピー）。AI なし・画像処理はすべてブラウザ内・保存なし（ロゴは端末から出ない）。
- **構築ツールとしての扱い（北川さん決定）**: ログイン必須（`/tools/logo-checker/app`。未ログインは `/portal/auth?from=logo-checker`）・**月次回数に数えない**（AI もサーバー処理も無いため。`BuildToolAppType` には入れず、サイドバーにも残り回数を出さない）・本体連携なし・表示名「ロゴ規定ツール」。
- **移植時に直した不具合**: ①測定で同じサイズをもう一度押して記録を取り消すと値が undefined のまま残り、仕様のサイズ帯チャートが NaN になり「測定結果がまだありません」も出なかった → キーごと削除②仕様の使用シーン表が名刺の版の指定（検証ステップで選んだ版）を無視して自動選択していた → 指定を反映し、規定に足りない場合は「不適合」と明記③描画中に作っていた子コンポーネント（React Compiler の lint エラー）を関数呼び出しに。
- **登録箇所**: LP `/tools/logo-checker`（ダークLP・マゼンタ系）・`components/lp/tools.ts`（トップ・機能ページのカードが5枚になったので `lg:3列 / xl:5列`）・Nav・Footer・管理画面サイドバー・ログイン後のツール選択（カードのみ）・`/portal/auth` の説明文・sitemap・robots（`/tools/logo-checker/app/`）・料金ページ（「ロゴ規定ツール（回数制限なし）」）・`docs/glossary.md`。
- **確認（localhost・テックブリッジの藤堂でログイン）**: LP・本体の表示、テスト用 SVG の読み込み→自動分割（シンボル／ロゴタイプの推定）→4版の登録（縦組みは自動生成）→測定の記録と取り消し（取り消し後は仕様に「測定結果がまだありません」）→記録後の仕様（版カード・サイズ帯チャート）。コンソールエラーなし。tsc 0・lint エラー0（移植ファイルの img 等の警告は残る）・`next build --webpack` 成功。
- **未対応**: 専用の OG 画像（今は og_default.png）／料金ページ「AI構築ツール（各 月3回まで）」の見出しの下に回数制限なし・AI なしのツールが並ぶ表記の整理／スマホでの操作性（2,500行のツールは PC 前提の画面）／include.bz 版の扱い（当面そのまま）。

### 🆕 日程調整ツール（sorou）の取り下げ（2026-10-29 その24・**本番DB適用済み・push済み**）

- その23で追加した「日程調整ツール（sorou）」は、持ってくる予定のツール（include.bz の `/tools/logo-checker`）の取り違えだったため取り下げた。追加コミット `17f759b` を revert（画面・API・ナビ・フッター・サイドバー・ツール一覧・sitemap・robots・料金ページ・用語集・`BuildToolAppType` をすべて元に戻し、ツールカードの並びも4列に戻した）。
- DB: `20261029061534_drop_sorou_tables` で `sorou_events`・`sorou_participants` を削除し、`mini_app_sessions` の app_type `sorou` の行（テックブリッジの確認用1件）も削除。作成時のマイグレーション `20261029055852_create_sorou_tables.sql` は履歴として残す。
- 移植の手順（構築ツールの登録箇所の一覧）は logo-checker でそのまま使う。

### 🆕 テックブリッジ（デモ）に市場調査データ／サーベイの5段階を表示（2026-10-28 その22・**本番DBのデモ会社データのみ変更・コード変更なし**）

- **市場調査**: 架空の GT 集計表（`%表`・13設問・239セル・回答者300名の中小企業経営者／競合4社も架空名）を作り、本物の取り込み API（`/api/brand-score/market-surveys/import`）にテックブリッジの管理者セッションで通した。調査名「2026年度 中小企業経営者の「デジタル化支援会社」認知・評価調査（デモ）」・調査会社欄「デモ用の架空データ」・survey id `28c137ce-…`。5段階すべて自動割り当て（認知49.0／想起47.0／評価40.0／利用34.0／推奨67.0、市場浸透47.0）。読みどころ5種（市場の期待と自社イメージ・パーソナリティ・認知経路・事業浸透度・サービス評価）も表示。他社の実データは使っていない。生成スクリプトは作業用（リポジトリに入れていない）。
- **サーベイ結果の5段階が「-」だった件**: 段階は30問・32問構成なら対応表で決まるが、テックブリッジのデモサーベイは15問のため全設問が段階なしだった。15問の `reference_data.stage` に段階を設定（認知: Q6・7・9／理解: Q1・3・8・10／共感: Q2・4・5／行動: Q11・13・14／推奨: Q12／環境: Q15）。表示は 認知72.2・理解77.1・共感76.4・行動72.2・推奨70.8。
- 補足: 30・32問以外の構成でサーベイを作った会社は、同じく5段階が「-」になる（段階の割り当て画面は無く、reference_data を直接入れる必要がある）。

### 🆕 目標・KPI の保存後すぐ表示に反映（2026-10-28 その21・**push済み・green**）

- ポータル `/portal/kpi`（わたしタブ）の保存で、保存結果（`.select()` で返る行）を先に画面へ反映し、全体の取り直し（fetchData）は待たずに裏で行うように変更。対象: 目標とKPIの初回設定・目標の編集（つながり・行動指針を含む）・KPIの追加／編集／削除。以前は通知が先に出て、取り直しが終わるまで1〜2秒表示が古いままだった。
- つながりを変えたときの KPI の寄与先の自動解除（DB のトリガ）などは、裏の取り直しで反映される。
- 確認: localhost（テックブリッジ・藤堂）で「つながりなし → チーム目標につなぐ → 戻す」を行い、通知と同時にツリーが切り替わることを確認（元の状態に戻し済み）。tsc 0・lint エラー0・`next build --webpack` 成功。
- 未対応（同じ1〜2秒の遅れがある所）: チームタブ・管理画面の会社／チーム目標とチーム／会社KPIの保存（`onChanged` で取り直しを待つ形のまま）。

### 🆕 個人目標を会社目標に直接つなげる（2026-10-28 その20・**本番DB適用済み・push済み・green**）

- **DB（`20261028015635_goals_personal_to_company`）**: `goals_check_relations` を更新し、親にできる組み合わせを 個人→チーム・**個人→会社**・チーム→会社 に（チームを作らない会社・チームに入っていない人向け）。KPI の寄与先は「親目標の KPI」のままなので、個人目標が会社目標につながっていれば 個人KPI→会社KPI も寄与できる。
- **画面**: 個人目標の設定・編集の「つながる目標（任意）」に会社目標も並ぶ（【チーム名】チーム目標 → 【会社目標】の順）。わたしタブのツリーは、会社目標に直接つながっているとき「会社目標 → わたしの目標」の2段。つながっていないときの点線の箱は、チーム目標があれば「チーム目標とつなげる」、無ければ「会社目標とつなげる」。個人KPIの寄与先・表示は、つながる先に合わせて「チームKPI」／「会社KPI」。会社KPIの件数表示は「寄与しているKPI N件」（チームKPIと個人KPIの合計）。
- **確認**: SQL（ロールバック）7項目 — 個人目標を会社目標に直接つなげる／つなぎ替えで元のチームKPIへの寄与は自動で外れる／個人KPI→会社KPIは可・会社目標につないだままチームKPIへは拒否／会社KPIの件数に個人KPIが入る／チーム→個人・会社→チームの逆向きは拒否。localhost（テックブリッジ・藤堂）で会社目標に直接つないで2段のツリーと「寄与する会社KPI」の欄を確認し、元の「つながりなし」に戻した。tsc 0・lint エラー0・`next build --webpack` 成功。

### 🆕 「わたし」タブの目標をツリー表示に（2026-10-28 その19・**push済み・green**）

- 「目標のつながり」カード（3つの箱＋矢印）と目標カードを、1枚のツリーカード `app/portal/kpi/_components/GoalTreeCard.tsx` に置き換え（目標名はカード内で1回だけ。旧 `GoalCard`・`GoalConnectionCard` は削除）。左に幅12pxのレール、右に 会社目標（ラベル「会社目標・<期間名>」）→ チーム目標（「チーム目標・<チーム名>」）→ わたしの目標（26px 太字・編集ボタン 44px・期間＋状態バッジ・「つながりを変える」）。期間名は年度なら「2026年度」、それ以外は「2025年10月〜2026年3月」（`periodLabel`）。
- 状態: チーム目標につながっていない → 点線の箱「チーム目標とつなげると、会社目標までの道すじが見えます」＋「チーム目標とつなげる」（既存の編集ダイアログ。会社にチーム目標が1つも無いときはボタンなしで「チーム目標ができると…」）／チーム目標が会社目標につながっていない → 会社目標の行に「チーム目標がまだ会社目標につながっていません」。行動指針を選んでいる場合は目標名の下に小さく「行動指針：…」（指示書に無いが、旧カードで出していた情報なので残した）。
- 会社・チーム目標を押すと、該当タブに切り替えてその目標までスクロールし、枠を一瞬強調する。
- 確認（localhost・テックブリッジの藤堂でログイン）: つながりなし → 「チーム目標とつなげる」で保存すると会社までのツリーに更新／検証用に会社目標につながっていないチーム目標を一時作成して「チームまで」の表示を確認し、削除して藤堂の目標は元の「つながりなし」に戻した／会社・チーム目標のクリックでタブ移動。コンソールエラーなし。tsc 0・lint エラー0・`next build --webpack` 成功。
- 未確認: スマホ幅の目視（ブラウザのリサイズが効かなかった。点線の箱は `flex-col sm:flex-row`、目標名は `break-words`）。

### 🆕 メンバー一覧にチーム・リーダー表示（2026-10-28 その18・**push済み・green**）

- 管理画面 `/admin/members` に「チーム」列を追加（区分の右）。所属チームを表示し、リーダーは「〇〇チーム リーダー」と強調。区分（経営層／管理職／従業員＝ポータルで見えるもの）とは別軸で、リーダーはそのチームの目標・KPI を作成・編集できる人。列見出しから `/admin/kpi/goals`（割り当て画面）へ。チームに誰も割り当てていない会社では列を出さない。
- 確認: localhost でテックブリッジ（デモ・藤堂でログイン）を表示し、藤堂＝「ブランド推進チーム リーダー」、田中・佐藤＝「ブランド推進チーム」、他は「-」。あわせて、その15〜17で未実施だったテックブリッジの画面確認を実施: わたしタブのつながり表示／チームタブのチーム目標・チームKPI（「寄与している個人KPI 1件」「会社KPI：…」）／会社タブの会社KPI（「寄与しているチームKPI 1件」・閲覧のみ）。コンソールエラーなし。
- 未実施: 一般メンバー（佐藤）でログインしたときの画面（編集ボタンが出ないこと）。権限そのものは RLS の SQL 検証で確認済み。

### 🆕 チームKPIの仕上げ＋会社KPI（2026-10-27 その17・**本番DB適用済み・push済み・green**）

- **寄与件数を実件数に（`20261027135014_goal_kpi_contributions`）**: RPC `goal_kpi_contribution_counts(target_company_id)`（SECURITY DEFINER・件数だけ返す・呼び出し者がその会社のメンバー／管理者でなければ0行・anon 実行権なし）。指示の `kpi_ids` 版ではなく会社単位にした理由: KPI の取得と並列の1往復で取れる（kpi_ids 版は KPI 取得後にもう1往復増える）。ポータルの会社／チームタブと管理画面はこの RPC の件数を表示。
- **寄与リンクの整合**: `contributes_to_kpi_id` の FK は `ON DELETE SET NULL`（確認済み・変更なし）。保存時のトリガ（`goal_kpis_check_relations` を更新）で「寄与先は自分の目標の親目標の KPI」に限定（個人→チーム、チーム→会社）。目標の `parent_goal_id` を変更・解除したら、配下 KPI の寄与先のうち新しい親目標の KPI でないものを NULL に戻すトリガ（`goals_reset_kpi_contributions`。親目標の削除で NULL になったときも動く）。既存データの寄与リンク1件は整合（不整合0件）。
- **会社KPI**: 会社目標の下に KPI の総合進捗・一覧・追加／編集／削除（上限5本・配分合計100%）。ポータル「会社」タブは閲覧のみ、管理画面 `/admin/kpi/goals` の会社目標の下で管理者が編集。チームKPIの編集で「寄与する会社KPI」を選べる（チーム目標が会社目標につながっているときだけ）。会社KPIに「寄与しているチームKPI N件」、チームKPIに「会社KPI：…」。
- **確認（ロール切替の SQL・ロールバック）17項目**: 一般メンバー（佐藤）・管理者でないリーダー（検証中だけ田中をリーダーに）は会社KPIを作成・更新できない（RLS 拒否・0行）／管理者（藤堂）は更新できる／他社（ID INC. 管理者）は TB の KPI 0件・件数 RPC 0行／件数は佐藤視点・藤堂視点・チーム外の鈴木視点（佐藤の個人KPIは RLS で0件しか見えない）で同じ／個人KPI→会社KPIの直接寄与・逆向きの寄与はトリガで拒否／個人目標・チーム目標のつながりを外すと寄与先が NULL に戻る。
- **テックブリッジ（デモ）の3層**: 会社KPI「指名での問い合わせを年間120件にする」（藤堂の権限で作成）← チームKPI「導入事例を6本公開する」← 佐藤の個人KPI「担当顧客の導入事例を2本公開する」。SQL で 個人KPI→チームKPI→会社KPI（と各目標）がつながることを確認。
- localhost（ID INC.）でポータル kpi・管理画面の表示とブラウザからの RPC 呼び出し（200）を確認。tsc 0・lint エラー0・`next build --webpack` 成功。
- **未実施**: テックブリッジのアカウントでの画面確認（会社タブの会社KPI・チームKPIの寄与先選択・件数表示）。

### 🆕 チームKPIの画面（2026-10-27 その16・**push済み・green**）

- **チームKPI**（`components/goals/GoalKpiSection.tsx`）: チーム目標ごとに KPI の総合進捗（配分の加重平均）・一覧（状態・配分・進捗・期限・期限超過）・追加／編集／削除（最大5本・配分合計100%まで）。ポータル「目標・KPI」→「チーム」タブと管理画面 `/admin/kpi/goals` の両方に表示。編集できるのはそのチームのリーダーと管理者（RLS の goal_kpis_* が親の目標の権限で判定。画面から直接書く・削除は影響行で確認）。
- **個人KPI → チームKPI の寄与**: 個人目標がチーム目標につながっているとき、個人KPIの編集で「寄与するチームKPI」を選べる（`goal_kpis.contributes_to_kpi_id`）。個人KPIのカードに「チームKPI：…」、チームKPIに「寄与している個人KPI N件」（見えている分。リーダーはメンバー分も見える）。
- **ダッシュボードの修正**: KPI を `user_id`（＝作成者）で取っていたため、リーダーが作ったチームKPIが自己評価に混ざりうる → 今期の個人目標の KPI だけに限定。
- **確認**: RLS をロール切替の SQL で8項目（リーダーはチームKPIを作成できる／メンバーはチームKPIを作成・更新できない・閲覧はできる／同じチームの一般メンバーは他人の個人KPIを見られない・リーダーは見られる／他社から0件）。テックブリッジ（デモ）にチームKPI 2本（藤堂）と、それに寄与する佐藤の個人KPI 1本を作成。ID INC. の個人KPI・ダッシュボード・振り返りの進捗更新が従来どおり動くことを localhost で確認。tsc 0・lint エラー0・`next build --webpack` 成功。
- **未実施**: テックブリッジのアカウントでの画面確認（チームタブのKPI表示・リーダーの追加／編集・メンバーに編集ボタンが出ないこと）。

### 🆕 目標・KPI の3層化「会社 → チーム → 個人」（2026-10-27 その15・**本番DB適用済み・push済み・green**）

- **DB（`20261027131859_goals_three_levels`）**: `goals`（level = company / team / personal）・`teams`・`team_members`（role = leader / member。リーダーは複数可・teams にリーダー列は持たない）を新設。既存の個人目標2件を **ID のまま** goals へ移行し、`goal_kpis.goal_id` の FK を goals に付け替え。`goal_kpis.contributes_to_kpi_id`（上位 KPI への寄与・任意）を追加。`goal_kpis.user_id` は「作成者」の意味に。
- **期間**: `goal_periods.parent_period_id`（半期→年度）。「今の期間」は種類ごとに1つ（会社=年度、チーム・個人=半期が同時に今になれる）・承認待ちは種類ごとに1つ（自動作成の二重実行を一意制約で止める）。層ごとの今の期間は `lib/goals/types.ts` の `pickCurrentPeriod`。
- **整合はトリガ**: 親の層は personal→team・team→company のみ・同じ会社／期間・チーム・行動指針（`philosophy_elements` の action_guideline）も同じ会社／チームに入れるのは自社メンバーだけ。
- **RLS（すべて authenticated）**: 会社目標=閲覧は自社全員・編集は管理者／チーム目標=閲覧は自社全員・編集はそのチームのリーダー＋管理者／個人目標=閲覧は本人＋同じチームのリーダー＋管理者・編集は本人（削除は本人＋管理者）／goal_kpis は親の目標に従う／teams・team_members=閲覧は自社全員・編集は管理者。判定は SECURITY DEFINER 関数（`goal_is_company_member` ほか。anon の実行権なし）。旧 `personal_goals_select` の public ロールは解消。
- **旧不具合の解消**: personal_goals の `UNIQUE(company_id, user_id)` で新しい期間に個人目標を作れなかった → 「1人1期間1件」（`goals_one_personal_per_period`）に。
- **重複していた承認待ち期間の削除（ID INC.）**: 参照0件を確認して後から作られた方を削除。削除した行: `{"id":"7b984f55-d53b-462c-b236-84d48fe8373a","company_id":"d57a4cea-3ee0-4254-8522-14a5e89d9034","type":"year","start_date":"2025-12-30","end_date":"2026-12-29","is_current":false,"status":"pending_approval","created_at":"2026-02-28 08:17:08.430364+00"}`（残した方は `92d034c9-…`）。
- **件数照合（移行前→後）**: 期間 4→4（重複削除後）／目標 personal_goals 2 → goals 2（ID・会社・本人・タイトル・期間すべて一致）／KPI 6→6（全件 goals に紐付き）。
- **API**: `POST /api/goals`・`PATCH/DELETE /api/goals/[id]`（会社・チーム目標）、`POST /api/teams`・`PATCH/DELETE /api/teams/[id]`・`PUT /api/teams/[id]/members`。会社は `requireCallerCompany`／`requireResourceCompany` でセッションから決め、権限は RLS と同じ条件を `lib/goals/server.ts` で確認。削除は `.delete().select('id')` で影響行を確認。個人目標は従来どおり画面から直接（RLS）。
- **ポータル `/portal/kpi`**: タブ「会社 / チーム / わたし」。わたしタブ上部に「わたしの目標 → チーム目標 → 会社目標」のつながり（＋行動指針）。個人目標の設定・編集で、つながるチーム目標と行動指針を任意で選べる。チームタブはリーダー（と管理者）だけ目標の追加・編集・削除。ダッシュボードのピンクのバナーは従来どおり（未設定ならバナー・設定済みなら進捗サマリ）。
- **管理画面 `/admin/kpi/goals`**（/admin/kpi の上部から入る）: 会社目標の作成・編集・削除、チームの作成・名前変更・削除、メンバーとリーダーの割り当て（部署 `profiles.department` は候補をまとめて選ぶ／チーム名の入力候補に使うだけ。自動作成はしない）、チーム目標の作成・編集・削除。
- **personal_goals を参照していた6か所を goals に置換**: ポータル kpi・useArchivedPeriod・ダッシュボード・管理 kpi・superadmin 会社表示 API（useDashboardReview は personal_goals を参照しておらず変更なし）。
- **退避（`20261027133517_backup_personal_goals`）**: デプロイ green 後に、1/2 適用〜デプロイ完了の間に旧コードが書いた分を goals へ写してから `personal_goals` → `_backup_personal_goals_20261027` に RENAME し、anon / authenticated の権限を外した。
- **確認**: RLS をロール切替の SQL（ロールバック）で22項目確認 — 他チームのリーダーはチーム目標を更新できない（0行）／一般メンバーは会社目標を作成・更新できない（RLS 拒否・0行）／他社（ID INC. 管理者）からテックブリッジの目標・チーム・KPI は 0件／リーダーは自チームの個人目標を見られる・他チームのリーダーと一般メンバーは見られない／同じ期間の2つ目の個人目標は一意制約で拒否・**別の期間には作成できる（旧バグ解消）**。ID INC. のセッションからテックブリッジの ID を指定した API はすべて 403。ID INC. の「年」期間の個人目標と KPI 2件がポータル・管理画面に表示されることを localhost で確認。
- **テックブリッジ（デモ）に作成したつながり**: 会社目標「ブランド認知度を業界トップ3に引き上げる」→ チーム「ブランド推進チーム」（藤堂=リーダー・佐藤・田中）のチーム目標「導入事例を半期で6本公開し…」（藤堂の権限で作成）→ 佐藤の個人目標「担当顧客から導入事例を2本まとめ…」（佐藤の権限で作成・行動指針「お客様目線で考える」）。佐藤の権限でつながりを取得できることを確認。**画面での表示確認はテックブリッジのアカウントでログインして行う必要あり（未実施）**。
- **スコープ外**: リーダーのコメント機能／`companies.goal_period`（JSON）は触っていない／チーム KPI の画面（DB は対応済み）。
- テスト: tsc 0・対象ファイルの lint 0（ポータル kpi の既存 React Compiler エラー2件も解消）・単体テスト 28件 PASS（`lib/goals/types.test.ts` を追加）・`next build --webpack` 成功。


### 🆕 PWA・読み込み高速化・ポータル／管理画面の表示の手直し（2026-10-27・**本番反映済み・green**）

**速さ**
- [x] **Vercel Functions を東京（hnd1）へ**（`df3239d`）。API が米国東部（iad1）で動き、東京の Supabase との往復を1回の API の中で4〜5回直列に繰り返していた。`/api/learning/structure` の応答 中央値 0.243s → 0.110s
- [x] **再読込後に前回の内容をすぐ出す**（`lib/page-cache.ts` に persist。sessionStorage・タブ単位・ログアウトで全消去・デプロイごとに保存先を分ける）。キャッシュを fresh（この読み込み以降に取得）と stale（再読込前の保存分）に分け、「キャッシュがあれば取り直さない」判定は fresh だけを見る＝再読込後は必ず取り直す
  - 対象: PortalDataProvider／AdminDataProvider（社員・会社情報）、ポータルのダッシュボード・ブランドスコア欄・会社概要・お知らせ・ガイドライン・KPI・パーソナリティ・戦略・タイムライン・バリュー・バーバル・ビジュアル・オンボーディング・サーベイ結果・市場調査・ラーニング（一覧・動画）、管理のダッシュボード・分析・ブランドスコア系・お知らせ・目標・KPI管理（`bd80548`・`f08210d`・`2a86643`・`6d32cb1`・`f5e07d0`）
  - 対象外: 管理のブランド設定5画面・会社情報・メンバー・名刺テンプレート・招待リンク（編集フォームのため。古い値を先に出すと入力が上書きされる）。目標・KPI管理は期間の入力欄を触った後は取り直しで書き換えない形で対象にした
- [x] 目標・KPI管理の取得を2段直列 → 1回の並列に（`f5e07d0`）

**PWA**
- [x] **引っ張り更新**（`components/pwa/PullToRefresh.tsx`・`0ebee7b`）。standalone かつタッチ端末のときだけ。引いた分だけ body を下げ、隙間にインジケーター（`34d5693`）。更新中はページを 64px 下げたまま（`50ee62c`）。誤発火の除外: ページ途中・ダイアログ・入力中・内側スクロール・横スワイプ・`data-no-ptr`（STP のポジショニングマップ、BrandMap3D）
- [x] standalone 時だけ `overscroll-behavior-y: none`（引いたときの白い空白を止める・iOS 16+）

**表示**
- [x] サイドメニューの開閉を再読込しても保つ（`05cd44c`）。cookie `sidebar_state` を描画前の head スクリプトで読み、`html[data-sidebar-boot]` で閉じた見た目から描く（静的配信のまま）
- [x] スケルトンから内容に切り替わるときにふわっと出す（`components/ui/fade-in-main.tsx`・`e5af4b3`）。`<main>` を MutationObserver で見て、スケルトン（`data-skeleton`・`.animate-pulse`）が消えた描画で入った要素を Web Animations で 0.35s
- [x] サーベイ結果・市場調査で回答があるのに一瞬「まだ回答結果がありません」が出る（`c8417f8`）
- [x] 「ようこそ、〇〇 さん」を1行に（文字数から font-size を決める・`f07681a`）
- [x] サイドメニュー: スローガン2行で社名が隠れる（`19136ee`）、移動時に社名の上が切れることがある件は防御策（overflow-visible・shrink-0・`ac40082`）
- [x] ネイティブ `<select>` の矢印の右に余白（globals.css で全体に・`026020d`）
- [x] グラフの縦軸の左の余白（ブランドスコアの推移・市場調査・理解度テスト・`bb80fca`・`3883e95`）
- [x] ダッシュボードの並び（目標・KPIと自己評価バナーをブランドスコアの上に・余白をそろえる・`2172ed0`・`2773d23`）、ミッションカードの白い紗 80→70%（`5709413`）
- [x] デモ企業: 藤堂湊のアバター（`avatars/demo/yamada-taro.jpg`）を「山田」→「藤堂」の画像に上書き（Storage のみ・DB 変更なし）

### 🆕 公開サイトの UI 統一（2026-10-07・**本番反映済み・green**）

- [x] **ボタン体系** `components/lp/cta.ts`（L 48px／M 44px／S 36px／XS 32px＝ヘッダー専用／icon）。公開サイトのボタンを `ctaClass()` に集約（`28eaa11`〜`fdf5353`）。管理画面の `components/ui/button.tsx` は別体系のまま
- [x] **見出し体系** `components/lp/heading.ts`（display／title／section／sub／card／cardSm／article）。62箇所を `headingClass()` に（`f07322b`）
- [x] **文節で折り返す** `components/lp/JaWrap.tsx`（文字種とカタカナ語の小辞書で `<wbr>` を入れ、見出しは `word-break: keep-all`・`53cc7d7`）。320〜1280px・16ページで語の途中の折り返し0件
- [x] ハンバーガーメニューの開閉アニメーション（`1de9745`）、ヒーロー・末尾CTAのボタン幅、資料請求バナーの位置・角丸 16px（`104fed2`）
- [x] Vercel が push を取りこぼし、空コミットで再トリガーした（`a255635`）


### 🆕 セキュリティ点検 A-pre・A-0 と 🔴1〜4 の対策（2026-10-22・**本番DB適用済み・Auth 設定変更済み・push済み・green**）

指示書: Drive `c001_自社案件/ID_bzサービス開発/261022_branding-bz_セキュリティ点検と強化_指示書_v1.md`。検証報告（A-0・表と再現条件）: 同フォルダ `261022_branding-bz_セキュリティ検証A-0_報告_v1.md`。

**直したもの**
- [x] **A-pre** `members/create` に認証が無く、誰でも任意の会社にログインできるメンバーを作れた → 管理者認証を追加（`2b47131`）。本番ビルドで未ログイン 401 を確認
- [x] **🔴1 招待トークンの漏れ**: `invite_links_public_select`（public・`is_active=true`）で anon がトークンを一覧でき、`/api/members/register` でどの会社にも正規メンバーとして入れた → 登録画面の確認を `GET /api/members/register?token=`（service_role・会社名だけ返す）に移し（`fa1bc22`）、ポリシーを削除。管理者は `invite_links_admin_all` で従来どおり
- [x] **🔴2 Storage brand-assets**: INSERT/UPDATE/DELETE が role=public・bucket 条件だけで、未ログインでも全社のロゴ・画像（85件）を改ざん・削除できた → `{company_id}/` フォルダの管理者＋superadmin だけに
- [x] **🔴3 サインアップ開放**: `disable_signup=false`・`mailer_autoconfirm=true` で、anon キーの `auth.signUp` だけで即ログイン状態のユーザーを作れた → `disable_signup=true`。アプリのユーザー作成はすべて `admin.createUser` なので影響なし（クライアントの `auth.signUp` は0件）。Google ログインは既存メンバー専用（oauth-gate）
- [x] **🔴4 ログイン済みなら全社の行を読める・書ける・消せた**: `card_views`・`brand_micro_feedbacks` は SELECT を自社管理者＋superadmin に、`card_events`・`brand_page_views` は authenticated の SELECT/UPDATE/DELETE を削除（集計は service_role・anon_insert は /api/analytics が使うので残す）、`survey_participants` は SELECT を本人＋自社サーベイの管理者＋superadmin に（UPDATE/DELETE・anon_insert は削除）。Storage の avatars/logos の UPDATE は本人＋superadmin、timeline-images は INSERT が自社フォルダのメンバー・管理者、DELETE が投稿者＋自社管理者＋superadmin

**空実行の結果（本番・ROLLBACK 済み）**: 管理者A は card_views 249→140・micro_fb 58→40・survey_participants 11→6（いずれも自社の正解と一致）、管理者B は 249→20・58→10、メンバーは自分の参加行2・自分の写真2だけ、無関係なログインユーザーと未ログインは全表0・他社フォルダへの追加は拒否、superadmin は変化なし。brand-assets を未ログインで上書きできた件数は 85→0。

**本番で確認したこと**: anon の `GET /rest/v1/invite_links` が空、anon の signUp が `signup_disabled`（422）、公開サイト 200、新 API が応答。確認用に誤って作ったテストユーザー1件（`dryrun-signup-check@example.invalid`・設定の反映待ちの間に作成された）は削除済み。auth.users 27件・会社に属さないユーザー 0件。

**教訓**
- Auth 設定の PATCH は即時には効かない（1分程度のずれ）。確認は `GET /auth/v1/settings` の `disable_signup` で行い、実際の signUp を試さない（反映前だと本番にユーザーができる）
- storage.objects は直接 DELETE するとトリガで止まる（`storage.allow_delete_query` を true にすると試験できる）。空実行の各テストは個別のサブトランザクションで例外を投げて戻すと、前のテストの書き込みが後に残らない
- 本番の migration 履歴は apply_migration の時刻で付番されるので、ファイル名と一致しない


### 🆕 RLS：サーベイ回答と Good Action の読み取りを塞ぐ（2026-10-06 その8・**本番DB適用済み・commit 済み・push済み**）（2026-10-27 確認：origin/main に反映済み）

**修正前（本番で実測）**
- Good Action（`timeline_posts` / `timeline_comments` / `timeline_likes`）: SELECT が PUBLIC・`USING (true)`。**未ログインで全社の投稿59・コメント7・いいね81件が読めた**
- サーベイ回答（`brand_survey_responses`）: ログインしていれば全社の回答 11,949件を読めた。更新・削除も誰でも可、追加は未ログインでも可
- 追加で見つかった穴: Good Action の insert / update は「user_id が自分」と「プラン」しか見ておらず、**所属していない会社の company_id でも投稿・いいね・コメントを書き込めた**（読み戻さない送り方で成功。相手の会社のメンバーには知らない人の投稿が表示される）

**修正**（2本・どちらも本番 wfabdmfgngjtihhlrrpk に適用済み）
- `20261006170000_rls_lock_read_survey_responses_and_timeline.sql`
  - `brand_survey_responses`: authenticated / anon 向けポリシーを全部外した（RLS は有効のまま＝service_role のみ）。読み書きはすべて API Route の service_role 経由（inner-score / knowledge-gap / trend / respond / import / snapshots / cron / superadmin の company-view）で、ブラウザから直接触る画面は無いことを確認済み
  - `timeline_*` の SELECT: 自社の**有効な**メンバー（`members.is_active`）と自社の管理者だけ。参加申請中（無効）のメンバーは読めない
- `20261006171000_rls_timeline_write_own_company.sql`
  - `timeline_posts` の insert / update、`timeline_likes` / `timeline_comments` の insert の with check に「自社の有効なメンバーか自社の管理者」を追加。いいね・コメントは付ける先の投稿が同じ会社であることも確認
  - プランの条件（company_plan_allows）と「user_id が自分」はそのまま。delete（自分の行を消す）は変えていない

**検証**（本番・デモ企業 テックブリッジ／ナチュラルキッチンのテストユーザー4名＋未ログイン）
- 55件すべて期待どおり: 自社の投稿・コメント・いいねは件数どおり読める（テックブリッジ 47/4/72、ナチュラルキッチン 5/0/4）、他社は0件。サーベイ回答はどのユーザーでも0件・INSERT は 42501・DELETE は0件。自社への投稿・いいね・コメント・自分の投稿の削除は可。参加申請中メンバーは自社分も0件。未ログインはすべて0件
- 読み戻し無しで他社の会社IDに投稿・いいね・コメント → 修正前は3件とも DB に入った（すぐ削除）、修正後は 42501・DB 0行。他社の投稿に自社の company_id を付けたいいねも拒否
- service_role（API の経路）はサーベイ回答 11,949件を読める
- 画面: テックブリッジのテスト管理者で 管理画面の Good Action 分析（投稿47・いいね72・コメント4）、ブランドスコア（サーベイ回答から計算したインナースコア 73.9 まで表示）。テストメンバーでポータルのタイムライン（自社の投稿表示・画面からの投稿／いいね／コメントが DB に入る）、ポータルのダッシュボード

**別の既存の挙動（今回の変更とは無関係・未対応）**
- ポータルのタイムラインで、一般メンバーから見ると**他の人の投稿者名が「不明」**になる。`members` の SELECT が「自社の管理者」か「本人の行」だけなので、一般メンバーは同僚の名前を読めない（管理画面では名前が出る）。直すなら `members` の SELECT を自社メンバーに広げる（メールアドレスなども同僚に見えるようになるので、名前だけを返すビューにするかは要判断）

**後片付け**: テストユーザー4名とテスト投稿・いいね・コメントを削除。件数は元どおり（全体の投稿59・コメント7・いいね81、サーベイ回答11,949、テックブリッジのメンバー6・管理者1、ナチュラルキッチン1・1）

---

### 🆕 サービス資料を営業資料 v13 に差し替え（2026-10-06 その7・**本番反映済み・green**）

**配布の仕組み**
- `/document` のフォーム送信 → `POST /api/document-request` が資料請求を記録し、ダウンロードURL `/documents/branding-bz-service-guide.pdf` を返す（画面にボタン表示）。同じ URL（`https://branding.bz/documents/branding-bz-service-guide.pdf`）を案内メールにも記載
- 実体は `public/documents/branding-bz-service-guide.pdf`（Supabase Storage は使っていない）。`/documents/` は robots で検索除外
- 「サービス資料をダウンロード／見る」のリンクはすべて `/document` へ: `/plan` 下部、4ツールの LP（各2か所）、`/inner-branding`、常駐バナー `components/lp/DocumentFloatingCta.tsx`

**差し替え**
- `public/documents/branding-bz-service-guide.pdf` を Drive `ID_bzサービス開発/261006_branding-bz_営業資料_v13.pdf` と同一内容に置き換え（sha256 一致）。**URL・ファイル名は変えていない**ので配布済みのリンクも v13 を返す
- キャッシュ: 本番の応答は `cache-control: public, max-age=0, must-revalidate`。Vercel の CDN キャッシュはデプロイごとに切り替わるため、デプロイ後は古い PDF が残らない。クエリ文字列でのバージョン付けは不要と判断
- 中身の確認: v13 は16ページ。料金ページの Free に「ブランド情報への反映」「Good Action 投稿」「お知らせ＋Web Push」、ラベル「5名で始める」「社内外で運用する」。旧版にあった「ブランド情報への反映は Standard 以上」「体験する」は無い
- 資料ページ・メールの「全16ページ」の記載は v13 と一致

**表紙サムネイル**
- 常駐バナーが `public/marketing/images/document-cover.jpg`（営業資料の表紙・240×170）を使用。v12 と v13 の表紙は同じデザインなので差し替え不要（コメントを v12・v13 共通に更新）
- ⚠️ v13 の表紙の日付は「2026.09」のまま（資料側の話。直すなら Cowork 側で pptx を修正→PDF 再出力→再差し替え）
- OGP 画像は資料の表紙を使っていない

**本番確認**（`e97d2f6` push・Vercel success 後）: `https://branding.bz/documents/branding-bz-service-guide.pdf` を取得し、sha256 が Drive の v13 と一致・16ページ・新料金の文言あり・旧文言（「反映は Standard 以上」「体験する」）なし。`/document` は 200、`/plan` の資料リンクも `/document` のまま。フォームの送信は資料請求レコードと案内メールが実際に作られるため試していない（返す URL は固定なので PDF の確認で足りる）

---

### 🆕 RLS：他社データを書き換えられた4表を塞ぐ＋Free 範囲拡大の画面確認（2026-10-06 その6・**本番DB適用済み・push済み**）

**A. RLS の修正**（migration `supabase/migrations/20261006150000_rls_lock_write_four_tables.sql`・本番 wfabdmfgngjtihhlrrpk に適用済み）

| 表 | 修正前 | 修正後 | 使っている画面（ブラウザ／ユーザーのトークン経由） |
|---|---|---|---|
| `companies` | INSERT・DELETE をログイン済みなら誰でも可（`auth_write_*`）。UPDATE ポリシーは PUBLIC 向け | INSERT ポリシー削除（作成はサインアップ／superadmin の API＝service_role のみ）。DELETE は superadmin のみ。UPDATE は式を変えず対象を authenticated に | /admin/kpi・/admin/brand/strategy（自社管理者）、/superadmin/companies/[id]（superadmin） |
| `profiles`（名刺） | INSERT・UPDATE・DELETE を誰でも可 | INSERT・DELETE は自社管理者（＋superadmin）。UPDATE は自社管理者か本人（`members.profile_id` で紐づき同じ会社）。他社への付け替えは with check で拒否 | /admin/components/MemberForm、/admin/members（名刺 ON/OFF・区分の PATCH）、/portal/profile（本人） |
| `news` | INSERT・UPDATE・DELETE を誰でも可 | superadmin のみ | /superadmin/news |
| `value_propositions`（提供価値） | 全社分の SELECT・INSERT・UPDATE・DELETE を誰でも可（`auth_all`） | SELECT は自社のメンバー・管理者（＋superadmin）。書き込みは自社管理者（＋superadmin） | /portal/values・/portal/strategy（メンバー）、/admin/brand/strategy（管理者・REST 直叩き）、/superadmin/companies/*（superadmin） |

- 会社の判定は既存ポリシーと同じく admin_users / members で auth.uid() の company_id と照合。superadmin は `is_current_user_superadmin()`（anon は実行不可のため、呼ぶポリシーはすべて TO authenticated）
- **変えていないもの**: 3表の公開 SELECT（`public_select`）。名刺ページ `/card/[slug]` と公開サイトが未ログインで読んでいるため。読み取りの絞り込みは棚卸しの次の段（下の「RLS の USING (true) 棚卸し」のチェックリスト）で行う
- service_role 経由（サインアップ・メンバー作成 API 等）は RLS を通らないので影響なし

**検証**（本番・デモ企業のみ使用）
- テストユーザー: CTD管理者・ナチュラルキッチン管理者・CTD一般メンバーの3名＋未ログイン。**56件すべて期待どおり**
  - 自社: 提供価値の読み書き・削除、名刺の作成・更新・削除、会社情報の更新 → 可
  - 他社: 提供価値の読み取り 0件、INSERT は 42501、UPDATE/DELETE（`.delete().select('id')`）は 0件。名刺・会社・ニュースも同様に拒否
  - 一般メンバー: 自社の提供価値は読めるが書けない。本人の名刺は更新可、同じ会社の他人の名刺・会社情報は不可、本人の名刺を他社へ付け替えは 42501
  - 未ログイン: 公開名刺・会社の読み取りは従来どおり可、提供価値は 0件、ニュースの更新は 0件
- superadmin: 実在の superadmin の権限をトランザクション内でまね、他社の提供価値の閲覧・更新、ニュースの作成・更新・削除、他社の会社情報の更新ができることを確認。**例外で終わらせて全て取り消し**（テスト用ニュースが残っていること・追加分が無いことを確認）
- 画面: CTD テスト管理者で /admin/brand/strategy（提供価値の表示・名前を変えて保存→DB 反映）、/admin/members（名刺 ON/OFF・区分変更→DB 反映、編集画面からの更新）、/admin/kpi（バナー切替→DB 反映、元の null に戻した）。CTD テストメンバーで /portal/strategy（提供価値の表示）、/portal/profile（自己紹介の保存→DB 反映）。未ログインで公開名刺ページ 200

**見つかった別の不具合（RLS とは無関係）→ 修正済み**
- `/admin/brand/strategy` の保存時、競合分析が空だと `companies` への PATCH に `competitors_analysis: null` を送り、NOT NULL 制約で **400**。同じ PATCH で送っている `portal_subtitles`・`target_segments`・`strengths` も保存されていなかった。PATCH の結果を見ていなかったので画面には「保存しました」と出ていた
- 修正: 空なら `[]` を送る。PATCH が失敗したら例外にして「保存に失敗しました」を出す（`app/admin/brand/strategy/page.tsx`）
- 確認: CTD（競合分析が空）に一時管理者を作り、主なターゲットを1件追加して保存 → `target_segments` に入ることを確認。値は元の `[]` に戻し、一時管理者は削除済み

**B. Free 範囲拡大の画面確認**（TAKUMI・is_demo）
- PDF ボタンの横に「🔒 Standard から」バッジ → ✅
- PDF ボタンを押すと「この機能は Standard からです」＋「料金プランを見る」→ ✅（押すと /plan へ遷移）。Free でも「反映する項目を選ぶ」が出ていることも確認
- 6人目の追加 → ✅ 止まる。ただし**表示が「作成に失敗: member_limit_exceeded」と内部コードのまま**だったので修正。API が返す日本語の `message` を優先して出すようにした（`app/admin/members/page.tsx` の作成と参加申請の承認、`app/admin/members-portal/page.tsx`、`app/admin/members/MemberCsvImportDialog.tsx`）。修正後は「Free プランのメンバー上限は 5名です（現在 5名）。人数を増やすには上位プランへの変更をリクエストしてください。」と表示
- スクリーンショット: Drive `共有ドライブ/Claude/c001_自社案件/ID_bzサービス開発/261006_Free範囲拡大_画面確認/`（4枚）

**後片付け**: テストユーザー7名（RLS 用3名・TAKUMI 用4名）と、テスト用の名刺・提供価値・ニュース・セッションをすべて削除。削除後の件数はいずれも 0。TAKUMI / CTD / ナチュラルキッチンのメンバー・管理者は各1名、提供価値（CTD 0件・ナチュラルキッチン 3件）、ニュース 12件、CTD の goal_period は null と、元の値に戻っていることを確認

**push**: エラー表示の修正・ブランド戦略の保存修正とも push 済み（2026-10-06）。棚卸しの残り（SELECT の絞り込み・名刺ページ用5表・PUBLIC 向け superadmin 判定の残り6ポリシー）は別途

---

### 🆕 料金ページの「1人あたり目安」を削除（2026-10-06 その5・**本番反映済み・green**）

- 対象: `app/(site)/plan/page.tsx`。4プラン（Free / Standard / Premium / Enterprise）のカードにあった「1人あたり目安」の欄と、`PLANS[].perPerson` フィールドを削除。あわせて、その欄のためだけにあった「／」位置で折り返す処理も外した
- 結果: カードの数値欄は「想定規模・メンバー上限・サポート」の3項目（2列グリッドで右下が1マス空く。レイアウト崩れなし）
- commit: `bdef88f` fix(plan): 料金カードから「1人あたり目安」を削除（push 済み・Vercel success）
- 確認: 本番 `https://branding.bz/plan` で「1人あたり」の出現 0 件。他のページ・コンポーネントに `perPerson` / 「1人あたり」の参照は無し
- 経緯: 「削除して」の指示をテストデータの削除と取り違え、修正が1往復遅れた。北川さんが見ていた `localhost:3004` は修正前のビルドが動いたままだったため、削除後も古い表示が出ていた（再起動済み）

---

### 🆕 Free範囲拡大 本番反映（2026-10-06 その4・**本番 live・Vercel green**）

3 commit を `main` に push し、Vercel デプロイが成功（state=success）。本番の画面でも新 Free/Standard の文言が確認済み。

**反映した commit**:
- `f616047` feat(ogp): デザイン済み PNG 13枚で全ページの OGP 画像を差替え
- `4ff0817` feat(billing): Freeプランの範囲を広げる案B＋アップセル表示
- `f68c961` feat(free-plan): 月3回カウントを会社単位に＋ブランド掲示閲覧を Free でも記録

**本番で実測確認**:
- `https://branding.bz/plan` に「5名で始める」「社内外で運用する」「ブランド情報への反映」「Good Action 投稿」「お知らせ配信＋Web Push」「PDF出力・CIマニュアル出力は Standard 以上。メンバーは5名まで。」が live
- `https://branding.bz/tools/{stp,persona,colors,personality}` に「ブランド情報への反映は Standard 以上」文言ゼロ

**本番DB の状態**:
- migration `20261006120000_rls_free_timeline_announcements` 適用済み
- 6ポリシー（timeline_posts/likes/comments×insert/update + announcements×insert/update）に free/card が入っている
- goal_kpis / goal_periods は premium のまま
- `canRecordAnalytics` は `cardAnalytics` のまま、`page_type='guidelines'` だけ `/api/analytics/brand-page-view` が明示的にバイパス

**後片付け**:
- TAKUMI（is_demo=true）で動作確認に使ったテストユーザー4名、テスト投稿、テストお知らせ、テスト brand_page_views はすべて削除。TAKUMI の active members / admins は元の数（1 / 1）に復元
- feature ブランチ `feature/free-plan-expansion`（origin/local 両方）削除。PR #13 は push で auto-merged（state=MERGED）

**残論点（未検証・画面表示のみ）**:
- PDF 出力ボタン横の「Standard から」バッジ表示（API層で 403 plan_required を返すところまでは実測）
- 403 時のアップセルトースト表示（`handlePlanRequired` の toast.message 呼び出し、frontend only）
- 6人目招待の UI ブロック表示（`fitsWithinMemberLimit` は単体テスト pass）

これらは本番ログインしてのみ目視できる項目。コード単純で退行の可能性は低い。

---

### 🆕 Free範囲拡大の追加修正（2026-10-06 その3・**本番DB migration 適用済み**）

Free拡大（その2）の仕様書フォローアップ3点を実装。

**① 本番DB に migration 適用**:
- `20261006120000_rls_free_timeline_announcements` を Supabase branding-bz（wfabdmfgngjtihhlrrpk）に適用。
- 検証（pg_policies）:
  - timeline_posts_insert/update, timeline_likes_insert, timeline_comments_insert, announcements_insert/update → **全て free/card/standard/premium/enterprise 入り ✅**
  - goal_kpis_insert/update, goal_periods_insert/update → **premium/enterprise のまま変化なし ✅**
- `company_plan_allows` 関数の挙動を Free サンプル企業（愛知東邦大学）で確認: 'free' を含む配列は true、premium 以上のみの配列は false。

**② AI構築ツール「月3回」を会社単位に変更**:
- `lib/tools/free-limits.ts` に `countCompletedThisMonth` と `pickCountScope` を新規追加。会社単位（`company_id`）でカウント、会社なしは user_id にフォールバック。
- 4ツール sessions/route（stp, colors, persona, personality）と `/api/tools/usage` の count 呼び出しを置き換え。
- **失敗生成の扱い**: アプリは成功時にしか `status='completed'` にしない（失敗は 'in_progress' のまま or 削除）。countクエリは `.eq('status', 'completed')` でのみ数えるため、**失敗した生成は自動的にカウント対象外**。
- 単体テスト `lib/tools/free-limits.test.ts` 新規追加（会社単位フォールバック、空値、Supabase の count=null 挙動、filter 列の決定ロジックをカバー）、全ケース pass。

**③ ブランド掲示の閲覧記録を Free でも残す**:
- `app/api/analytics/brand-page-view/route.ts`: `page_type === 'guidelines'` のときは `canRecordAnalytics` ゲートをバイパス。他のページタイプ（名刺等）は従来どおり `cardAnalytics` ゲート。
- Free のダッシュボードに分析表示は出さない（記録だけ残す）。

**検証**: `npx tsc --noEmit` / `npx next build --webpack` / `npx tsx lib/billing/entitlements.test.ts` / `npx tsx lib/tools/free-limits.test.ts` 全て pass。

**UI 体験確認の対象企業**（user 側で実施）:
- Free: atelier Kiitos 他 7社
- Standard: 合同会社ナチュラルキッチン、他1社
- Premium: CTD株式会社、他2社
- Enterprise: 株式会社テックブリッジ、他1社

**完了条件のチェック**:
- ✅ 本番DB に migration 適用済み・pg_policies 検証完了
- ✅ 月3回を会社単位に変更＋テスト pass
- ✅ ブランド掲示（guidelines）が Free でも記録される
- ⏳ **UI 体験確認（反映・Good Action・お知らせ・PDFバッジ・会社単位3回・6人目招待・Standard/Premium回帰）は未実施。credential が無いため user 側で**

**次アクション**: Free/Standard/Premium のテスト企業で画面確認 → push。

---

### 🆕 Freeプランの範囲を広げる案B＋アップセル表示（2026-10-06 その2・**本番DB migration 済み・push済み**）（2026-10-27 確認：origin/main に反映済み）

**方針（決定済み）**: `Drive/ID_bzサービス開発/261006_料金プラン改訂案_v1.md` に沿い、Free は「メンバー5名まで・AI構築ツール各月3回」のまま、以下の3機能を Free でも使えるようにする。
- ブランド情報への反映（portalSync）
- Good Action 投稿＋いいね・コメント（timeline）
- お知らせ配信＋Web Push（announcements）

変えないもの: PDF出力・CIマニュアル出力は Standard 以上。スマート名刺は Standard 以上。Premium 以上の機能・料金・メンバー上限は変えない。

**変更点**:
- `lib/billing/entitlements.ts`: `portalSync` / `timeline` / `announcements` の free/card を `true` に。card は販売終了だが free と同じ扱いにそろえる。`entitlements.test.ts` も新しいセルを追加し全ケース pass。
- `supabase/migrations/20261006120000_rls_free_timeline_announcements.sql`: 旧 migration（20260814140000）の6ポリシー（`timeline_posts_insert` / `timeline_posts_update` / `timeline_likes_insert` / `timeline_comments_insert` / `announcements_insert` / `announcements_update`）の `company_plan_allows(company_id, …)` に 'free' と 'card' を追加。`goal_kpis` / `goal_periods` は premium 以上のまま（触らない）。
- `lib/billing/plan-required-toast.ts`（新規）: 403 `{error:'plan_required', requiredPlan, feature}` を受け取ったら `toast.message` で「この機能は {requiredPlan} からです」＋「料金プランを見る」ボタン（/plan へ）を出す共通ハンドラ。
- `lib/billing/use-current-plan.ts`（新規）＋ `app/api/me/plan/route.ts`（新規）: ログインユーザーの実効プラン取得。
- `components/billing/UpgradeBadge.tsx`（新規）: 「{required} から」の小バッジ。
- 4ツール Step5（`app/tools/{stp,colors,persona,personality}/app/[sessionId]/components/Step5*.tsx`）: PDF ボタン横に `currentPlan === 'free'` のとき `<UpgradeBadge feature="pdfExport" />` を表示。PDF の 403 とConnectModal の 403 で `handlePlanRequired` を通す。
- 料金ページ `app/(site)/plan/page.tsx`: Free の `subtitle` 「体験する」→「5名で始める」、`description` 「5名のチームで、ブランドを整えて社内で共有する。」、`features` に「ブランド情報への反映」「Good Action 投稿」「お知らせ配信＋Web Push」を追加、`reference` 「PDF出力・CIマニュアル出力は Standard 以上。メンバーは5名まで。」。Standard の `subtitle` 「構築＋発信する」→「社内外で運用する」、`description`「50名で、ブランドの共有と発信を続けて運用する。CIマニュアルとスマート名刺で、社外にもそろえて届ける。」、`features` から Free に移した3項目を外し「PDF出力・CIマニュアル出力」「スマート名刺 全機能」「メンバー 50名まで」構成に。下部ステップ図の subtitle も同期。
- 文言サイト全体: `/faq`（Free で使える範囲の説明・プラン比較パラグラフ）、`app/tools/{stp,colors,persona,personality}/page.tsx`（「PDF出力とブランド情報への反映は Standard 以上」→「PDF出力は Standard 以上」。独立した「反映…（Standard 以上）」の括弧を除去。構造化データ `SoftwareApplication.description` も同じ修正。FAQ 回答は「反映は Free でも可能、PDF は Standard 以上」の形に書き替え）。

**調査結果（コード変更なし）**:
- **AI構築ツール各月3回の数え方**: **人単位**。`app/api/tools/*/sessions/route.ts` の count クエリは `.eq('user_id', authId).eq('app_type', ...).eq('status','completed')` で数える。Free 企業で5名いれば1ツールあたり最大 5×3=15 回/月の生成が走り得る。
- **ブランド掲示の閲覧記録**: `brand_page_views` テーブルに `page_type='guidelines'` で記録する仕組みがある（`app/api/analytics/brand-page-view/route.ts`、カラム: `company_id` / `source_profile_id` / `visitor_id` / `sections_viewed` / `scroll_depth` / `duration_seconds` / IP / UA）。ただし `canRecordAnalytics` が `cardAnalytics` 判定で **Free では記録されない**。「担当者以外2名が閲覧」のパイロット要件を数えるなら、Free でも guidelines ページだけは記録するよう別途ゲートを緩める改修が要る。

**完了条件のチェック**:
- ✅ tsc 通過 / `next build --webpack` 成功 / `entitlements.test.ts` 全ケース pass
- ⏳ **Free テスト企業での反映・Good Action・お知らせの実UI確認は未実施**。本番DB に migration `20261006120000_rls_free_timeline_announcements.sql` を適用後、北川さん側で確認（アプリ側コードは Free 想定で既にゲートが外れている）
- ⏳ Standard/Premium の既存機能回帰確認も UI 側で未実施（コード経路は変えていないので退行はないはず）
- ✅ 料金ページ・サイト内文言の統一完了

**次アクション**: 本番DB に migration 適用 → Free テスト企業でブラウザ確認 → push。

---

### 🆕 OGP画像（デザイン済みPNG 13枚で全ページ差替え・2026-10-06・**push済み**）（2026-10-27 確認：origin/main に反映済み）

**方針**: OGP はコード生成せず、Drive の `ID_bzサービス開発/261006_OGP本番/` に用意された 13枚の PNG（1200×630）をそのまま `public/og/` に配置し、各ページの `metadata.openGraph.images` と `twitter.images` で指定する。

**配置**:
- `public/og/og_default.png` … 共通・/wiki/* の継承用
- `public/og/og_tools_{stp,persona,colors,personality}.png` … /tools/*
- `public/og/og_page_{plan,features,faq,news,contact,terms,privacy-policy,tokusho}.png` … 固定ページ

**metadata 変更ファイル (12)**:
- `app/layout.tsx`（ルート共通に og_default）
- `app/(site)/layout.tsx`（/ のメタで og_default を明示）
- `app/tools/{stp,persona,colors,personality}/layout.tsx`（各ツール個別）
- `app/(site)/{plan,features,faq,news,contact/layout}.tsx`（固定ページ・contact は layout.tsx）
- `app/(marketing)/{terms,privacy-policy,tokusho}/page.tsx`
- `app/(site)/wiki/page.tsx` ＋ `[slug]/page.tsx` ＋ `category/[slug]/page.tsx`（/wiki/* は og_default を明示）

いずれも `openGraph` を上書きしているため images が消えないよう、各ブロック内に `images:` を書き足した（spec 準拠）。各ページで `openGraph.url` も実在URLに合わせた。

**検証（本番ビルド → `next start -p 3004` → curl）**:
- 全16 URL（13ユニーク + wiki 3種）で `og:image` と `twitter:image` が絶対URL `https://branding.bz/og/...` として出力
- 配信される PNG は Drive 原本と byte-identical（sha256 一致）
- 生成コード（`opengraph-image.tsx` / `twitter-image.tsx` / `lib/og/`）は残存ゼロ
- `npx tsc --noEmit` 通過、`npx next build --webpack` 成功

**残論点**: /wiki/[slug] は当面 og_default 共通。将来、用語ごとの OG を作るなら方針を別途相談。

---

### 🆕 初回オンボーディング（管理者向けセットアップリスト）（2026-08-14・**本番反映済み**）

> **2026-08-15 に Free 版を再設計（v2・未 push）。** 以下の v1 の記述は standard 以上に当てはまる。
> free は専用の6ステップ（基本情報 → ブランド方針 → パーソナリティ → ビジュアル → バーバル → 招待）で、
> ロック行を持たず、Standard への案内はカード最下部の1行のみ。
> 見せ方も刷新（プログレスシェル＋次にやる1つの大きなカード＋残りのコンパクト行）。
> ステップ列・文言・プランバッジの有無は `getOnboardingConfig(plan)` が返し、UI にプラン分岐は書かない。

> コミット: `469eb96` `226ffdc` `56a69a2` ／ migration: `20260814170000_add_onboarding_dismissed_at.sql`（本番適用済み）
> 検討の経緯: 管理者の初回ログイン着地について案A（未セットアップなら /admin へリダイレクト）・案B（着地は変えずダッシュボードを案内に差し替え）・案C（常に /admin）を比較し、**案B を採用**

**方針**: 着地先は変えない（全員 `/portal` のまま）。未セットアップのあいだだけ、ポータルのダッシュボードの中身を4ステップのやることリストに差し替える。
空のカードが並ぶ画面は「導線が分かりにくい」ではなく「中身の無いサービス」に見えるため、空状態そのものを案内に置き換えた。

| 項目 | 内容 |
|---|---|
| 対象 | 管理者のみ（`admin_users` に自社行がある人）。メンバーには出さない |
| ステップ | ①らしさ登録 ②最初のGood Job ③お知らせ1本 ④メンバー招待（順序固定・**招待を最後**に置き、空のポータルを社員に見せない順路） |
| 完了判定 | `GET /api/onboarding` でデータの existence のみ。程度判定は入れない |
| ④の判定 | `invite_links` の発行 **OR** 管理者以外のメンバーが1名以上。招待リンクを使わず直接追加した会社（テックブリッジ）を未完了にしないため |
| プラン外 | 🔒で見せるが**進捗の分母から外す**。free は timeline/announcements が永久に未完了で 4/4 に到達できずカードが消えなくなるため、free は①④の2つで完了扱い |
| 逃げ道 | 「あとで」→ `admin_users.onboarding_dismissed_at`。ポータルの案内だけ消え、**管理画面の鏡写しカードは 4/4 完了まで残る** |
| 完了通知 | 未完了→完了に変わった瞬間だけ一度。**セッション内メモリのみ**（`Map<companyId, boolean>`・DB/localStorage 不使用） |
| 判定の置き場 | `lib/onboarding/steps.ts` 1箇所。ポータルのカードと管理画面の鏡写しカードが同じ関数を通す |

**併せて実装**: タイムラインの `?compose=1`（投稿UIがダイアログで URL から開けなかった）／単体テスト `lib/onboarding/steps.test.ts`。

**検証**: CTD株式会社（premium・空＝0/4）／TAKUMI（free・空＝0/2＋②③ロック）／テックブリッジ（充実＝カード非表示）／一般メンバー（非表示）のブラウザ確認すべて問題なし。

---

### 🆕 ブランディング用語wiki `/wiki`（2026-07-27 公開 / 2026-08-18 詳細定義を拡充・**本番公開済み・230語全公開**）

> コミット: `9a5938d` ／ migration: `20260726163924_create_wiki_terms.sql`（本番適用済み）
> 仕様書: `scripts/wiki-seed/PHASE2-IMPLEMENTATION.md` ／ シードデータ: `scripts/wiki-seed/terms.json`

**データ**: 230語 / 参考ソース240 / ポッドキャスト引用151 / 関連辺653。**全件 `status='published'`**（2026-07-27 全公開）。

**詳細定義（`long_def`）**: 2026-08-18 に平均108字→**670字**（627〜856字）へ拡充。全230語が「### 基本的な意味」で始まる Markdown で、見出しは4〜5本（基本的な意味／なぜ重要か／実務での使い方／中小企業での実践／よくある誤解／構成要素／具体例）。更新は `npx tsx scripts/update-wiki-longdef.ts`（`--dry-run` で件数と文字数を事前確認できる）。**`seed-wiki.ts` は使わないこと** — 子テーブルを作り直すため、本番で削除済みの引用8件が復活する。

**公開の仕組み**: 公開判定は `wiki_terms.status='published'` の1本だけ。RLS がそれを強制し、アプリ側は anon キーで読む（`lib/wiki/queries.ts`）ので、コード側で条件を書き忘れても未公開の用語は漏れない。sitemap も published だけを列挙する。

**個別の公開/非公開の切り替え**（監修で修正が必要になった用語を一時的に下げる等）:
```sql
update wiki_terms set status='review',     updated_at=now() where slug = '<slug>';  -- 非公開に戻す
update wiki_terms set status='published',  updated_at=now() where slug = '<slug>';  -- 再公開
```
反映は ISR（3600s）で最大1時間。即時反映が要るときは Vercel の再デプロイ（または該当パスの revalidate）を打つ。

**ルート**
| URL | 内容 | レンダリング |
|---|---|---|
| `/wiki` | カテゴリカード7枚（件数付き・クリックで絞込）＋検索＋カテゴリ/出典セレクト＋用語グリッド | Static + ISR 3600s |
| `/wiki/[slug]` | 用語名+英訳+カテゴリ → 一文でいうと → 詳しく → 関連用語 → ID INC.の視点（北川引用+Spotify） → 参考ソース | SSG（generateStaticParams）+ ISR |
| `/wiki/category/[slug]` | カテゴリ別一覧＋他カテゴリ回遊。7件を事前生成 | SSG + ISR |

**SEO**: `DefinedTermSet`（index）／`DefinedTerm`＋`BreadcrumbList`（詳細）／`Quotation`（引用ブロック・表示と同一データから生成）。canonical・og は全ルートで自ページURL。

**計測**: `app/layout.tsx` の `<GoogleAnalytics gaId="G-CQBED1RNV2" />` が root layout にあり全ルートを包むため `/wiki/*` は自動計測。**wiki 固有の追加設定は不要**。

**未決・残**: ⓪**`terms.json` が Cowork 側で再生成されるたびに、削除済みの引用8件（氏名を含む名乗り・雑談5／年末挨拶1／番組定型1／回タイトル読み上げ1）が復活する。** 2026-08-18 に再除去したが、生成側に除外ルール（名乗り・エンディング定型・回タイトル読み上げのみ・話者名ラベル付き雑談）を入れないと再発する①**AI補完176語が未監修のまま公開中**（北川判断・文量が5倍になったぶん誤りがあった場合の影響も大きい）→ Cowork の `AI補完監修チェックリスト.xlsx` を並行で進め、修正が必要な用語だけ terms.json 更新＋個別 UPDATE ②Search Console への sitemap.xml 送信（北川さんのアカウント操作・未実施） ③`reading`（よみがな）はカラムのみ・未投入 → 50音インデックスは後段フェーズ ④ポッドキャスト第34-38話公開時の Spotify URL 追加（13引用が「配信準備中」表示） ⑤`/wiki/podcast/[ep]`（エピソード→用語）は未実装 ⑥`view_count` はカラムのみでトラッキング未実装。

**別タスク（wiki 起因ではない既存課題）**: `notFound()` を通る全ページが **HTTP 200 を返す soft-404**。本番の `/news/zzz` でも同様（`curl -o /dev/null -w '%{http_code}' https://branding.bz/news/zzz` → 200。未マッチのパス `/totally-unknown-path` は正しく404）。wiki は230語すべて published のため該当URLはほぼ無く、緊急度は低い。

### 🆕 新規登録ゲート（Googleログイン孤児ガード＋新規owner承認制＋競合ドメイン警告）（2026-06-21／06-30・本番デプロイ済み）

> コミット: `29ef82f`（oauth-gate）/ `8449c72`（承認制＋競合ドメイン）/ `3e12092`（承認バッジ）
> 設計書: `Documents/Claude/ID_bzサービス開発/260630_新規owner登録_競合ドメイン承認制_設計_v1.md`
> 検証手順: `Documents/Claude/ID_bzサービス開発/260630_branding-bz_デプロイ後検証手順_v1.md`

**新規アカウントの3経路（承認の有無）**
1. **既存企業へ参加**（ドメイン一致→企業選択）= **承認制**（その企業の管理者が `/admin/members` で承認）。`/api/signup/join-company` が members を `status='pending'`/`is_active=false` で作成
2. **新規企業を登録**（ドメイン不一致 or 「別企業として新規登録」）= **superadmin 全件承認制**（2026-06-30〜）。`/api/signup` が company を `approval_status='pending'` で作成
3. **Googleログイン** = **既存メンバー専用**（oauth-gate が孤児を削除）

**① Googleログイン孤児ガード**（`/api/portal/oauth-gate`）: `/portal/auth/callback` がログイン確定後に呼ぶ。members（status問わず）と admin_users がどちらも無い「孤児」なら service_role で `auth.users` ごと削除→signOut→`/portal/auth?error=not_registered`。**pending member / admin は削除しない**（＝承認待ちを消さない）。方針A＝Googleは既存者専用・新規はメール登録

**② 新規owner登録の superadmin 承認制**: `companies.approval_status`（'pending'\|'active'\|'rejected'）／`members` は `status='pending'`/`is_active=false`。**承認待ちでも行は作る（パターンA）**＝oauth-gate の誤削除を防ぐ設計。`AdminDataProvider` が pending 企業を「承認待ち」画面でブロック（superadminは対象外）。signup は自動ログインを廃止し step4「承認待ち画面」へ

**③ 競合ドメイン警告**: `blocked_competitor_domains`（手動メンテ・RLS superadminのみ）と登録メールドメインを照合し `companies.competitor_flag`。**自動ブロックはせず承認キューで⚠警告**（誤検知対策。フリーメールは判定不可＝人手判断に委ねる。判定はv1では完全一致）

**④ 承認UI** `/superadmin/signup-requests`: 一覧（競合は⚠赤バッジ）＋承認/却下＋競合ドメインの手動CRUD。**承認**=company active＋members有効化＋本人へ承認メール／**却下**=本人へ却下メール後に members/profiles/admin_users/companies/auth user を削除。サイドバー「新規登録の承認」に**承認待ち件数の赤バッジ**

**⑤ メール通知**: 承認依頼（superadmin宛・競合一致は件名⚠）／承認・却下（本人宛）。宛先 env `SIGNUP_NOTIFICATION_EMAIL`（未設定なら `CONTACT_NOTIFICATION_EMAIL`＝現状 kitakawa@include.bz）。Resend・noreply@branding.bz

**運用判断（2026-06-30 確定）**: 競合=ID INC.の競合（全社共通の単一ブロックリスト）／ブロックリストは手動メンテ専用テーブル／一致時は承認キュー＋警告（即ブロックしない）／新規owner登録は競合か否かに関わらず全件承認制

### 🆕 カラー定義ツール 2026-07-02 改修まとめ（本番デプロイ済み）

> コミット: `f1c31f3` `feat(colors): カラー定義ツールのUX改善＋ブランドステージ削除`

**UX 改修（Step1〜5）**
- Step1（基本情報）: 補足テキストを見出し直下へ移動＋文言リライト、業種セレクト背景を白に統一
- Step2（イメージ入力）:
  - 「追加の質問」を常時表示化（3つ以上選択時のトグル撤去）
  - キーワード選択エリアを白カード内に配置＋見出し「ブランドイメージを表すキーワード（3〜5つ）」追加
  - カテゴリラベルを `FieldSubLabel`（`text-[11px] text-gray-500 mb-1 block`）に統一
  - キーワードチップのパディングを 10x12（`py-2.5 px-3`）
  - 選択済みリストを独立コンポーネント（`SelectedKeywordList`）に切り出し、親（`Step2ImageInput`）で「選択済み＋追加の質問」を1枚の外側白カードに統合＋間に細い罫線
  - ムードボードのボタンラベルを「前の質問/次の質問」→「前のボード/次のボード」
- Step3（AI提案）:
  - カード内に見出し「提案パレット + 件数」追加、「AIで再提案」を Sサイズ（`sm`）で同一行右端に移動
  - **パレットカード全体クリックで案選択**（`role="button"`＋キーボード対応＋`aria-pressed`）。プレビュータブと「この案を選ぶ」ボタンは `stopPropagation` で保護
  - 「提案理由」「プレビュー」を `FieldSubLabel` に統一、区切り罫線＋前後 16px 間隔で整列
  - **タブUIをスライドインジケーターでアニメーション化**（`translateX` + 300ms ease-out）＋文字を太字に
- Step5（確定・出力）:
  - STP/ペルソナと同じ `ToolConnectActions` 共通コンポーネントで「branding.bz への連携」カードに統一
  - スティッキーフッターの右側に「PDFをダウンロード」を移動（左：調整に戻る）
  - CSS 変数コピーはゴーストボタン（`variant="ghost" size="sm"`）で温存
  - 連携済み時：グリーンサクセスボックスを追加（persona と同じ）

**ブランドステージのコード全消し（DB カラムは後回し）**
実効がプロンプト1行のみで機能への影響が弱いため、コード側の全参照を削除:
- `Step1BasicInfo.tsx`: 入力欄・必須バリデーション・state・プリフィル・保存ペイロード・本体同期＋未使用 import（Select 系・BrandStage 型）
- `Step5Export.tsx`: 本体書き戻しペイロードから `brand_stage` を除去
- `api/tools/colors/generate/route.ts`: プロンプトの `- ステージ:` 1行を削除
- `api/admin/competitors/suggest/route.ts`: SELECT 列＋競合提案プロンプトから削除
- `admin/company/page.tsx`: 編集UI・`BRAND_STAGES` 定数・型・SELECT 列・mapping・保存を削除
- **温存**: `shared-profile` の同期プラミング（不活性）／`lib/types/color-tool.ts` の `BrandStage` 型／`companies.brand_stage` カラム本体（DROPは別途SQL＋実行確認で）

### 🆕 STP分析ツール 2026-06-27〜28 改修まとめ（本番デプロイ済み）

> コミット: `bb7f270` / `db92b55` / `4decc2a` / `c05ac80` / `a8bb706` / `d81404f` / `5f16906` / `2fb3ff3`

1. **AI生成の安定化**
   - `temperature=0` で決定論化（適合マップ／ポジショニング／ブランドスタンスの提案）
   - 軸候補を Step2 セグメンテーションの切り口に限定
   - 切り口に `axis_endpoints`（軸両端ラベル）を生成し、適合マップ軸に対称表現で採用
   - `axis_type='ordinal'` のみを軸候補に限定（カテゴリ型は禁止）

2. **C案実装（推奨即生成＋遅延切替）**
   - AI推奨候補（戦略×分散）のみ即時生成
   - 「他の軸も試す」ドロップダウンで 強み×分散・分散×分散 を遅延生成＋キャッシュ
   - 生成済み候補は **⚡即切替**、未生成は **⏱再生成** を識別表示
   - キャッシュ・選択中ストラテジーを session（`targeting.target_fit_map_cache` / `_selected_strategy`）に永続化

3. **キャッシュ永続化バグの完全解消（4層）**
   - 保存側: 空 `{}` 経由の書き込み防止・debounce を待たず即保存・初回マウントの空セーブをスキップ
   - 復元側: `useState` lazy initializer で props から復元
   - effect発火: `lastTargetsRef` でターゲット実値を追跡（配列参照の変化に騙されない）
   - UI: ステップ進捗ローダー（`StepProgressLoader`／`StepProgressPanel`）

4. **死蔵カラム表示UI追加（ステップ①）**
   - 管理画面 `/admin/brand/strategy`: ターゲット適合マップ（軸根拠付き）＋自社の立ち位置×N本カード
   - 社員ポータル `/portal/strategy`: 自社の立ち位置×N本カード（適合マップは社員向け非表示）
   - 既存 `TargetFitMapStatic` を流用・データ無ければ非表示の条件レンダー

5. **STP根拠データの本体保存・表示（ステップ②）**
   - `companies` テーブル拡張: `strengths(text)` / `competitors_analysis(jsonb)`（migration `20260628050011_*`・本番適用済み）
   - 連携API改修で5データを保存:
     - `targeting.buying_factors` → `brand_personas.decision_factors`
     - `targeting.strengths` → `companies.strengths`
     - `targeting.competitors_analysis` → `companies.competitors_analysis`
     - `positioning.axis_rationale` ＋ `items[].reasoning/confidence` → `positioning_map_data` に埋め込み
   - 管理画面: 自社の強み・競合分析・ポジショニング根拠（軸選定の根拠＋各企業の配置根拠＋確信度バッジ）を表示
   - ポータル: 自社の強みのみ表示
   - `ConnectModal`: 上書き確認の**累積処理パターン**（`accumulatedConfirm`）で新規5項目同時連携時の 409 ループバグを解消

6. **オントロジー統合の方針決定（やらない）**
   - 「自社の立ち位置」≠ Value Proposition と概念整理
   - STPの立ち位置は「ポジショニングマップへの分析メモ・考察」として位置づけ
   - `value_propositions` テーブルへの自動投入はしない（手動入力 or 将来の別ツール）

### 🆕 コピーAI（MVP・feature/superadmin-company-view・main未反映）
- **7段階クリエイティブ・パイプライン**（診断→インサイト→切り口→生成→批評→リライト）。一発生成を禁止。
- **尖り度マトリクス**（`lib/copy/role-matrix.ts`）: `copy_role`（hero_h1=狂犬100% / section_heading=70% / body_copy=40% / cta=0%）で態度表明・陳腐句ブロック・評価軸を動的切替。
- **INTENT/FACT/RULES 3層分離**（`lib/copy/ontology-blocks.ts`）: 理念・バリュー=引用禁止（意味だけ翻訳）／proof_points=引用可／governance_rules=禁則。コピペ・平均値化を構造で防止。
- **批評（インスペクター）**（`lib/copy/inspector.ts`/`metrics.ts`/`score.ts`）: 二値チェックリスト＋引用（点数はTS合成）、クリシェ密度・継承重複(containment)はコード計算、処方箋のみ返す（リライト本文は生成器へ再パス）。生成=`claude-sonnet-4-6`／批評=`claude-opus-4-8`。craft_score低×brand_fit高=赤旗→自動リライト送還（最大2回）。
- **人間ゲート**: インサイトは pain_points 等へ接地（source_ref必須・捏造破棄）。クライアントは id のみ送信・サーバ再取得。
- **ワークベンチUI**: `/superadmin/companies/[id]/copy`（superadmin専用）。
- DB（本番適用済み）: `copy_projects`/`copy_insights`/`copy_angles`/`copy_drafts`/`copy_quality_reviews`（RLS superadmin_all＋member_select）。
- 実証: before/after で「30%捏造→実データ42%引用」、退屈なbody_copy(craft46)→赤旗→自動リライト(craft88)、医療コンプラ禁則を狂犬モードでも遵守。

### 🆕 ペルソナビルダー連続改修（feature/superadmin-company-view・main未反映）
- discrete pain_points 写像（連携が `goals.pain_points→brand_personas.pain_points`、`primary_goals→needs` を書く）。
- セグメント型粒度に統一（役割呼称・年齢層・短い体言止め課題）。年収/家族/学歴を削除、口癖・1日の過ごし方は任意。
- マルチペルソナ化（`session_data.personas[]`・connectはN件sync・冪等）＋ターゲット別グルーピング（`target_name` を `persona_data` に格納）。
- ジャーニー: maxTokens 8000＋堅牢パーサ、Step4任意化。一度撤去→北川さん判断で復元（5ステップ・`journey_map_data` 列は残置）。

### 🆕 ブランドオントロジー カードUI刷新（引き算＋3D一本化・2026-07-21・本番反映済み）
- **カード構成を5段に固定**：`ヘッダー（タイトル＋状態バッジ＋⛶＋…）` → `警告チップ` → `3Dマップ` → `出力テスト` → `編集する（折りたたみ）`。既定で見せるのは要点だけにし、件数・凡例は「…」メニュー、俯瞰は⛶に畳んだ。
- **警告チップ**（条件表示・行動導線つき）：`未接続 N件 → 繋ぎに行く`（ポップオーバーで未接続要素を一覧・行クリックで該当ステップへ）／`理念が未登録`・`提供価値が未登録`（未登録時のみ）／`裏づけ M/M`／`くい違い`（発生時のみ）。
- **ビューアは3Dに一本化**：`BrandMap3D.tsx`（Three.js不使用・Canvas疑似3D＝回転行列＋透視投影＋z順ソート・依存追加なし）。同心リングの決定論レイアウト（中心=ミッション／内周=理念／中=事業／中外=提供価値・ペルソナ／外周=実績・ルール／**上空=獲得目標**）、`requires`・`toBeEvidencedBy` は点線、獲得目標は進捗を併記。ドラッグ回転・ホイール/ピンチズーム・ホバー強調＋左下説明バー・クリックで詳細パネル連動・自動フィットの固定初期構図。**⛶で全画面プレゼンモード**（暗背景＋自動回転オン・Escで閉じ rAF 停止）。2Dの d3-force SVG は廃止（`lib/brand/map-data.ts` の島判定は温存）。
- **出力テストを比較ステージ化**：生成前から2パネル常設（左=オントロジーなし／右=あり）。右パネルは `lib/brand/output-highlight.ts` で**オントロジー由来の語句を決定論ハイライト**（AI不使用・長い順に非重複）。注記2行は ⓘ ツールチップへ。
- **ウィザードを5ステップ化**：旧ステップ1「基本情報の確認」を削除（実績→言葉のルール→未来設計→関係性→補足質問）。前提の未登録はチップへ移管。撤去したUI：AIレビュー常設／ショートカット3ボタン／現状・構造タブ／提供価値の黄色バナー（**`MapReviewPanel` と map-review API はレポート出力用に残置**）。
- **達成条件フォームをやさしく**：4テンプレカード＋常時プレビュー「こうなったら達成：〜」。`metric_definitions`（指標辞書）を新設し、目標・測定値の双方を **MetricPicker（名前で選ぶ）** に統一＝内部キー・単位が自動で一致。
- 追加コンポーネント: `BrandMap3D` / `MetricPicker`。追加lib: `lib/brand/map-display.ts`（色・ラベル・関係の言い回し）・`lib/brand/output-highlight.ts`（ハイライト純関数）。
- コミット：`e14cd6e`(やさしいフォーム) / `38092b2`・`4718738`・`6d42d31`(3D一本化) / `4da8fc7`(最終構成) / `f652428`(折りたたみ修正) / `b5ea497`(出力テスト) / `83d6d50`(5ステップ化)。**全て本番反映済み**。

### 🆕 ブランドオントロジー未来設計（現在→理想→道のり）：設計＋DB基盤＋ドメイン層＋UI＋コピーAI注入まで実装完了（2026-07-19）
- **設計7本** `docs/260718_ブランドオントロジー_*.md`（**C案統合設計_v1 が正**・判定ロジック詳細/DB基盤マイグレ設計を含む）。方針：Proof Point＝**事実限定**／**Desired Evidence（獲得目標の証拠）を独立概念**／**state と progress を分離**／**indeterminate 導入**（データ不足と未達を混同しない）／**重み付き実証進捗＋判定可能率**（セット表示必須）／VPは `target→transition_candidate→current`（管理者昇格）／**FACT・ASPIRATION分離**で反捏造を維持。
- **DB基盤5本 本番適用済み**（`apply_migration` 実行・ローカル `.sql` は実versionにリネーム済）：`desired_evidence`(20260718133238) ／ `proof_point_measurements`(141811) ／ `desired_evidence_evaluations`＋失効スナップショット＋bumpトリガ(141841) ／ `value_propositions.lifecycle_state`(141907) ／ `element_relations` relation_type +4種〔aspiresTo/requires/toBeEvidencedBy/verifies〕(141920)。**全て加算・既定値で挙動不変**。
- **ドメイン層**：`lib/brand/future-design/`（rule検証・評価エンジン・人間判断の失効判定・重み付き進捗・読取専用IO）＋ `lib/brand/integrity.ts` に §10 未来設計チェック（獲得計画なし／判定条件未設定／昇格レビュー待ち／単位・指標不一致／測定値なし判定不能／override要再確認 ほか）。**ユニット計20 pass・tsc/build緑・DB無変更**。
- **§11 管理UI**（企業詳細・オントロジー構築ウィザードのステップ4「未来設計」）：獲得目標CRUD＋達成条件エディタ（boolean/count/aggregate/manual・保存前に `validateRule`）／実績への**測定値入力**（指標キー・値・単位・測定日・対象範囲・出典）／判定と進捗の表示（状態バッジ 達成・一部・未達・判定不能＋進捗バー＋理由文、セクション上部に**実証進捗と判定可能率をセット表示**・獲得目標0件は §14.6 で「未設定」）／**人間判断**パネル（記録・**失効中の警告と再確認導線**・自動評価に戻す）／**提供価値の状態遷移と current 昇格**（昇格者・日時を記録）。`element_relations` は `desired_evidence` を端点に選べるよう拡張（aspiresTo/requires/toBeEvidencedBy/verifies）。
- **§14.2 rule_hash 算出RPC 本番適用済み**（`desired_evidence_rule_hashes` / version 20260719025247・SECURITY DEFINER・service_role のみ）→ `fetchCurrentRuleHashes` を実RPCに結線し、**override の失効判定が実際に機能**（ルール変更で失効→自動評価へフォールバック）。
- **§9 コピーAI FACT/ASPIRATION 分離注入**：FACT＝実績＋測定値＋`lifecycle_state='current'` の提供価値（null は current 扱い）／ASPIRATION＝`target`・`transition_candidate` の提供価値＋**met 以外**の獲得目標＋ビジョン。ASPIRATION は system プロンプトに FACT と別セクションで注入し「目指す／これからの形でのみ言及可・事実として断定や数値引用は禁止・引用可の事実は FACT のみ」を明示。獲得目標は met でも引用対象にしない（§14.5・引用できるのは紐づく実績）。**ASPIRATION 0件なら注入なし＝従来プロンプトと文字列完全一致**。あわせて `governance_rules.rule_type` 未取得で禁止語チェック（`bannedTerms`）が常に空だった既存バグを修正。
- コミット：`6fe76f1`(docs) / `21d4961`(M1) / `2f71a93`(M2-5) / `6b23da1`(engine) / `34a3f94`(integrity) / `8260da1`(status) / `2931805`(UI a+b) / `c753267`(人間判断・VP昇格・RPC結線) / `55b28aa`(コピーAI FACT/ASPIRATION) / `6361e78`(禁止語fix)。**約11コミットが未push**。
- 検証：tsc / build 緑。ユニット（判定エンジン20＋FACT/ASPIRATION分離）全pass。デモ企業テックブリッジのみでロールバック検証（人間判断の記録→ルール変更で失効→自動評価フォールバック→クリアで復帰／状態と進捗の整合CHECK違反はAPIとDBの双方で拒否／VP昇格で promoted_by・promoted_at 記録）。**実クライアント（リィツ／ID INC.）は無変更・テスト行は全削除**。
- 残：**ID INC. での実機E2E**（実データでの一連の操作確認）。
- **運用注意**：このリポは `supabase db push` **不可**（ローカル/リモートの version ドリフト）。マイグレは **apply_migration＋ローカル `.sql` を実versionにリネーム**する運用。


- スマート名刺 (/card/[slug]) — プロフィール＋企業ブランド＋MVV＋マイクロフィードバック
- 管理画面 (/admin) — 企業情報・メンバー・ブランドガイドライン・お知らせ・名刺テンプレート
- ポータル (/portal) — メンバー向けブランド掲示・タイムライン・KPI・サーベイ回答
- Brand Score (/admin/brand-score) — インナー＋アウター＋マイクロフィードバック
- STP分析ツール (/tools/stp) — 5ステップAI提案＋PDF出力＋branding.bz連携＋自動保存インジケーター。**再設計後の最終形**：Step2 セグメンテーション（A/B/C/D 切り口バッジ・規模感・重視点・axis_endpoints 両端ラベル）／Step3 ターゲティング（購買決定要因・自社の強み・競合分析の入力＋**ターゲット適合マップ C案**＝推奨即生成・他軸遅延生成・キャッシュ即切替）／Step4 ドラッグ操作型ポジショニング（軸選定の根拠・配置根拠・確信度をAI生成）／Step5 ConnectModal（項目別チェック＋上書き確認の累積処理）。段階1の提案は temperature=0 で決定論化。**連携データの本体反映**：適合マップ・自社の立ち位置・自社の強み・競合分析・購買決定要因・ポジショニング根拠まで `brand_personas`/`companies` に保存し、管理画面（全件）／ポータル（強み・立ち位置のみ）に読み取り表示
- カラー定義ツール (/tools/colors) — 5ステップAIパレット＋PDF出力＋branding.bz連携＋自動保存インジケーター
- ペルソナビルダー (/tools/persona) — 5ステップAIペルソナ＋ジャーニーマップ＋連携＋自動保存インジケーター
- スーパー管理画面 (/superadmin) — 企業管理・ニュース管理・企業削除（カスケード）・管理者メール/名前表示
- マーケティングページ — LP・料金・FAQ・お問い合わせ・お知らせ
- ドメイン認証による企業マッチング — メールドメインで既存企業を検索・承認制参加フロー
- サインアップ画面刷新 (/signup) — グラスモーフィズムUI・4ステップフロー（アカウント→ドメインチェック→企業情報→個人情報）
- 管理画面 参加リクエスト承認/拒否UI (/admin/members)
- 認証システム抜本改修 — @supabase/ssr全面移行（cookieベース）・middleware.ts でセッション自動更新・Provider 2層分離（AppAuthProvider + AdminData/PortalDataProvider）
- メンバー削除/孤立アカウント復旧 — Service Role経由でmembers/profiles/auth.users連鎖削除、残存アカウント削除UI
- マイページ振り分けルート (/mypage) — サーバー側で admin/superadmin/member を判定して即リダイレクト
- グローバルヘッダー — ログイン状態で「ログイン」⇔「マイページ」を自動切替
- 参加リクエスト通知メール — Resend経由で (a) 申請受付時に管理者全員へ通知、(b) 承認時に申請者本人へログインURL付きで通知
- メンバー一覧UI改善 — `/admin/members` 一覧から `status='pending'` を除外し、参加リクエストセクションと重複表示しないように
- 機能オン/オフトグル (/admin/settings) — 配列駆動（`lib/constants/feature-toggles.ts` が唯一の定義源）で「Good Jobタイムライン・目標/KPI管理・スマート名刺」を企業単位で表示制御。PATCH API（service_role + company_idガード）。ポータル/管理画面の出し分け、スマート名刺は公開ページ /card/[slug] を門番ガード。データは削除せず再オンで復活
- コンセプトビジュアル複数化＋スライドショー (ブランド方針) — admin で複数アップロード＋ドラッグ並べ替え（最大10枚）、portal でスライドショー表示（自動送り＋前後ボタン＋ドット、枠高さ固定・object-cover）。DB: `brand_guidelines.concept_visuals(jsonb配列)` 追加、レガシー `concept_visual_url` は先頭画像と同期しCIマニュアル表紙互換を維持（2026-06-03）
- 企業作成フロー修正（ポータルログイン不可の解消） — `create-company`/`signup` が admin_users だけでなく **profiles＋members** を作成するよう修正（ポータルは members 行で判定するため旧実装ではログイン不可だった）。既存ロックアウト5社（リィツメディカル/MEGUTAMA/CTD/あいうえお/テスト）を本番DBへバックフィル（2026-06-03）
- スーパー管理「新規企業を登録」モーダル整理 — 表示に使われない孤立カラム（slogan/MVV/ブランドカラー）の入力UIを削除（企業名＋Web＋管理者のみ。ブランド情報は作成後に各編集ページで設定）（2026-06-03）
- FAB共通コンポーネント化 — `components/ui/fab.tsx`（`Fab`/`FabButton`）を新設し、ポータル/管理/スーパー管理に散在していた右下FAB約19ファイルを統一（bottom-8/z-50/h-12 に統一）（2026-06-03）
- ポータルメニュー再構成「私たちの『らしさ』」 — 視点ワード構成（考え方／感じられ方／見え方・聞こえ方／接し方）。「見え方・聞こえ方」は展開式サブメニュー（ビジュアル／バーバル）、values/termsは配下に内包（ルート生存）。各ブランド掲示ページ見出しを「視点ワード ｜ 名詞」の二段表記に（管理画面は名詞のまま据え置き）（2026-06-03）
- タイムライン投稿UIのFAB＋モーダル化 — 常時表示の投稿カードを廃し右下FAB→モーダル。説明文はモーダル内 DialogDescription へ移設（2026-06-03）
- ブランドパーソナリティ独立編集ページ (/admin/brand/personality) — verbal からトーンオブボイス編集（状態・取得・`brand_personalities` 保存）を分離。サイドバーはブランド戦略の下（ビジュアルの上）。ポータルの personality 独立表示と対（2026-06-03）
- MVV「コピー＋説明文」分離表示 — `lib/brand-mvv.ts`（`splitBrandCopy`/`combineBrandCopy`、空行 `\n\n` 区切り）で mission/vision をキャッチコピー（大太字）と説明文（通常）に分離描画。表示6箇所（portal/guidelines・ダッシュボード・KPI参照・スマート名刺mission/vision・CIマニュアルPDF）に適用。編集フォーム（/admin/brand/guidelines）もコピー欄/説明文欄の2入力に分離（DBは mission/vision 各1カラムのまま）（2026-06-03）
- ブランド方針ページ UI ポリッシュ (/portal/guidelines) — ①ブランドストーリーを300字超で「もっと見る」折りたたみ（`ExpandableText`）②沿革タイムラインにドット連結の縦ライン（角丸クリップのレール）③行動指針・事業内容の左バーを「私たちの『らしさ』」カード同装飾（`absolute w-1` バー＋`overflow-hidden`角丸クリップ、青）に統一（2026-06-03）
- 全画面 UI 微調整 — ①H2セクション見出しを `text-sm`→`text-xs`（全ページ123箇所）②セクションカードの section 間余白を `space-y-6`（24px）に統一（portal表示3カード＋visuals/strategy＋admin編集3カード、最上段H2は不変）③サイドメニューの「らしさ」アイコンをダッシュボードに統一（感じられ方=Smile、接し方=Target）④ダッシュボード見出しを「私たちの『らしさ』」に変更＋Sparklesアイコン削除⑤バリュー説明欄を複数行入力化（登録順・カスタム両タブ）⑥ロゴ未登録時はサイドバー（admin/portal）のアイコン枠を非表示（2026-06-03）
- ブランド基盤の項目オーナーシップ再編（管理＋ポータル）（2026-06-03）
  - **行動指針**: brand_personas（先頭ペルソナ相乗り）→ **brand_guidelines.action_guidelines** へ移設（カラム追加＋データ移行）。編集はブランド方針。読み取り側（戦略/ポータルブランド方針/タイムラインのカテゴリ/管理ダッシュボード/CIマニュアル）も新カラム参照に更新
  - **特性(traits)**: ブランド方針 → ブランドパーソナリティへ移動（brand_guidelines.traits のまま、編集UIのみ移動）
  - **トーンオブボイス**: ブランドパーソナリティ → バーバルへ移動（brand_personalities.tone_of_voice のまま、管理・ポータル両方）
  - **パーソナリティ概要**: `brand_guidelines.personality_summary`(新規カラム) を新設。管理「ブランドパーソナリティ」で編集→ポータル「感じられ方」のレーダー下に表示
  - 管理サイドバー並び: ブランド方針→パーソナリティ→ビジュアル→バーバル→ブランド戦略→CIマニュアル出力
  - 各ブランド編集ページの「ポータルサブタイトル」入力欄を撤去（保存ロジックは残置＝既存値は保持）
- ブランドパーソナリティ拡充＋トーンオブボイス整理（2026-06-03）
  - 特性スコアを **1〜10 → 1〜5（5段階）** に統一（編集 max=5／レーダー domain=[0,5]／「/5」表記／CIマニュアルのバー幅 `score*20%`）
  - 特性を **3項目（カテゴリー=name / コピー=新規copyフィールド / 説明文=description）** に分離。jsonb のためマイグレーション不要、旧データは description の最初の改行で自動分割（`lib/brand-mvv.ts` の `resolveTraitCopy`）。ポータルは「カテゴリー(小)＋コピー(大)＋説明文」、編集は縦積みカード
  - **トーンオブボイス**: ポータル表示ラベルを「トーン＆マナー」→「トーンオブボイス」に改称。コピー＋説明文に分離（`splitToneOfVoice`＝空行区切り。**空行なしは全文を説明文**扱いで splitBrandCopy とは逆）。`combineBrandCopy` で結合し `tone_of_voice` 1列のまま（DB無変更）。管理(verbal)も2入力、CIマニュアル(verbal.tsx)も分割
  - ポータルダッシュボード4カード説明文を調整: トーンオブボイスを「感じられ方=ブランドの人格・キャラクター」から「見え方・聞こえ方=…（トーンオブボイス・用語ルール含む）」へ移動
- 入力プレースホルダーの固有名詞除去（システム全体）（2026-06-03） — placeholder に実在の社名/人名/クライアントのスローガン・MVV・特性コピーを使わないよう全件修正（リィツメディカル等6件を架空の汎用例に置換、`ueda@example.com`→`member@example.com` 等）。**CLAUDE.md コーディング規約に恒久ルール追記**（再発防止）
- ポータル ブランド掲示の4象限再配置＋ダッシュボード概観カード（2026-06-03・本番デプロイ済み） — 各ページ表示を「らしさ」4象限に再マッピング（DB無変更・表示レイヤーのみ）：考え方/guidelines＝MVV・バリュー・**提供価値（brand_values＋companies.provided_values、空なら非表示）**・行動指針・沿革・事業内容／感じられ方=新規 **/portal/personality**（人格traits＋トーンオブボイス＝旧verbalから移管。サイドバー「感じられ方」を verbal→personality に確定、breadcrumb/dynamic-title 登録）／見え方・聞こえ方=visuals＋verbal（用語ルール）／接し方=strategy（行動指針は guidelines へ移管済み）。**ダッシュボード `/portal` トップに4象限概観カード**（内部=紫violet/外部=緑emerald、Compass/Smile/Eye/Target、各ページへ遷移）。管理画面（/admin）は無変更
- ビデオラーニング機能 (/admin/learning・/portal/learning)（2026-06-03・本番デプロイ済み） — YouTube動画で社内学習（**浸透**レイヤー）。管理者が動画を登録/編集/削除/公開トグル/dnd並べ替え＋視聴分析（動画別カード=視聴人数/完了率/平均進捗/総再生回数＋メンバー×動画マトリクス、recharts）、メンバーはポータルで視聴し進捗（再生/到達度/完了）が記録される。視聴トラッキングは YouTube IFrame Player API（最初のPLAYINGでセッションINSERT→15秒間引きPATCH＋PAUSED/ENDED即送信＋離脱時keepalive、90%/ENDEDで完了）。DB: `learning_videos`/`learning_video_views`（1セッション=1行）。`lib/youtube.ts`(extractVideoId/getThumbnailUrl)・`components/learning/YouTubePlayer.tsx`。**登録＝即公開**（ダイアログ初期値=公開）
- スマート名刺カバー写真＝コンセプトビジュアル＋事業内容の縦線統一 (/card/[slug])（2026-06-03・本番デプロイ済み、commit 1b37c27） — ①名刺ヘッダーのカバー写真を「個人カバー(profile.cover_image_url) → 企業のコンセプトビジュアル(`brand_guidelines.concept_visuals[0]`／空なら `concept_visual_url`) → ブランドカラー無地」の優先順で適用（DB無変更・表示レイヤーのみ）②事業内容の縦線を border-l-2（角丸沿い2px）からポータル同装飾の `absolute w-1` 全高バー＋`overflow-hidden`角丸クリップ＋`pl-5` に統一。**色はブランドアクセント維持**（ポータルは固定blue-600）
- ロゴ基本形画像（ビジュアル）（2026-06-03・本番デプロイ済み、commit f748f80） — ビジュアル編集のロゴコンセプト上に「ロゴ基本形」を新設。**複数枚＋キャプション**対応（ロゴガイドラインと同様）。DB: `brand_visuals.logo_images(jsonb配列 {url,caption})`。ポータル「見え方」では**枠なし表示＋クリックで拡大**（既存の `setModalImage` 拡大ダイアログ再利用）＋キャプション。**保存不具合2点を修正**: ①logo_images カラム追加後の PostgREST スキーマキャッシュ未reloadで保存が PGRST204 失敗 → reload実行 ②保存成功時にページキャッシュ未更新で他ページ往復すると消える → 保存後に `setPageCache` で最新反映
- 「見え方・聞こえ方」タブ名＆アイコン統一（2026-06-03・本番デプロイ済み、commit d1d7150） — ポータルのブランド表現タブ（`BrandExpressionTabs`）を「ビジュアル/バーバル」→**「見え方/聞こえ方」**に改称。見え方タブのアイコンを Palette→**Eye**（サイドメニューと統一）。管理サイドバーの「ビジュアル」アイコンも Palette→Eye に変更
- ポータル「見え方・聞こえ方」をサブメニュー廃止→タブ切替化＋ダッシュボード調整（2026-06-03・本番デプロイ済み、commit d1d7150/444db65） — ①サイドメニューの「見え方・聞こえ方」を展開式サブメニュー（ビジュアル/バーバル）から**単一リンク**（/portal/visuals）に変更。ビジュアル/バーバルの切替は **`BrandExpressionTabs`（ページ上部タブ）** に移管（visuals/verbal 両ページ先頭に配置）②ダッシュボード4象限カードの説明文調整（考え方=「…行動指針・**ストーリー**」に変更＝沿革・事業内容を省略、ページ表示は残置）③**ダッシュボード4カードを等高化**（grid に `auto-rows-fr`＋外側Linkに `h-full`。グリッド行→Link→Card の高さチェーンを通し、説明文の行数差で高さがバラつく問題を解消）
- タイムライン系ラベルを「分析」表記に統一（2026-06-03・本番デプロイ済み、commit 4614522） — ポータルダッシュボードの「あなたのブランドコミット」→「**あなたのタイムライン分析**」、管理ダッシュボードの共通タブ「タイムライン投稿」→「**タイムライン分析**」（dashboard/analytics/brand-score の3画面で共有するタブ定義をすべて更新）
- ポータル ラーニング動画グリッドをPC時3カラム化（2026-06-03・本番デプロイ済み、commit 79e88be） — `/portal/learning` の動画グリッドを `sm:grid-cols-2` → `lg:grid-cols-3`（モバイル1列/タブレット2列/PC3列）。本体＋ローディングスケルトン両方
- Disk IO 最適化（Supabase「Disk IO Budget枯渇」通知への対応）（2026-06-04・本番DB適用＋デプロイ済み、commit 0729186） — 診断: 認証(auth)系テーブルへの大量seq scanが主因（RLSが `auth.uid()` を行ごと再評価）。対応: ①不足FKインデックス**29本**追加（advisor `unindexed_foreign_keys` → 残0）②RLSの `auth.uid()/jwt()` を `(select …)` でラップ**40ポリシー**（advisor `auth_rls_initplan` → 残0、**アクセス制御ロジックは不変**・認証ユーザーで閲覧可を検証済み）③ラーニング視聴進捗のPATCH間隔 15秒→30秒（書き込み半減）。SQLは `supabase/migrations/2026...disk_io_*.sql` に記録。残課題: `multiple_permissive_policies`(31)整理、必要なら compute add-on アップグレード（有料・要ユーザー操作）
- 管理メニュー整理＋画像拡大の閉じるボタン修正（2026-06-04・本番デプロイ済み、commit a4c5c8e） — ①管理サイドバーの「設定」を独立項目→ユーザーメニュー（アバターのドロップダウン）内「サービス画面」の上に移動 ②ポータル画像拡大ダイアログ（`/portal/visuals` の `setModalImage` ライトボックス）の閉じるボタンが画像外に浮く問題を修正：既定の DialogContent クローズボタンを `[&>button]:hidden` で隠し、画像を `relative w-fit` で包んで右上角に固定したカスタム×（黒半透明丸＋白X）に置換
- ロゴ基本形=複数枚＋キャプション＋画像カード共通化（2026-06-03・本番デプロイ済み、commit 79e88be） — `brand_visuals.logo_images` を `string[]`→`{url,caption}[]` に変更（キャプション対応・旧文字列配列は読込時に自動変換）。管理は `CaptionedImageCard`（サムネ＋削除確認＋キャプション、dragHandle任意）、ポータルは `PortalImageCard`（クリック拡大＋キャプション）を新設し、ロゴ基本形・ロゴガイドライン・（管理は）ビジュアルガイドラインで共用。ポータルのロゴ基本形は**2カラム**＋画像一回り大きく（h-220）＋ロゴが切れない `object-contain`
- ブランド戦略「ターゲット概要」と「主なターゲット」の分離（2026-06-03・本番デプロイ済み、commit 79e88be） — 管理に「**ターゲット概要**」テキストエリアを新設（`brand_personas[0].target` を直接編集。旧：セグメントから箇条書き自動生成して上書き、を廃止）。「主なターゲット」＝`companies.target_segments` と**別フィールドで独立管理**。ポータル戦略は **概要文＋主なターゲット（名称＋説明カード）の両方**を表示（管理入力がポータルに出ない不整合・概要文が消える不具合を解消）。各保存後 `setPageCache` 更新
- ブランド理解度テスト (/admin/brand-score/quizzes, /portal/quiz/[id])（2026-06-04・DB本番適用済み migration 20260603000000／**本番デプロイ済み** commit ca0eae9＋AI設問の質改善 17c314f） — 記名式クイズ・AI設問生成（ブランドデータが正解キー、関係/理由型＋conceptタグ、カラーは名称/役割で出題しHEX禁止）・k匿名集計・共感×知識ギャップ分析・本人結果（解説付き学習）・生成ダイアログUI改善
- 未使用コード・依存の一掃（2026-06-04・本番デプロイ済み、commit a2f98d6） — `knip` で検出した死んだファイル9個（旧Sidebar/PortalHeaderContext/PortalStyles/StepPlaceholder×2/ProgressBar/OuterScoreSection/ui-alert/ui-checkbox）、未使用依存3個（next-themes/@radix-ui/react-checkbox/pg）、完全未使用export（color-utils 4関数・portal-subtitles・page-cache.clearPageCache・AdminStyles・pdf-styles.A4）、本番デバッグログ `console.log/debug/info` 122行を削除。`console.error/warn` は維持。tsc/eslint/next build 全パス
- コードレビュー指摘の修正（2026-06-04・本番デプロイ済み、commit 01aab2f） — xhigh recall レビューで検出した6件を修正：①AppAuth/Admin/PortalDataProvider のログアウト・ユーザー切替時に企業/プロフィール/権限 state をリセットし**前ユーザーのデータ残存（同タブA→Bログイン時の漏れ）を防止** ②AppAuthProvider の signOut を useCallback・context value を useMemo 化（Admin/Portal の contextValue も）で**不要な再レンダー解消**（user?.id 依存最適化を実効化） ③理解度テスト生成数入力を 0〜20 にクランプしサーバー normalizeCount と一致（表示と実生成の乖離解消） ④timeline スケルトンのカテゴリピルを実描画と同条件 `categories.length>1` に整合 ⑤ci-manual/data-fetcher の console.log 削除で残った空 if ブロック整理
- 提供価値を「考え方｜ブランド方針」→「接し方｜ブランド戦略」へ移動（案A：編集統合）（2026-06-04・本番デプロイ済み、commit e228f12） — 提供価値（Value Proposition）は顧客起点の概念のため、顧客との関係を扱う「接し方」へ移設。**表示**：ポータル4象限カード文言を 考え方=「MVV・バリュー・行動指針・ストーリー」／接し方=「顧客ターゲット・ペルソナ・ポジショニング・提供価値」に変更。`/portal/guidelines`（考え方）から提供価値の取得・統合・表示を**除去**、`/portal/strategy`（接し方）に提供価値（`brand_values`＋`companies.provided_values`、空なら非表示）の統合表示を**追加**。**編集**：`/admin/brand/strategy`（ブランド戦略）に提供価値（`brand_values`）編集セクションを統合（旧 `/admin/brand/values` の全削除→全INSERT保存ロジックを移植）、`/admin/brand/values` 単独ページは `/admin/brand/strategy` へ**リダイレクトで吸収**。**データテーブルは `brand_values` のまま（DBスキーマ変更なし）**。`companies.provided_values`（ID INC. 1社のレガシー text[]）の brand_values 統合・廃止、テーブル名 `brand_values` リネーム、`/portal/values` 孤立ページ整理は別途（将来）
- PWAステップ④ Web Push 通知（お知らせ公開時に配信）（2026-06-09・本番デプロイ済み、commit 8fd6717／DB適用済み migration 20260609015938／VAPID環境変数 設定済み） — お知らせ公開時に、通知をオンにした企業メンバーの端末へプッシュ通知を送る。①DB: `push_subscriptions`（user/company/endpoint/keys・RLS本人のみ・配信はservice_role）②`web-push` 導入＋VAPID鍵（env: `NEXT_PUBLIC_VAPID_PUBLIC_KEY`/`VAPID_PRIVATE_KEY`/`VAPID_SUBJECT`、Vercel Production設定済み）③`app/sw.ts` に `push`/`notificationclick`（通知タップで該当URLへ）④API `/api/push/{subscribe,unsubscribe,announce}`（cookie認証→service_role、announceは企業adminを検証、無効購読404/410を自動削除）⑤`components/pwa/PushToggle`（通知オン/オフ・iOS非対応時は案内）を**マイプロフィール**に設置⑥`AnnouncementCreateDialog` 公開成功時に `/api/push/announce` をfire-and-forget。**iOS制約: ホーム画面追加PWA(standalone)＋iOS16.4以上＋ユーザー許可が必要**。お知らせ編集からの公開（下書き→公開）への送信は未対応（次バッチ候補）
- モバイル本文段落の引き上げ（C案）＋ヘッダーアイコン統一＋PWAアイコン白黒反転（2026-06-07・本番デプロイ済み、commit 532e6b6/85b04b1） — ①**C案（本文だけ・スマホ16px/PC14px）**: ポータル全体の本文段落（説明文・ストーリー・ミッション本文等、`leading-[1.8/1.9]`/`leading-relaxed`/`whitespace-pre-*` を伴う読ませる段落）に `text-base sm:text-sm` を付与（16ファイル37段落）。見出し/ラベル/リンク/ボタン/バッジ/エラーバナーは対象外。コードモッド `scripts/codemod-mobile-body.mjs`（ローカルのみ・未コミット）で機械適用→origin/main基点worktreeで再実行しデプロイ。実測: 375px=16px / 664px=14px（`sm:`640px切替）。**過去の「モバイルroot17px底上げ(de6656c)」は案A(4d21680)で撤去済み**で、本件がその代替（本文のみ・モバイル限定）②**ヘッダーアイコン統一**: `PortalLayoutClient` のサイドバートグル(16px)/ベル(20px)の不揃いを **22px・枠40px(size-10)** に統一（全ポータル画面共通）③**PWAアプリアイコン白黒反転**(commit 85b04b1): 濃灰背景＋白マーク→**白背景＋濃マーク#1a1a1a**（icon-192/512・maskable・apple-icon再生成、`gen-pwa-icons.mjs` の BG/FG入替）。favicon(`app/icon.svg`)は据え置き。**iOSはホーム画面再追加でアイコン更新**。 ※**2026-07-15 `68ce83b` で再反転＝濃背景#222222＋白マークへ戻し、favicon も同マークに統一**（提供画像 `public/logo-mark.png` を正本に。この③の状態は現在は無効）
- 認証前ページUI引き上げ（ログイン/サインアップ/管理ログイン）（2026-06-07・本番デプロイ済み、commit 3bca687） — グラスモーフィズム系の認証前3画面（`/portal/auth`明・`/admin/login`暗・`/signup`多段）を一回り大きく。ロゴ32→40px、サブテキスト/ラベル `text-xs→text-base(16px)`、入力欄 `h-10→h-12(48px)`＋`text-base md:text-base`（PC含め16px固定＝**iOS入力時の自動ズーム防止**）、Google/ログイン等ボタン `h-11→h-14(56px)`・主ボタン`text-lg(18px)`・Google SVG `h-5→h-6`、区切り/リンク補足 `text-xs→text-sm`。共通`Button`は未使用（生button）、共通`Input`はclassNameでスコープしadmin等のフォームに波及なし（`components/ui/input.tsx`無変更）。375px実測: 入力16px/overflow0/iosZoomSafe true。ツール認証(`/tools/*/auth`)は対象外（次バッチ候補）
- ポータルUI 案A ダッシュボード基本サイズ引き上げ（2026-06-07・本番デプロイ済み、commit 4d21680） — include.bz調査（root16px固定＋コンポーネントを最初から14-16px/見出し16-18pxで設計、ズーム・root底上げ無し）を踏まえ方針転換。**前ターンの暫定 root 17px 底上げ（globals.css）を撤去**し root を16pxに戻したうえで、**ダッシュボード(/portal トップ)1画面のみ**コンポーネント基本サイズをPC含め引き上げ。セクション見出しeyebrow×5（お知らせ/ミッション/らしさ/目標KPI/タイムライン分析）と4象限カードのサブラベル/説明を `text-xs(12px)→text-sm(14px)`、4象限アイコン `size-10/icon20→size-11/icon24`、矢印16→18、サーベイ/理解度テストバナー（dashboard専用）の見出し14→16・補足12→14・ボタン32→**44px(h-11)**。大見出し（スローガン36px/ミッションコピー24px/4象限タイトル18px）は据え置き＝間延び回避。検証: 型0・/portal 200・横オーバーフロー無し想定。**残: 実機(PC/モバイル)で適量確認→OKならポータル他画面(guidelines/strategy/visuals/personality/timeline/kpi等)とヘッダー共通部(PortalLayoutClientのトグル/ベル)へ横展開（次バッチ）**
- モバイルUI底上げ第一弾 ルートフォントサイズ（2026-06-07・本番デプロイ済み、commit de6656c） — PWA実機の「全体が一回り小さい」問題の対応。診断で原因は**ページスケールではなくデザイン上のモバイルサイズ感**と確定（viewport は `device-width/initial-scale=1` で正常・横オーバーフロー無し・375pxで `scrollWidth==innerWidth` を実測確認）。対応として `app/globals.css` に **`@media (max-width:639.98px){ html{font-size:17px} }`**（16→17px・+6.25%）を追加。PCのコンパクト設計（見出し`text-xs`等）は維持しつつ、sm未満のみ rem基準のTailwind値（文字・余白・`h-*`）が一律約6%拡大。marketing崩れ無し（リセット不要）。前ターンの診断で一時追加した `viewportFit:'cover'` は revert 済み（safe-area対応とセットの別バッチへ）。**第二弾候補（実機判断後）**: モバイル時の px固定 lucideアイコン（`size={N}` 約98件）の底上げ、タップターゲット<44px（`h-9≈38px`/`h-10≈42.5px`）の調整、`viewport-fit:cover`+`safe-area`のPWA没入対応
- PWAステップ③ 更新通知UI＋ChunkLoadError対策（2026-06-07・本番デプロイ済み、commit 1ead410） — SWを `skipWaiting:true→false`（新SWを待機）＋ `register:false`（自動登録オフ）に変更し、`components/pwa/PWAUpdatePrompt.tsx` で `@serwist/window` 手動登録→`waiting` 検知で sonner トースト「新しいバージョンがあります」→「更新」クリックで `messageSkipWaiting()`→`controlling` でそのタブのみリロード。**ChunkLoadError 自動リカバリ**（sessionStorageで1セッション1回・無限ループ防止）も同梱、devは早期return。layoutに配置。`skipWaiting:false` が ChunkLoadError 対策の本体（旧タブは更新するまで旧チャンク供給）。authBypass先頭順序・clientsClaim・fallbacks は不変＝認証バイパス回帰なし。CLAUDE.mdに skipWaiting:false が正である旨を追記。検証: webpackビルド成功・sw.jsにSKIP_WAITING待機処理＋認証バイパス確認・@serwist/window手動登録バンドル確認・型0。**残: 実機で更新フロー（waiting→トースト→更新→activated）・複数タブChunkLoadError無し・回帰(A→B非漏洩)の確認。スコープ外=Web Push/バックグラウンド同期/オフライン書込**
- PWAステップ② Service Worker導入（serwist）（2026-06-07・本番デプロイ済み、commit 6f1a9f4） — `@serwist/next`＋`serwist` でSW導入し、(a)Android Chromeのインストール要件充足（fetch handler）(b)静的資産キャッシュで再訪高速化(c)オフライン汎用フォールバック。**最重要のキャッシュ安全設計**: `app/sw.ts` で認証配下（/portal /admin /superadmin /api）を `NetworkOnly` で **defaultCache より先回りマッチ**＝認証HTML/RSC/APIは常にネット直行でキャッシュ汚染ゼロ（A→Bログイン時の前ユーザーデータ露出をディスク永続レベルで構造的に防止）。残りは `defaultCache`（静的=CacheFirst/SWR、公開ページ=NetworkFirst）。`app/offline/page.tsx`＝認証情報を含まない静的フォールバック。skipWaiting/clientsClaim/navigationPreload 有効。`public/sw.js` は gitignore（ビルド生成物）。**Next.js16のTurbopackと@serwist/next(webpack注入)が衝突するため、本番ビルドのみserwist適用＋`build`を`next build --webpack`に変更（devはTurbopack維持・SWはdev無効）**。middleware matcherに sw.js/manifest.webmanifest/offline 除外、tsconfigに webworker/typings/exclude 追加。検証: webpackビルド成功・sw.js生成・認証バイパス確認・/offline描画・型0。**残: 実機でSW登録/認証NetworkOnly/A→B非漏洩/オフライン/Androidインストールの確認。スコープ外=更新通知UI(ステップ③)・Web Push**
- PWAステップ① manifest＋アイコン＋メタタグ（2026-06-07・本番デプロイ済み、commit e92960c） — スマホ「ホーム画面に追加」でスタンドアロン（アプリ風）起動を可能化。①`app/manifest.ts`（name/short_name、`display:standalone`、theme/background=#fff、ja/business、アイコン3種、**`start_url:/portal`**＝インストール版はポータルダッシュボード起点／未ログインは /portal がクライアント側で /portal/auth へ誘導。commit 24decc3）②アプリアイコンをブランドマーク（logo.svgの幾何学シンボル・フォント非依存）で生成＝`public/icons/icon-192/512.png`(any・角丸)＋`icon-maskable-512.png`(maskable・全面塗り)＋`app/apple-icon.png`(180・iOS)③`app/layout.tsx` に `viewport`(device-width＋theme-color)・`appleWebApp`(capable/title/status-bar)・`applicationName`・旧iOS(<16.4)互換の `apple-mobile-web-app-capable`④生成スクリプト `scripts/gen-pwa-icons.mjs`(sharp)。**iOSはスタンドアロン起動可。Android自動インストールプロンプトとオフライン動作はSW必須＝ステップ②で対応予定**
- マイページ振り分け修正＋LP「無料で始める」導線（2026-06-07・本番デプロイ済み、commit e92960c） — ①`/mypage` を「スーパー管理者のみ /superadmin/companies、一般管理者・メンバーは /portal」に変更（従来は一般管理者が /admin/dashboard に着地。管理画面へはポータルのサイドメニューから遷移可）②LPヒーロー「無料で始める」のリンクを `/contact`→`/signup` に変更（下部CTA「お問い合わせ」は /contact 据え置き）
- スケルトンローディングを実構造に整合（全16ページ）（2026-06-04・本番デプロイ済み、commit 3d987d3） — ローディング時のスケルトンが実際の描画（段組数・カード/セクション数・レイアウト種別）と乖離していた問題を全ページ点検し修正。**ポータル**: dashboard=4象限を誤 `grid-cols-3`→`grid-cols-2`＋KPIバナー/統計整合、guidelines=4セクション構成、visuals=タイトル→タブ＋ガイドライン4枚目追加、strategy=移設済み行動指針カード除去、kpi=進捗バー＋3カード、timeline=廃止した常時投稿フォーム除去→フィルタ/検索行＋投稿カード。**管理**: analytics=サマリ4→3＋最終2列、brand/{guidelines,personality,values,verbal,visuals}=カード数・項目整合、brand/strategy=タイトル＋タブ＋3カード→2カード、company=タイトル除去＋ロゴ＋5項目、members-portal=タイトル除去。**スーパー管理**: companies=ヘッダーのタイトル＋ボタン除去（新規登録は右下FAB）＋先頭列を画像→テキスト。stale なタイトル/タブ要素を整理、型エラー0。**理解度テスト等の未完成分は持ち込まず、別worktree経由でスケルトン16ファイルのみ main に載せて本番デプロイ**
- ビデオラーニング カテゴリー>テーマ階層化（2026-06-08・本番デプロイ済み、commit 64546fa） — 動画を「**カテゴリー（大分類）> テーマ（学習レベル）> 動画**」の2階層で整理。DB: `learning_categories`/`learning_themes` 新設＋`learning_videos.theme_id`（RLS有効ポリシー0／**テーマ削除→動画は theme_id=NULL で生存**=SET NULL、**カテゴリ削除→テーマCASCADE**）。API（service_role）: categories/themes の CRUD＋reorder、`/api/learning/structure`（カテゴリ>テーマ>動画ネスト＋テーマ配下 **video_count 自動算出**、`?published=true`でポータル用=公開のみ＋自分の進捗）。`videos` POST/PATCH に `theme_id` 対応（**既存 `/api/learning/videos` GET 応答形は不変**）。管理 `/admin/learning`＝「動画（カテゴリー>テーマでグルーピング＋未分類）」「カテゴリー・テーマ」の2タブ＋動画ダイアログにカテゴリー→テーマ2段選択。ポータル `/portal/learning`＝階層表示＋テーマ「○本」バッジ、未分類は末尾「その他」。1動画=1テーマ（複数所属は将来）。既存 `learning_videos.category`(text) はレガシー残置（未使用）。視聴トラッキング/進捗/視聴分析(`/admin/analytics/learning`)は不変
- STP分析 Step5 をパーソナリティ診断と同パターンに刷新（2026-06-11・本番デプロイ済み、commit 61c823b） — ①**連携モーダル**: 単純なAlertDialog→項目別チェックボックス＋プレビュー＋上書き確認の `ConnectModal`（パーソナリティ診断と同UI）。3項目（セグメンテーション/ターゲティング/ポジショニング）を個別ON/OFF可、各項目の既存値があれば「⚠ 既存の○○を上書きします」警告→確定時にAlertDialogで再確認。プレフライトGET `/api/tools/stp/connect?sessionId=&companyId=` で既存値有無を判定 ②**ターゲット戦略の概要文 AI生成**: 新API `/api/tools/stp/suggest-target-summary`（メイン+サブ+セグメンテーション+購買決定要因+自社強みを踏まえ Claude が180〜260字で要約）。Step5表示時に未生成なら自動生成、`session_data.targeting.target_summary` に保存、Sparklesアイコン付きカードで表示＋「再生成」リンク ③**末尾アクション共通化**: 「branding.bz への連携」Card＋「最初からやり直す」ghost を `components/shared/ToolConnectActions.tsx` に切り出し、superadmin デザインシステム「サービス画面 > コンポーネント」カタログにも `tool-connect-actions` として登録 ④**連携API のデータ突き合わせ修正**: 旧コードは `brand_personas[0].target ← targeting.target_description`（短文）のみで `companies.target_segments` を更新せず、`/admin/brand/strategy` の「ターゲット概要」「主なターゲット」に反映されなかった。新コードは `brand_personas[0].target ← target_summary || target_description`（AI生成長文を優先）、`companies.target_segments ← buildTargetSegments(targeting, segmentation)`（メイン+サブを `{name, description}` 配列で書き込み、サブの description は segmentation から引き当て）、プレフライト/上書き確認も `companies.target_segments` の既存有無を判定するよう拡張 ⑤**PDF/連携ボタン配置**: フッターの sticky bar に「戻る | PDFをダウンロード」を配置、上方の独立カードに「連携する項目を選ぶ」（パーソナリティ診断と同レイアウト）

- **ブランド理念オントロジー実装（要素ID化＋型付き関係グラフ＋整合性チェック）**（2026-06-09〜10・本番デプロイ済み） — ブランド体系を「自由文/jsonb」から「ID付き要素＋関係グラフ」へ正規化し、AI参照・整合性点検を可能にした。**全段階 dual-run（新テーブル稼働→読取り切替→編集切替→デプロイ→旧列DROP）を厳守**。
  - **理念要素のID化 `philosophy_elements`**: mission/vision/value/action_guideline/**service（事業内容）** を 1行=1要素 のテーブルへ正規化（旧 `brand_guidelines` の mission/vision(text)・values/action_guidelines/business_content(jsonb) を撤去）。表示（card/portal/guidelines/ci-manual）・AI（targets/competitors/quiz設問/brand-data）・編集（`/admin/brand/guidelines` を行差分CRUDへ）・`tools/shared-profile`（読み書き同期）を全て新テーブルへ切替。旧列は退避テーブル `archive_brand_guidelines_*`（RLS有効・ポリシー無し=service_role限定）へバックアップ後 DROP。取得は `lib/brand/philosophy.ts`（`fetchPhilosophy`）に集約
  - **型付き関係グラフ `element_relations`**: 5種（philosophy_element/value_proposition/proof_point/governance_rule/persona）をポリモーフィック端点(kind+id)で結ぶ関係（guides/evidencedBy/promisedTo/communicatedAs/constrainedBy/conflictsWith）。端点存在＋同一company を SECURITY DEFINER トリガで担保（自己参照/重複はDB制約）。superadmin 企業詳細にオーサリングUI、AI草案生成6ルートへ関係要約を注入（`lib/brand/relations.ts`）。テックブリッジに実関係5件を投入し before/after でAI出力反映を実証
  - **整合性チェック**: 決定論（`lib/brand/integrity.ts`）。superadmin 企業詳細のオントロジーカード末尾に表示時自動実行（**読み取り専用・自動修正なし**）。結果は `ProfilingSection` の補足質問生成でも利用。**指摘0件のときは何も描画しない**（`return null`＋ラッパ `empty:hidden`）<br>※ **AI判定は 2026-07-21 に廃止**（`lib/brand/integrity-ai.ts` / `app/api/superadmin/integrity-ai/route.ts` を削除）。governance_rules を Claude が実テキスト評価して修正案を出す機能だったが、結果は表示のみでオントロジーのデータに反映されず（DB書き込みゼロ）運用に使われていなかったため。復活は履歴から戻す<br>※ **「理念から辿れない要素」の findings も 2026-07-21 に廃止**。判定関数は `lib/brand/map-data.ts` の `findUnreachableFromPhilosophy` に残り、カード上部のチップが使う（下記）
- **デザインシステム管理機能（デザイントークンDB管理＋実測ビューア）**（2026-06-11・本番デプロイ済み、commit ee66a4f/f60c701/fde3b26/7dbcf63） — include-bz から移植し、`/superadmin/design-system`（スーパー管理者専用）でサービス全体の色をパレット管理。**①基盤色までDB化**: `design_tokens`（LP用 `--ds-*` ＋ shadcn基盤 `--primary`/`--foreground`/`--border` 等のHSL成分 ＋ アプリ青 `--ds-app-*`、計52トークン）を `getDesignTokensCss()`→`app/layout.tsx` の `<style id="design-tokens">` で :root 注入、`/api/revalidate` でタグ無効化。基盤色を変えると管理/ポータル/ツール全画面が一括追従（seed=現行値の透過コピーで**見た目不変**）。履歴 `design_token_history`＋ロールバック。RLSは superadmin_all＋SELECT公開（LP SSRがanon読み）。**②ハードコード青の全置換**: `blue-500/600/700` の text/bg/border/ring 165件＋recharts/SVG/inlineの青hex 8件を `--ds-app-*` へ（色1:1一致＝blue-600=accent/700=hover/500=soft）。淡色背景 `bg-blue-50` 等・PDF・ブランドカラーデータは据え置き。**③2階層タブ＋実測ビューア**: 上位＝ウェブサイト(LP)/サービス画面(アプリ)の下線型タブ、下位＝カラーパレット/タイポ/スペーシング/コンポーネント/レイアウト/レスポンシブ/ドキュメントの7タブ。タイポ等は対象ページ（website=公開LP群／service=管理ダッシュボード等）を不可視iframeで**実測**（ハードコードの転記表を持たない）。コンポーネントは実体描画＋使用色をトークン逆引き。**④ドキュメントタブ（design.md）**: 自動サマリー（DBトークン/実測タイポ・スペーシング/コンポーネント/@media）＋手書きメモ（`design_docs` テーブル・scope別・RLS superadmin）を結合し**コピー/.mdダウンロード**。編集UIは hex/rgba/HSL成分のマルチフォーマット対応（`hsl-color.ts` で双方向変換）。DB migration: 20260611130000/140000/150000。残: 淡色背景の青・gray系623件のトークン化は将来
- **モバイルUX基準 v1.0 策定＋全画面サイジング是正（バッチ進行中）**（2026-06-16・本番デプロイ済み） — HIG(44pt)/Material(48dp)/WCAG AA(4.5:1)/iOS入力16px を `CLAUDE.md`「モバイルUX基準（確定版v1.0）」に恒久化（タップ44px/入力16px/コントラスト4.5:1/常用12px未満廃止/見出し二段階）。是正バッチ: ①フォーム系（ラベル・見出し`text-xs→text-sm`／入力`h-10→h-11`）`2563cba` ②検索入力`h-8 text-xs→h-11 16px`・フィルタ/期間ピル`text-xs→text-sm`・FABラベル/アイコン拡大`ff9cae7` ③FAB高さ`h-12→h-14`（fab.tsx・浮遊ボタンの例外XL）`4d8a179` ④§6 `--muted-foreground 45.1%→40%`（globals.css・全画面の薄グレー可読性）＋基準恒久化`235a48f` ⑤§3 タップ領域44px化＝いいね/コメント`min-h-11`(横並び維持・glyph20px)／…メニュー・コメント送信・KPI編集削除・目標編集`size-7/8/9→size-11`／サイドバー項目`h-10→h-11`／ヘッダーbell・トグル`size-10→size-11`／コメント入力`h-9→h-11`(16px)／画像削除`size-8→size-10` `f7b35dd`。**glyphは20-24px維持しヒット領域(padding/min-h)で44px確保**。残: batch3(メタ12px未満廃止)・batch4(カード/ダイアログtitle16-18px)・phase2(認証/名刺/管理)
- **Web Push 通知 ブロック時の再許可案内UX**（2026-06-16・本番デプロイ済み、commit 4268e68） — 一度「許可しない」を選ぶと `Notification.requestPermission()` が再ダイアログを出さず行き止まりだった問題を解消。`components/pwa/PushToggle` が `permission==='denied'` を検知し、iPhone/PC それぞれの設定からの再許可手順を画面内に案内（旧・赤エラーの置換）。default（ダイアログ閉じ）と denied を区別
- **管理サイドバー再編＋メニュー整理**（2026-06-24・本番デプロイ済み、commit 827a9a6/33e65a6） — ①「ブランド基本情報」→「**基本情報**」改称（サイドバー/動的タイトル/レイアウト/パンくず4箇所統一）しユーザーメニュー（アバターのドロップダウン）内へ移動 ②「アカウント管理」→「**アカウント**」に改称しユーザーメニューへ移動 ③ダッシュボードのタブで「タイムライン分析」が `timeline_enabled=false` 企業に出ない不具合を修正（brand-score と揃えて常時表示）④ラーニングの「視聴分析」タブを**ダッシュボードのタブへ移設**（新ルート `/admin/analytics/learning`）⑤サイドバーに**「構築」グループ**（STP分析/ペルソナビルダー/ブランドカラー定義＝各ツールの `/tools/*/app` へ）と**「浸透」グループ**（サーベイ管理/理解度テスト/ラーニング）を新設＝3レイヤー構造に整合 ⑥業種マスタに大分類「**コンサルティング**」追加（中分類: 経営・戦略/人事・組織/IT・DX/財務・会計/ブランド・マーケティング/その他）⑦行動指針の説明文を改行可（AutoResizeTextarea）＋D&D並べ替え対応
- **ペルソナビルダー ↔ 管理画面ペルソナの呼応（5ステップ維持版）**（2026-06-25・Stage1 commit 022164d は push済／Stage2'＋Step5レイアウトは実装済み・未コミット） — Persona Builder ツールの出力構造を管理画面 `/admin/brand/strategy` のペルソナ入力に揃えた。**Stage1**: GoalsData の「課題・悩み(challenges)」を「課題・ペインポイント(pain_points)」1欄に統合（管理画面が1欄のため。旧challengesは normalize で pain_points へ移送＝後方互換）、「主な目標(primary_goals)」を「ニーズ」表記（管理画面 needs と一致）。suggest-goals/suggest-journey の参照も pain_points に一本化。**Stage2'**: Step2に「説明(description)」欄を追加しAI生成（1〜2文の状況説明）→ description列へ（**copyAIが personaBlock の `状況:` として読む生きた入力**＝従来の「職業・規模」自動連結より太る）。connect/persona-mapping の description写像を「入力値優先・空なら連結フォールバック」に。Tier2（性別・役職・勤務先規模・媒体・性格特性・購買動機）は「詳細設定」アコーディオンに退避。Step2/Step3/Step5を管理画面の項目順（名称→年齢層・職業→説明→ニーズ→課題・ペインポイント→意思決定要因→購買障壁→ブランドへの期待）に。Step5は色分けタグの2カラム要約をやめ管理画面と同じ縦一列の読み取りビューに作り替え。**方針判断**: 当初「案3＝1枚統合カード（必然的に4ステップ）」で着手したが、北川さんが「ステップを減らしたくない」→**5ステップ維持・統合せず**に確定（統合カード Step2Persona.tsx は破棄、Step2/3は別ステップのまま管理画面レイアウトに揃える）。**追加（2026-06-26）**: ①Step2の「詳細設定」アコーディオンを廃し Tier2 を常時表示に ②Step5に **Step4Journey を `readOnly` で読み取り埋め込み**（見出し/説明/ペルソナ一覧カード/編集UI/フッターを隠した実ビュー＝感情カーブ＋タッチポイント候補プール）③**PDF出力にジャーニー設計を反映**（`PersonaPdfDocument`/export route）④連携ダイアログに **「ジャーニー設計は連携対象外＝branding.bz未反映・PDFのみ反映」** の注記。⑤**ポータル「接し方」**のペルソナ表示を改善（`PersonaCarousel`＝2.5枚スライダー／顔アイコン表示／`brand_expectations` 表示／課題チップ色をビルダーと統一(orange)＋ラベル「課題・ペインポイント」／ニーズ・課題は3件＋「もっと見る」展開アニメ／年齢層・職業を改行＋`min-h`でニーズ位置揃え／職業フォールバック説明の重複抑制）。**判断メモ**: セグメント説明文をペルソナ「説明」欄へ転化する案は、セグメント=集団の括り／説明=個人の背景で性質が違うため**不採用**。**残**: 実機E2E（使い捨て企業でconnect→管理画面反映：説明＝入力文章が入る／課題・ペイン統合が効く）。
- **同業者対策：利用規約に競合排除条項＋運用ポリシー＋テストデータ整理**（2026-06-24・本番デプロイ済み、commit 7d2df63／DB削除済み） — 同業者（ブランディング・デザイン関連事業者）の利用を防ぐ。①利用規約 `/terms` に「**第4条（同業者の利用制限）**」新設（第3条 利用登録の不承認事由・第12条 登録抹消事由にも該当を追記、条番号繰り下げ・最終更新日更新）②運用ルールを `docs/competitor-screening-policy.md` に策定（審査基準クロ/グレー/シロ・北川一次審査1営業日・**ブランディング系は一律クロ**・却下文面・遡及審査手順）③**既存12社を遡及棚卸し**＝実在の外部登録に同業者なし（branding系3社は example.com のデモ/シード、ID INC.は運営）。要確認は atelier Kiitos（業種未確認）④**テスト3社をDB削除**（テスト株式会社/株式会社あいうえお/トヨタファイナンス＝著名社名を個人gmailで登録）＋auth ユーザー4件。CASCADE/NO ACTION のFK構造を確認しアトミックなトランザクションで削除（CTD＝北川さんのdots.bz、atelier Kiitos は残置）。**残: ~~承認制ゲート~~ ✅2026-06-30実装済（`8449c72`・§開発状態「2026-06-30 リリース」参照＝新規owner登録の superadmin 全件承認制＋競合ドメイン一致で⚠警告）／AI同業判定の実装は別タスク（未着手）**

- **ブランド体系の構築度スコア（決定論・非保存）＋到達判定の根を M/V/V 常時に統一**（2026-07-21・本番デプロイ済み、commit `09a5ab2`/`d31ce29`） — 「構築完了/構築中」の二値バッジを **「構築度 N（バンド）」** に置き換え、内訳と改善導線まで出す。**①スコア（`lib/brand/build-score.ts`・新規）**: 4軸＝要素の充足30／接続性30（未接続率15＋理念からの到達率12＋一枚岩3）／裏づけ25／ルールの質15、＋未来設計ボーナス+5（**未実施でも減点しない**）。バンドは〜40構築中／〜70基盤あり／〜90充実／90超構築完了。**配点・しきい値は WEIGHTS 定数に集約**して調整可。**AI不使用・DB書き込みなし・表示時に算出**（実証進捗と同じ原則）。接続性・裏づけは既存の共有関数（`buildBrandMapGraph`／`findUnreachableFromPhilosophy`／`backing-targets`）で導出＝チップ・integrity と数字が構造的にズレない。**②UI**: バッジクリックで内訳ポップオーバー（4軸ミニバー＋「何をすると上がるか」hint＋接続性→Step4／裏づけ→Step1／ルール→Step2の「直しに行く」導線、ボーナスは別行で控えめ）。**「構造的完成度であってブランドの良し悪しではない」旨を注記**。企業一覧にも構築度列（会社ごとにクエリせず7テーブルを全社一括取得しメモリ集計・0点は「未着手」）。**③採点の欠陥を実データ検証で1件検出・修正**: 理念が1件も無い会社は到達判定がスキップされ「到達12点」が無条件に付いていた（2要素の会社が14点）→ `hasRoots` を入力に追加し根なしは到達0点＋専用hintへ（MEGUTAMA 14→2）。**④到達判定の根を M/V/V 常時に**（`d31ce29`）: 旧仕様は mission→vision→value の優先順位フォールバックで、ミッションがある会社ではビジョン/バリューが「理念に届かない」側に落ちる直感に反する挙動だった。**共有関数 `findUnreachableFromPhilosophy` 1本の修正でチップと構築度が同時に揃う**ことを確認。ID INC. 実測（同一データで根定義だけ切替）＝理念に届かないチップ 5→2件・接続性 20→21/30。**⑤実データ**: ID INC. 85充実／リィツ76充実／テックブリッジ51基盤あり(+3)／要素ゼロ4社は0・未着手。ユニット（`build-score.test.ts`）で空企業・満点・裏づけ欠落・未来設計±・島減点・バンド境界・根定義を固定
- **オントロジーの構造是正（語彙・意味制約・裏づけ一本化・出所構造化）**（2026-07-21・実装済み／DBマイグレーション3本適用済み） — 「オントロジーとして意味があるか」の忖度なし見直しで見つかった構造問題を一括是正した。**①語彙の整理**: 定義10種のうち実使用3種だった関係語彙を実態に合わせた。communicatedAs は廃止（現行の要素6種に「表現物」にあたる種が無くレンジを定義できない。既存0行・UI/AI/DBすべてで作成不可に）。**未来設計4種（aspiresTo/requires/toBeEvidencedBy/verifies）は読み取り側だけあって作成手段が無かった**（KIND_ORDER に獲得目標が無くステータス過去記録の「端点に選べるよう拡張」は実装漏れ）→ 関係フォームに獲得目標を追加し実機で verifies 作成→削除を確認。promisedTo/conflictsWith はスキャンプロンプトに明示的な検討指示を追加＋「約束されていないペルソナ」info チェック新設（integrity.ts）。**②意味制約（ドメイン/レンジ）**: (relation_type, source_kind, target_kind) の許可組をDBトリガ `validate_element_relation_semantics`（20260721163054）で強制。コード側の正は `elements-catalog.ts` の `RELATION_RULES`（トリガと同内容を保つ契約・`relation-rules.test.ts` で回帰）。関係フォームは種別を選ぶと起点/対象セレクトが許可種別だけに絞られる。validateCandidates も同基準で候補を破棄。**あわせて relation-scan の実バグ2件修正**＝プロンプトが「6種のみ」と言いつつ全10種を列挙し4種の説明が undefined／AIが aspiresTo 等を提案し得た（当日の焦点スキャンで実際に混入を確認）。**③裏づけの一本化**: proof_points.value_proposition_id（FK）と evidencedBy 辺の二重表現を辺に統一（20260721163027 でFK3行→辺移行・FK全null化）。ProofPointsSection の裏づけ対象セレクトはUX不変のまま永続化先を辺に変更（syncBacking・関係グラフ側で手作りした他の辺は温存）。読み側は従来から union 済みのため無変更で動く。**FK列は残置＝コードデプロイ後にDROP予定**。**④出所の構造化**: note の「AI提案:」文字列ハックを廃止し、source('manual'/'ai_scan')・ai_confidence・created_by 列を新設（20260721163009・36行バックフィル済み）。一覧に「AI提案」バッジ表示。**検証**: 全46行がトリガ適合（BEFORE UPDATE 全行通過）・無効組/communicatedAs の拒否をSQLで実証・tsc/build/ユニット全pass・テックブリッジで作成→削除ロールバック・リィツの裏づけ3件が辺から正常表示・ID INC. でバッジ表示確認。**⑤残（バックログ）**: philosophy_elements の service（事業内容・20行）分離は影響範囲が製品全面（表示/AI/ツール同期）に及ぶため未実施＝要計画。FK列DROP・deprecated読み替え（map-data の proofFks 引数等）の掃除もデプロイ後
- **オントロジーカードの引き算＋「繋がっていない」を1か所に集約**（2026-07-21・実装済み） — 点検結果が Step5 の下に数千px積み上がり「補足質問の一部」に見えていた状態を解消した。①**AI判定機能を削除**＝`lib/brand/integrity-ai.ts` と `app/api/superadmin/integrity-ai/route.ts` を削除、`IntegrityCheckSection` から実行ボタン・結果表示・修正案コピーを撤去。**削除の根拠は「DB書き込みが1件も無い（insert/update/upsert/delete ゼロ）＝オントロジーのデータに一切影響しない」ことをコードで確認**②**「理念に届かない N件」チップを新設**（未接続チップと提供価値未登録チップの間）＝到達可能性の判定を `lib/brand/map-data.ts` の **`findUnreachableFromPhilosophy` に切り出して共有**し、`integrity.ts` のインライン実装を廃止。チップは「線が1本も無いもの＝未接続」を除いた残り（＝島）だけを出すので**2つのチップの件数が重ならない**（ID INC. 実測: 未接続13＝理念6+表現ルール4+ペルソナ3／島15／重複0）③参考(info)の「理念から辿れない要素」26件を廃止（チップが同じ情報＋クリックで該当ステップへ飛ぶ導線を持つため）④**指摘0件のときは点検セクションごと非表示**（「オントロジー構築完了🎉」と緑ボックスが二重になっていた）⑤補足質問が0件かつ保留0件のときのメッセージを非表示（保留がある場合は呼び戻す導線があるので残す）⑥「編集する」ヘッダのパディングを16pxに統一、「編集する」と「この体系で、言葉はどう変わる？」の上下を入れ替え。**注意した点**: 25−13＝12 は誤り（25はペルソナ除外・13は含むため二重に引く）。実データで突き合わせて15と確定した

---

## 4. 残タスク

### 🆕 目標3層化の画面確認（2026-10-27 その15）

- [ ] テックブリッジのアカウント（佐藤＝一般、藤堂＝管理者・ブランド推進チームのリーダー）でログインし、`/portal/kpi` のわたしタブのつながり表示・チームタブでのリーダーの目標追加／編集・一般メンバーに編集ボタンが出ないことを確認（DB・API・RLS は確認済み。ID INC. での表示は確認済み）
- [ ] 年度（会社）と半期（チーム・個人）を同時に運用する場合の期間設定画面（今は期間1つの前提の UI のまま。DB は種類ごとに「今の期間」を持てる）
- [x] チーム KPI の画面（その16 で実装）
- [x] テックブリッジの管理者（藤堂＝リーダー）での画面確認（その18）
- [ ] テックブリッジの一般メンバー（佐藤）での画面確認（編集ボタンが出ないこと・わたしタブのつながり）

### 🆕 PWA・高速化の実機確認（2026-10-27）

- [ ] **実機（北川さん）**: ホーム画面に追加した iPhone/iPad で、引っ張り更新の動き・引いたときに白い空白が出ないこと（iOS 16+）・各画面を再読込したときに前回の内容がすぐ出ること
- [ ] サイドメニューの社名がページ移動時に切れる件の**原因は未特定**（手元では再現せず。防御策 `ac40082` のみ）。再発したら移動元・移動先のページを記録する


### 🆕 月次セキュリティ点検（定期タスク・2026-10-22 登録）

- 定期タスク `branding-monthly-security-check`（【毎月1日】branding-bz 月次セキュリティ点検）。毎月1日 09:30（JST）・初回 2026-11-01。定義は `~/.claude/scheduled-tasks/branding-monthly-security-check/SKILL.md`（ritz-medical の `ritz-monthly-security-check` が雛形）
- 読み取りのみ（コード・依存・DB・設定は変更しない）。点検は npm audit --omit=dev／主要ライブラリの版と next のアドバイザリ／Supabase の advisors・true ポリシー・Storage ポリシー・孤児ユーザー・Auth 設定（Management API の GET）／service_role を使う API の認可・server-only・Vercel の CRON_SECRET と BRAND_ONTOLOGY_API_SECRET の有無
- 報告は「今すぐ直す／次回直す／記録のみ」の3段＋前回との差分。末尾の記録用ブロックをこの節に貼る（タスク自体はファイルに書き込まない）
- 基準値は 2026-10-22 の対策後（disable_signup=true・password_min_length=6・HIBP=true・qual/with_check=true の既知ポリシー10件・public バケット4つ・npm audit critical 0 / high 13 / moderate 6）
- アプリが起動しているときだけ動く（閉じていれば次回起動時に実行）。Bypass permissions モードで保存

**記録**
- （初回 2026-11-01 の結果をここに貼る）

### 🆕 セキュリティ強化の残り（指示書A・2026-10-22）

- [ ] **画面での確認（北川さん・ログインが要る）**: 管理画面のメンバー追加／招待リンクからの登録／ロゴ・コンセプト画像のアップロードと削除／ポータルのプロフィール写真の変更／タイムラインの画像付き投稿と削除／管理画面のアクセス解析・ブランドスコア／ポータルのサーベイのバナー／メール登録済みの人が初めて Google でログインできるか（disable_signup で止まらないか）
- [x] ~~**🔴5 他社のデータを読める・書ける API**（A-0 報告 §1-1）: brand-score/schedule・brand-score/snapshots POST/DELETE・analytics/outer-score・tools/shared-profile・tools/*/sessions 系・tools/colors/{chat,link,generate}・personality/diagnose・tools/*/export/pdf・brand-score/surveys/[id]/respond。outer-score の company_id と respond の profileId は名刺ページに出ているので、誰でも再現できる~~ ✅ `791f765`（main へマージ済み・本番反映）。未ログインで 401 をローカルの本番ビルドで確認。**他社 ID で 403 になることの確認は、2社のテストユーザーでのログインが必要（北川さん）**
- [x] ~~**🔴6 tools/*/sessions POST の `isNewUser`**: 未ログインで任意のメールアドレスの確認済みユーザーを作れる。画面からはもう使っていないので削除してよい~~ ✅ 削除（`791f765`）
- [ ] **🔴7 profiles の全件公開**（email・phone を含む・名刺非公開の人も）と companies の全列公開。名刺・ブランドページの取得方法を変える必要あり → 2026-10-22 その2: profiles は anon を `card_enabled = true` の行だけにする migration を本番適用済み（2026-10-22。現在は30件すべて card_enabled なので件数は変わらない）。companies・brand_* は公開範囲の判断待ち
- [x] ~~**🔴8 next 16.1.6 → 16.4.2 以上**（critical）。eslint-config-next も同じ版に~~ ✅ `17dfe4c`（ブランチ上）
- [ ] document-request が、呼び出した人が指定したアドレスへ `noreply@branding.bz` からメールを送る（踏み台）。contact・signup 系・suggest-*（未ログインで LLM）もレート制限なし
- [x] ~~cron/brand-score-snapshot は `CRON_SECRET` が未設定だと誰でも実行できる（Vercel の env を要確認）~~ ✅ コードは閉じる側に（`15a62dd`）。2026-10-22 に Vercel Production へ `CRON_SECRET`（ランダム64桁・値はどこにも控えていない）を追加し、main（`ef41c4d`）を本番再デプロイ。本番で鍵なし・誤った鍵とも 401 を確認（main のコードでも CRON_SECRET があれば照合する）。翌 AM 3:00（JST）の cron 実行を Vercel のログで要確認
- [x] ~~`lib/supabase-admin.ts` に `import 'server-only'`~~ ✅ `81f9ec5`
- [ ] カスタム SMTP がない（`rate_limit_email_sent=2`・1時間2通）。uri_allow_list に本番の `localhost:3000`（→ 2026-10-27 その10で `http://localhost:3004/**` に置換済み。SMTP は未）（→ 2026-10-27 その12: 影響は実質パスワード再設定だけと判明・優先度は中。Resend は導入済みなので Supabase の SMTP 設定に Resend の値を入れるだけ）
- [ ] **北川さんの判断待ち**: 公開 API の対策（レート制限か Turnstile か）／tools の未ログイン登録を残すか／公開ブランドページで anon に見せる範囲／password_min_length（現在6）を上げるか


### 🆕 Supabase security advisor 対応（**本番DB適用済み・push済み**・2026-09-23）

- [x] ~~**`rls_disabled_in_public`（ERROR）：9/14 の退避表4つ**~~ ✅ RLS 有効化＋anon / authenticated から revoke。**9日間公開 API から読み書きできた**（下書き2本の本文を含む）。**アクセスの有無はログの保持期間外で確認できない**
- [ ] **残りの確認（2026-10-22 に北川さんの指示で main へマージ済み・本番 green。本番で未ログイン時に outer-score / shared-profile / schedule / cron が 401 を確認）**: ~~①Vercel Production に `CRON_SECRET` を追加~~ ✅ 済 ②2社のテストユーザーで他社 ID → 403 を確認 ③画面確認（構築ツールの開始・途中保存・PDF・本体連携／ブランドスコアの記録・削除・スケジュール／ポータルのサーベイ回答・スコア表示）~~④main へマージ~~ ✅ 済 ~~⑤migration `20261022150000` の本番適用~~ ✅ 済（2026-10-22）
- [x] ~~**再発防止**~~ ✅ CLAUDE.md の DB変更ルール（「破壊的変更は事前バックアップ」の直下）に「退避テーブルは作成と同じSQLで RLS 有効化・revoke まで行う」を追記
- [x] ~~**SECURITY DEFINER 関数5つが anon から実行できた**~~ ✅ 下表。5つとも PUBLIC / anon / authenticated の EXECUTE を外した
- [x] ~~**`function_search_path_mutable`：`validate_element_relation_semantics`**~~ ✅ `public, pg_temp` に固定
- [x] ~~**漏洩パスワード検出**~~ ✅ Cowork がダッシュボードで有効化（advisor から消えたことを確認済み）
- [ ] **退避表4つは残す**（9/14 の決定どおり）。04_restore の元データなので、§7/§8 の修正を戻さないと確定したら DROP してよい（判断は北川さん）
- [x] ~~**`element_relations` は anon が全社分を読める**~~ ✅ 2026-09-23 その2。自社の管理者・メンバーのみに。関係グラフの注入（デモ4行・自社25行）・整合性チェック・AI草案（デモで6件）を service_role で実行して従来どおり動くことを確認。⚠️ **ブラウザでの画面確認はできていない**（プレビューがログアウト状態で、パスワード入力は Claude がしない）。3機能とも superadmin 画面の機能で、ブラウザからの読み取りは SQL でロールを模擬して確認済み
- [ ] **提案のみ（未実装）：`dee_fill_snapshot` は security invoker にできる**＝`desired_evidence` を読むだけで、評価を INSERT するのは superadmin（全件読めるポリシーあり）か service_role。**trg_* 3つと `bump_de_evidence_version` は invoker にできない**＝会社の管理者が `element_relations` を追加したときにも発火するが、管理者は `desired_evidence` を UPDATE できない（superadmin のみ）ので DEFINER が要る

| 関数 | 何をするか | どこから呼ばれるか | anon から実行されると | 対応 |
|---|---|---|---|---|
| `bump_de_evidence_version(uuid[])` | 渡した ID の `desired_evidence.evidence_updated_at` を now() にする | trg_* 3つの中から PERFORM のみ（アプリの `.rpc()` は0件） | **問題あり**。入力を検証せず会社を問わず更新する。ID は anon が読める `element_relations` の target_id から集まるので、未ログインで全社の評価を「要再評価」に見せかけられた（実データは証拠1件・最終更新 7/21 で、不審な更新は無し） | revoke |
| `dee_fill_snapshot()` | 評価行に `rule_hash` と `evidence_version_at_eval` を付与 | `desired_evidence_evaluations` の BEFORE INSERT トリガ | returns trigger なので直接呼ぶとエラーで終わるだけ。実害なし | revoke（invoker 化は提案のみ） |
| `trg_pp_bump()` | proof_points 更新時に、検証先の証拠を bump | `proof_points` の AFTER UPDATE トリガ | 同上 | revoke |
| `trg_ppm_bump()` | 計測値の増減時に、検証先の証拠を bump | `proof_point_measurements` の AFTER I/U/D トリガ | 同上 | revoke |
| `trg_verifies_bump()` | verifies 関係の追加・削除時に、対象の証拠を bump | `element_relations` の AFTER I/D トリガ | 同上 | revoke |
| `is_current_user_superadmin()`（参考） | 本人が superadmin かを返す（引数なし・`auth.uid()` のみ） | **10ポリシー**（admin_users／companies／element_relations／philosophy_elements／copy_* 5表／blocked_competitor_domains） | anon の EXECUTE は 6/08 に外し済み | **authenticated を残す**（外すとポリシー評価が権限エラーになる） |

**トリガが止まらない根拠**：EXECUTE 権限を確認するのは CREATE TRIGGER の時だけで、発火時には確認しない。trg_* から呼ぶ `bump_de_evidence_version` も DEFINER の中（所有者 postgres の権限）で通る。適用前に一時オブジェクトで同じ構成を作り、authenticated の INSERT から「権限を外した DEFINER トリガ → 権限を外した DEFINER 関数」まで更新が通ることを確認した（ROLLBACK 済み）。

### 🆕 RLS の `USING (true)` 棚卸し（**未対応・一覧のみ**・2026-09-23 その2）

**🚨 最優先：ログインしていれば誰でも他社データを書き換えられる**（SELECT ではなく書き込み側）。セルフサインアップでも auth ユーザーはできるので、「ログイン済み＝信頼できる」は成り立たない。

| 表 | 誰でもできること | 行数 | 対応案 |
|---|---|---|---|
| `companies` | INSERT・**DELETE**（`auth_write_*`） | 14 | 削除は superadmin のみ。作成はサインアップ API（service_role）経由なので authenticated の INSERT は不要のはず |
| `profiles` | INSERT・UPDATE・**DELETE** | 28 | 本人と自社管理者のみ |
| `news` | INSERT・UPDATE・**DELETE**（公開サイトのニュース） | 12 | superadmin のみ（または service_role のみ） |
| `value_propositions` | 全社分の SELECT・INSERT・UPDATE・DELETE（`auth_all`） | 15 | 読みは自社メンバー、書きは自社管理者 |

**`USING (true)` の SELECT が付いている17表**

| 区分 | 表 | 使われ方 | 絞り方の案 |
|---|---|---|---|
| 公開が正しい | `design_tokens`（51行） | 会社列なし。全体のデザインシステム。`lib/design-tokens.ts` が anon で読む | そのまま |
| 公開が正しいが条件が足りない | `news`（12行） | 公開ページは service_role ＋ `is_published` で読むが、**anon ポリシーは下書き2本も返す** | `using (is_published)` |
| 公開経路で使用・範囲を絞るべき | `profiles`（28行・anon） | `/card/[slug]` が anon で `slug` ＋ `card_enabled` 指定で読む。ポリシーは全員の全カラム | `card_enabled = true` の行だけ |
| 同上 | `companies`（14行・anon） | 名刺ページが `companies(*)` で結合。**全社の全カラム**（プラン・承認状態など）が anon に見える | 名刺を公開している会社だけ＋必要カラムはビューで |
| 同上 | `brand_guidelines`（6）・`brand_visuals`（5）・`philosophy_elements`（73） | 名刺ページが anon で会社単位に読む | 名刺を公開している会社の行だけ |
| 本来は会社単位 | `timeline_posts`（59）・`timeline_comments`（7）・`timeline_likes`（81） | ポータル・管理画面のみ（ログイン後）。**ロールが PUBLIC なので anon でも全社の投稿が読める** | 自社メンバーのみ |
| 同上 | `value_propositions`（15） | ポータル・管理画面（ブラウザ）と service_role の lib | 上の書き込み表と合わせて |
| 同上 | `brand_survey_responses`（**11,949行**） | API（inner-score 等）。ログインユーザーなら全社のサーベイ回答が読める | 自社管理者のみ（回答者本人の扱いは要検討） |
| 同上 | `survey_participants`（11） | ポータル（ブラウザ）と API | 本人＋自社管理者 |
| 同上 | `brand_micro_feedbacks`（58） | 管理画面のブランドスコア（ブラウザ）と API | 自社管理者のみ |
| 同上 | `card_views`（249）・`card_events`（79）・`brand_page_views`（3,559） | 管理画面の分析（ブラウザ）と API | 自社管理者のみ |

- [x] 上の書き込み4表を塞ぐ（最優先）→ 2026-10-06 その6 で対応（`20261006150000_rls_lock_write_four_tables`・本番適用済み）。`companies_update_superadmin_or_own_admin` も authenticated に変更済み（下の7ポリシーのうち1つ）
- [ ] 会社単位にすべき9グループを塞ぐ（ブラウザから直接読んでいる画面があるので、画面ごとに読めることを確認しながら）→ 2026-10-06 その8 で `timeline_posts` / `timeline_comments` / `timeline_likes` / `brand_survey_responses` は対応済み。残りは `value_propositions`（その6で対応済み）以外の `survey_participants`・`brand_micro_feedbacks`・`card_views`・`card_events`・`brand_page_views`
- [x] ~~🚨 **会社単位の残り5表は読み取りだけでなく書き込みも全開**（2026-10-06 に本番のポリシーで確認）: `survey_participants`・`brand_micro_feedbacks`・`card_views`・`card_events`・`brand_page_views` は、ログインしていれば全社分の SELECT・UPDATE・DELETE が可能（`USING (true)`）、INSERT は未ログインでも可。次に塞ぐ最優先~~ ✅ 2026-10-22 対応（`20261022120000_security_close_invite_storage_analytics`・本番適用済み。§3 の 2026-10-22 の項）
- [x] ~~名刺ページ用の5表は「名刺を公開している会社・行だけ」に絞る~~ → 2026-11-05 その31 で4表の anon SELECT を廃止。`profiles` は未対応
- [ ] **同じ形の潜在バグが7ポリシー**＝PUBLIC 向けのまま `is_current_user_superadmin()` を呼ぶ（`companies_update_superadmin_or_own_admin`／`philosophy_elements_superadmin_all`／`copy_*` 5表）。いまは `USING (true)` の公開 SELECT が OR で先に通るか anon が触らないため表に出ていないだけで、公開 SELECT を外すと anon の読み取りが権限エラーになる。塞ぐときに一緒に authenticated へ

### 🆕 公開サイトの文言修正 GPTレビュー §1〜§9（**§1〜§8 本番反映済み**・2026-09-14 その4）

**完了（本番反映済み）** — 関連コミット `9e15639` `682f959` `26dc75e` `6c65fa3` `6fec760` `5ee2462` `df84ef8` `7e50f77` `3a99492` `f8e1750` `cd25bbf` `57cf6f1` `6b556d5` `3e47a22` `9cd9936`

- [x] ~~**§1 利用条件・料金の整合性**~~ ✅ 「登録前でも試せる」を削除、無料範囲と Standard 以上の条件を明記、カラー調整は5ターン、1人あたり単価を訂正、コンサル費用比較を削除、Premium の CTA、スコアの対応プラン。営業資料も v8 に差し替え
- [x] ~~**§2 トップページと /features の冒頭**~~ ✅ ヒーロー3文、3つの柱の導入、計測帯の見出し、導入ステップ、副CTA、出典が確認できない引用ブロックの差し替え
- [x] ~~**§3 /features 本文6箇所**~~ ✅
- [x] ~~**§4 /inner-branding**~~ ✅ ヒーロー・つまずき・FAQ・計測の説明・専門用語
- [x] ~~**§5 ツール4ページ**~~ ✅ コントラスト表記、出力形式、診断の言い方、実装に無い「画像保存」の削除、CSS は「コピー」に訂正
- [x] ~~**§6 フッター・パスワード条件・/faq・/contact・指標名・Good Action投稿／タイムライン・ログイン後画面の呼び名・つくる／作る**~~ ✅
- [x] ~~**ヘッダーの折り返し（スマホ幅・中央ナビ）**~~ ✅
- [x] ~~**§7 ニュース12記事のうち10記事**~~ ✅ Supabase `news`・Cowork 側で実行済み。SQL は `scripts/news-fix-260914/`
- [x] ~~**§8 用語集8語**~~ ✅ Supabase `wiki_terms`・Cowork 側で実行済み。SQL は `scripts/wiki-fix-260914/`

**決定済み（作業不要）**

- ニュース下書き2本（`video-learning-categories` / `web-push-notifications`）は**非公開のまま維持**。公開しない
- SQL の2フォルダ（`scripts/news-fix-260914/` と `scripts/wiki-fix-260914/`）は**記録として保存し commit・push**（2026-09-14 その4 のコミット）
- Supabase の退避表4つ（`news_backup_260914` / `news_after_260914` / `wiki_backup_260914` / `wiki_after_260914`）は**維持する。削除しない**
  - ⚠️ **2026-09-23 追記**：4つとも RLS 無効・anon / authenticated に全権限（SELECT〜TRUNCATE）が付いたまま9日間公開 API から読み書きできる状態だった（advisor `rls_disabled_in_public` ERROR）。migration `20260923050331_enable_rls_on_260914_backup_tables` で RLS 有効化＋`revoke all from anon, authenticated`（ポリシー無し＝service_role のみ）。行数は news 10/10・wiki 8/8 で変化なし。`news_backup_260914` には**非公開の下書き2本の本文**も入っている。直近24時間の API ログにこの4表へのアクセスは無し（それ以前はログ保持外で未確認）。**削除候補**：04_restore の元データなので、§7/§8 の修正を戻さないと確定した時点で DROP してよい（DROP は北川さんの判断）
- **§9（利用規約・プライバシーポリシー）は論点整理まで完了**。条文は一切変更していない。法務・事業判断と、その後の本番反映は別の工程
- **スコープ外（開始しない）**：用語集280語の全文校正／文節区切り「|」の追加（カード本文で打ち止め）／`/signup` 320px のパスワード条件の語中改行／営業資料 p10 の「30〜100万円」（カテゴリ比較表として維持）／ツール4ページの FAQPage schema 削除（FAQ リッチリザルトは 2026-05-07 に表示終了済みだが無害なため放置）

**未完了**

- [ ] **実機確認：AccessibilityBadge の表示（§5補-5）** — ラベルを「AA準拠」→「AA基準（明背景）」に変更済み。崩れの有無が未確認。ログインが必要（Cowork 側からは確認不可）
- [ ] **実機確認：`/portal/auth/select` の「branding.bz プラットフォーム」カードの表示幅（§6 6-9）** — 同上
  - ※確認はデモ企業「株式会社テックブリッジ」に限る。**本番の実ユーザーのセッションは開かない**
- [ ] **`scripts/wiki-seed/terms.json` の同期** — `wiki_terms` は8語を修正済みだが terms.json は未同期。別セッションの未コミット変更（+468/−326行・最終更新 2026-08-19）があるため保留中。手順と13箇所の変更前後は `scripts/wiki-fix-260914/TERMS-JSON-SYNC.md`。**★同期が完了するまで、古い terms.json からの再シードを行わないこと（今回の修正が消える）**
- [ ] **Aaker 第5軸の訳語（監修担当へ引き継ぎ済み・未着手）** — 用語集「堅牢さ」／`archetypes.ts`「逞しさ」／ツール表示2箇所（`app/tools/personality/page.tsx:13`、`Step1BasicInfo.tsx:47`）「素朴」の3つが食い違う。Ruggedness は「たくましさ・タフさ」の意。**表記統一ではなく意味の照合が先**。診断の質問・AIへの指示・結果表示が何を評価しているかを確認したうえで訳語と診断内容を揃える。既存データやスコアの意味を名称変更だけで変えない
- [ ] **用語集の公開反映の確認** — `app/(site)/wiki/[slug]/page.tsx` は `revalidate = 3600` のため、DB 更新から最大1時間は旧内容が表示される。反映後に `/wiki/nps` などで新しい文面になっていることを確認する
- [ ] **判断：導入企業の声を実在の声に差し替えるか** — §2 で引用の体裁と人物属性を外し、活用説明に変更済み
- [ ] **判断：別セッションの未コミット変更が 2026-08-19 から放置** — `scripts/wiki-seed/terms.json` / `scripts/wiki-seed/QUOTE-FILTER-RULES.json` / `CLAUDE.md` / `.claude/launch.json`
- [ ] **判断：§9 の5論点** — ①第9条2 の AI アウトプット再利用制限 ②第10条4 の委託先の例外 ③越境移転の記載 ④第9条3 の「サービス改善・品質向上」と学習の関係 ⑤第4条の同業者の定義
- [ ] **前セッションからの持ち越し（要再確認）** — ①GA4 の `document_request` をキーイベントに指定できたか ②SEO 定点観測（2026-09-23 ごろ。2026-09-14 が Before） ③`PageHero` / `FinalCta` が `blue-*` を直書き（デザイントークン未適用）

### 🆕 公開ページの文言と実装の整合／スマホ幅の崩れ（**push済み・本番green**・2026-09-14 その3）

- [x] ~~**ツール画面・紹介ページの「連携」「本体」**~~ ✅ 「ブランド情報に反映」に統一 `26dc75e` `6c65fa3`
- [x] ~~**トップ・/features の「横串」「旅路」、出典不明の導入の声**~~ ✅ `5ee2462` `7e50f77`
- [x] ~~**スマホヘッダーのラベル折れ／1100〜1279px の中央ナビ折れ**~~ ✅ `df84ef8` `1e61757`（中央ナビ・ハンバーガー・メニュー本体とも 1160px で切替）
- [x] ~~**カード本文の語中改行**~~ ✅ `components/lp/Phrases.tsx`。**折り返し対策は終了**（見出し・H1には入れない）
- [x] ~~**ツールページの「プロ品質」「WCAG準拠」「最適」「画像で保存」「CSSをダウンロード」「無料で利用可能」**~~ ✅ `57cf6f1` `6b556d5`
- [x] ~~**フッター「導入相談を予約」（予約システムなし）／FAQ のサポートオプション／signup ステップ表示のはみ出し**~~ ✅ `3e47a22` `9cd9936`
- [x] ~~**§7 ニュース記事の比較表**~~ ✅ Cowork 側で10記事を修正（その4）。※その3時点の確認事実：ジャーニー段階名は `suggest-journey/route.ts` の全リビジョン（`9d1a659` 2026-03-29〜`24ac0e2` 2026-06-29）で「継続」
- 未完了分（実機確認2件・Aaker 第5軸・FAQPage schema の扱いなど）は **その4 に集約**

### 🆕 利用条件と料金表示の整合（**push済み・本番green**・2026-09-14 その2）

- [x] ~~**トップが登録不要と読めた**~~ ✅ 無料登録で月3回と明記
- [x] ~~**ツール4ページで PDF出力・本体連携が有料と書いていなかった**~~ ✅ FAQ とバッジ行に Standard 以上と明記
- [x] ~~**カラー調整が「何度でも」だった**~~ ✅ 1セッション5ターンに
- [x] ~~**料金の1人あたり目安とコンサル比較の計算が合わなかった**~~ ✅ 対象人数を明記・比較を削除
- [x] ~~**Standard でアウタースコアが使えると読めた**~~ ✅ FAQ から削除、トップはプラン条件なしの表記に
- [x] ~~**push（本番反映）**~~ ✅ その3で push・本番green
- [x] ~~**ツール4ページの本文に、PDF出力・連携をプラン条件なしで書いている箇所が残る**~~ ✅ `682f959` `57cf6f1` で解消（第2弾候補）— ステップ説明、機能ハイライトの「出力」「連携」カード、FAQ（colors「作ったカラーはどう使えますか？」、stp の活用FAQ、persona の出力FAQ、personality「診断結果は調整できますか？」）、colors の JSON-LD description。FAQ「無料で使えますか？」とバッジ行では Standard 以上と明記したので、同じページ内で両方の書き方が並んでいる
- [ ] **カラー調整の上限の呼び方が API と公開文言で違う** — `/api/tools/colors/chat` のエラーは「チャット回数の上限（5回）」、公開ページと FAQ は「5ターン」。指示により言い換えはしていない
- [ ] **スマホ幅で語の途中で折れる見出しが残る（既存箇所・今回は触っていない）** — トップ「無料ツールで、すぐ／に始める。」「掲示・運用・計測ま／で、ひとつの画面で完／結。」
- [ ] **ツールページのバッジ行の注記がスマホ幅で3行になる** — 375px では1行に収まらない（PC は1行）
- [x] ~~**features:150「ご提供するため…ご提供です」の同語反復**~~ ✅ `7e50f77`（第2弾）

### 🆕 検索流入の受け皿とCV地点（**push済み・本番green**・2026-09-14）

- [x] ~~**パーソナリティ診断の説明文が実装と食い違っていた**~~ ✅ `79444c9`
- [x] ~~**検索から来た人が「登録」以外に取れる行動が無かった**~~ ✅ 資料請求 `/document` を新設。本番で DB・メール2通・ダウンロード・GA4 を確認（北川さん）
- [x] ~~**導入検討クエリの受け皿が無かった**~~ ✅ `/inner-branding` を新設
- [x] ~~**トップの柱カードの「詳しく見る」が押せなかった**~~ ✅ Link 化・`pillar_click`
- [x] ~~**ヘッダーの資料請求が「お問い合わせ」と重なった**~~ ✅ 1320px以上で表示
- [ ] **GA4 のキーイベント指定**（2026-09-15予定）（→ 2026-09-14 その4 の「持ち越し（要再確認）」に集約）— `document_request` ／ `lp_cta_click` ／ `pillar_click`
- [ ] **定点観測**（2026-09-23頃）（→ 2026-09-14 その4 の「持ち越し（要再確認）」に集約）— `/inner-branding` の検索流入と `/document` のCV
- [ ] **1100〜1319px でヘッダーから資料請求に行けない**（保留・推奨A）— フッター・`/plan`・`/inner-branding` からは到達可。A 何もしない ／ B 「よくある質問」を中央ナビから外して1200px前後から表示（情報設計の判断） ／ C 中央ナビの絶対配置をやめる（ヘッダー全体の変更・根本解決）
- [ ] **共通部品の青の直書き**（→ 2026-09-14 その4 の「持ち越し（要再確認）」に集約） — `PageHero` の eyebrow `text-blue-400`、`FinalCta` の背景 `rgba(37,99,235,…)`。「青は ds-app-accent 系トークン」方針に未対応。⚠️ 暗い背景の文字に `ds-app-accent`（#2563eb）を当てるとコントラスト約3.9:1で基準未達なので、文字には `ds-app-accent-soft`（約5.4:1）を使う
- [x] ~~**営業資料 v6 p16 の「ID 株式会社」**~~ ✅ 営業資料 v7 で修正し、サイトのPDFも差し替え済み（`9f436de`）。⚠️ PDF上は英字と日本語の間の自動間隔で「ID」と「株式会社」の間にわずかな隙間が残る（スペース文字ではない。同ページの「2015 年 6 月」なども同じ）

### 🆕 営業資料 v2 との突き合わせ（**push済み**・2026-08-31 その3）（2026-10-27 確認：origin/main に反映済み）

- [x] ~~**Free で PDF出力・掲示反映ができないのに料金ページに書いていなかった**~~ ✅ Free カードの注記に明記
- [x] ~~**アップセル帯の副題がカードと食い違っていた**~~ ✅ カード側に統一
- [x] ~~**マイクロフィードバックが機能一覧から漏れていた**~~ ✅ features の発信グループに追加
- [x] ~~**資料側の社名の割れ**（Cowork）~~ ✅ p15・p16 とも「ID INC.（アイディ株式会社）」に統一（2026-08-31・Cowork）
- [x] ~~**資料 p4 の Free 記述の誤り**（Cowork）~~ ✅ フッターを「Freeプランで各ツール月3回まで、生成結果を画面で確認できます。／PDF出力とブランド掲示への反映は Standard 以上。回数も無制限になります。」に差し替え、冒頭の副文も「Standard 以上なら、PDF出力と本体への反映まで一本道です。」に修正（2026-08-31・Cowork）。**あくまで実装に寄せた記述**なので、下の商品判断で Free に開放するなら資料も戻すことになる
- [x] ~~**p4 と同じ誤りが p13・p14 にも残っていた**~~ ✅ **p4 を直しただけでは足りなかった**。実ファイルを再走査してp13 STEP1「無料で利用開始」直下の「回答内容は、そのまま企業情報として自動反映されます」と、p14 Q&A「入力する情報が多くて大変では？」の「出力はそのままブランド掲示に反映されます」を発見。3枚とも「Standard 以上で」と明記して修正済み（Cowork）。⚠️ **同じ主張が何枚に散っているかは、1枚直した時点で全文検索して確かめる**
- [x] ~~**資料 p8 の機能一覧にマイクロフィードバックが無かった**~~ ✅ サイトに追加した結果、資料の発信グループだけ2件で取り残されていたので3件に揃えた（Cowork）。アイコンもサイトと同じ MessageSquareHeart。3項目目で2行になりサポート群と重なったため、サポートのブロックを 5.98in→6.42in に下げて解消済み
- [ ] **Free の PDF出力・本体連携をどちらに寄せるか（商品判断・未決）** — 現状は「実装どおり Standard 以上」で資料・サイトとも表記を統一済みなので、**期待が割れている状態はいったん解消**している。⚠️ **Free に開放する方向に決まった場合、戻すのは4箇所**＝(a) `lib/billing/entitlements.ts` の `pdfExport` / `portalSync` を `free: true` に (b) 営業資料 p4（冒頭とフッターの2箇所）・p13 STEP1・p14 Q&A (c) 料金ページ Free カードの注記「生成結果は画面で確認できます。PDF出力・本体への反映は Standard 以上」 (d) FAQ「無料で使えますか？」の「PDF出力や本体連携をご利用の場合は、Standard以上のプランが必要です」。**4箇所を同時に直さないとまた割れる**
- [ ] **導入フローの「審査」がサイトだけ無い** — 資料 p12 は STEP2 に審査を明記、サイトのFAQは「最短即日・3ステップ」で審査に触れない。**北川さんの指示で保留**（サイト・資料とも未着手）
- [x] ~~**push（本番反映）** — 明示指示待ち~~ ✅ 2026-10-27 確認：origin/main に反映済み

### 🆕 レイヤー構成の反転修正（**push済み**・2026-08-31 その2）（2026-10-27 確認：origin/main に反映済み）

- [x] ~~**レイヤー構成が逆だった**~~ ✅ 「構築 → 浸透 → 発信。計測が、その全部を貫く」に統一。LP・features・ドキュメント3件
- [x] ~~**LP に横串を示すブロックが無かった**~~ ✅ 3カードの下に幅いっぱいの帯を新設（グリッドと左端・幅が一致、すき間20px）
- [x] ~~**LPの柱セクションが目視未確認だった**~~ ✅ Cowork 側（Claude in Chrome）で localhost:3004 を開いて確認済み。柱3枚が横一列で揃い、計測の帯は左右端がグリッドと一致・カード間と同じ間隔・上端に3枚を貫く細い線あり。/features のグループ順（構築→浸透→発信→計測→サポート）と計測の lead も想定どおり
- [x] ~~**push（本番反映）** — 明示指示待ち。tsc 0件・build 緑・4ページ確認まで完了済み~~ ✅ 2026-10-27 確認：origin/main に反映済み

### 🆕 営業資料との整合（**push済み**・2026-08-31）（2026-10-27 確認：origin/main に反映済み）

- [x] ~~**レイヤー構成が3区分でサイトと資料が食い違っていた**~~ ✅ 4区分（構築／浸透／計測／発信）に。LP・features・ドキュメント3件を同時更新
- [x] ~~**「無料で始める」が /tools/colors でログイン画面の行き止まりだった**~~ ✅ /signup に統一
- [x] ~~**用語wiki の語数が 238語 表記**~~ ✅ 280語（本番DB実測）
- [x] ~~**特商法の所在地に番地が無かった**~~ ✅ 神奈川県川崎市高津区久本3-6-7-303
- [x] ~~**push（本番反映）** — 明示指示待ち。tsc 0件・build 緑・4ページ目視確認まで完了済み~~ ✅ 2026-10-27 確認：origin/main に反映済み
- [x] ~~**社名の割れ**~~ ✅ 正式名称は **「ID INC.（アイディ株式会社）」**（長音符なし）と確定。サイトの5箇所（特商法・利用規約×2・プライバシーポリシー×2）を修正済み。⚠️ **営業資料の「ID 株式会社」は誤りなので資料側の修正が必要**（Cowork 側の作業）
- [ ] **審査フローの事前開示**（保留）／**FAQ「導入にどのくらい時間がかかりますか？」**（現状維持）— 今回の対象外
- [ ] **LP の柱セクションで「発信が横串」であることを表現するか** — 4枚を横並びにしただけなので、資料の代表見出し「構築 → 浸透 → 計測。発信が、その全部を貫く」のうち**横串のニュアンスは画面に出ていない**。見出しか小見出しで補うかは未依頼のため触っていない

### 🆕 「私たちの『らしさ』」カードの表示スイッチ（**push済み・本番green**・2026-08-16 その14）

- [x] ~~**ダッシュボードのショートカットカードを畳めるようにする**~~ ✅ サイドバー見出しの右にスイッチ（既定は非表示・localStorage で端末ごとに記憶）
- [x] ~~**切り替えでスペースが一瞬で詰まる／広がる**~~ ✅ `grid-rows-[0fr]↔[1fr]`＋余白＋不透明度を 300ms で補間
- [x] ~~**スイッチと見出しの上下中心がずれて見える**~~ ✅ `-translate-y-[0.5px]`（箱の中心は元から一致・和文の字面中心とのズレ 0.6px を補正）
- [ ] **スイッチはダッシュボード以外の画面でも押せる** — 効果はダッシュボードにしか出ないので、切り替えた結果がその場で見えない。ダッシュボード表示中だけ出す（`useRegisterPortalSearch` と同じくページ側から登録させる）案があるが、**北川さんの判断待ち**

### 🆕 seed migration に消し残した design_tokens の行（2026-08-16 その13の付随）

- [ ] **`--ds-accent-primary` の INSERT が `supabase/migrations/20260611130000_create_design_tokens.sql:131` に残っている** — `b9a2527` で本番DBの行とコード参照は消したが、**migration から作り直すと復活する**。適用済み migration は書き換えない原則なので、消すなら削除の migration を1本足すことになる。**実害は無い**（コードから参照が無く、スーパー管理のデザインシステム画面に孤児の行が出るだけ）ため、足すかどうかは保留

### 🆕 戻り導線／表の折り返し／タイムラインの余白と検索（**push済み・本番green**・2026-08-16 その12）

- [x] ~~**詳細画面から一覧へ戻る導線がパンくずに無かった**~~ ✅ スーパー管理は `section` を `{label, href}` に、ポータルは `parent` を追加
- [x] ~~**パンくずとページ内「← 戻る」が二重にあった**~~ ✅ ページ内リンクを削除
- [x] ~~**一覧表の列名・バッジ・社名が折り返して行の高さが揃わなかった**~~ ✅ 固定文言は `whitespace-nowrap`／可変長の社名は `truncate` ＋ `title`
- [x] ~~**タイムラインの投稿カードの内側とカード間が16pxだった**~~ ✅ 12pxに（方向指定 `px-3 py-3` で `globals.css` の統一ルールを回避）
- [x] ~~**いいね/コメントの行が高かった**~~ ✅ PC だけ1段階詰め（モバイルは44pxを維持）
- [x] ~~**検索欄が投稿の上に常時居座っていた**~~ ✅ ヘッダーの虫眼鏡に移しクリックで展開（context で画面側から登録）
- [x] ~~**フィルタのバッジが折り返して投稿を下へ押し出していた**~~ ✅ 横1列＋横スクロールに
- [ ] **フィルタの横スクロールに気づく手がかりが無い** — スクロールバーを隠しているため、マウス利用者は Shift+ホイールでしか動かせない。右端のフェードか矢印ボタンを足すかは**北川さんの判断待ち**
- [ ] **入力サポートのバナーのカード全体クリックが目視未確認**（その10から継続） — **CTD（0/4）でログインして `/admin/setup`** を開く必要がある
- [ ] **同じパンくずの戻り導線が未適用の詳細画面** — `/portal/learning/[id]`／`/portal/quiz/[id]`／`/portal/survey/[id]`。お知らせと同じ形にできる（未依頼）

### 🆕 ポータルのスコア表示の仕上げ／お知らせの未読フィルタ（**push済み**・2026-08-16 その11）

- [x] ~~**インナースコアとスコア推移が別々のカードで並んでいた**~~ ✅ 「カードの中にカード」に（外＝グレー地の器／中＝白カード2枚）
- [x] ~~**器に見出しが無かった**~~ ✅ 「ブランドスコア」を追加（下の余白 12px・列間は 16px のまま）
- [x] ~~**グラフが上に寄って下に余白が余っていた**~~ ✅ 見出し下の残り高さの中央に（上下 18px）
- [x] ~~**読んだお知らせがダッシュボードに残り続けていた**~~ ✅ 未読のみ3件に（取得は limit 20）
- [ ] **入力サポートのバナーのカード全体クリックが目視未確認**（継続） — このバナーはオンボーディング未完了のあいだしか出ないため、セットアップ済みの ID INC. では確認できない。**CTD（0/4）でログインして `/admin/setup`** を開く必要がある

### 🆕 新 split の見え方調整（**push済み**・2026-08-16 その10）

- [x] ~~**スコア推移の凡例に「総合」「アウター」が残っていた**~~ ✅ `<Line>` ごと `isFull` で出し分け（系列データを null にするだけでは凡例が出る）
- [x] ~~**ポータルのスコア表示が縦に間延びしていた**~~ ✅ 2カラム化（左=インナースコア／右=スコア推移・`readOnly && !isFull` 限定）
- [x] ~~**系列1本なのに凡例と「塗りつぶした点／白い点」の説明が出ていた**~~ ✅ `isFull` のときだけ出す
- [x] ~~**ブランドスコアの塊だけ下余白が32pxだった**~~ ✅ 他カードと同じ16pxに
- [x] ~~**ポータルの Premium で同じスコアが2回出ていた**~~ ✅ 総合スコアカードを basic では出さない
- [ ] **「初回測定／前回比」が basic のポータルで出なくなった** — 総合スコアカードにしか無かった表示。必要ならインナースコアカードへ移す
- [ ] **入力サポートのバナーのカード全体クリックが目視未確認** — `/admin/setup` がログイン切れで確認できていない。ビルド・tsc・eslint は通過済み。次にログインしたとき押下してダイアログが開くことを確認する ⚠️ このバナーはオンボーディング未完了のあいだしか出ないので、確認には CTD（0/4）でのログインが要る

### ✅ 無認証で叩けた company-scoped API — **全件対応済み**（2026-08-16 その9）

**⚠️ 当初「27件」と記録したが誤り。** grep が `auth.getUser` の文字列しか見ておらず、
それをラップしたヘルパー（`getAdminContext` / `getMemberContext`）や秘密認証を
「無認証」と誤判定していた。コードを読んで実測した正しい内訳は以下。

| 区分 | 件数 | 判断 |
|---|---|---|
| 仕様として公開（匿名回答・受験・匿名ツール・計測ビーコン・サインアップ） | 8 | ⭕ そのまま |
| **偽陽性（実は認証済み）** | **11** | ⭕ learning系4／クイズ受験系4／quizzes participants・results／`external/brand-ontology`（秘密認証） |
| **要対応 → 対応済み** | **25** | ✅ 下記3バッチで全件塞いだ |

- [x] ~~**クエリで company_id を受ける7ルート**~~ ✅ `121e14e` `requireCompanyMember()` を `guardCompanyFeature` の前に通す
- [x] ~~**リソース ID から company_id を引く15ルート**~~ ✅ `febd0c2` `requireResourceCompany()`（リソースを引く→所属照合）
- [x] ~~**連携API 3ルートが company_id / user_id をクライアントから受けていた**~~ ✅ `6d868cd` `requireCallerCompany()` でセッションから解決。`personality` は userId を受けており、他人の ID を渡すだけでその人の管理者権限になっていた
- [x] ~~**AI設問生成2ルートが完全に無認証**~~ ✅ `63686c4`

検証はいずれも3点セット（未ログイン401／他社ID 403／正当な呼び出し元200）＋画面の目視。

### 🆕 計測のプラン split 入れ替え（**push済み・本番green**・2026-08-16 その8）

- [x] ~~**インナーサーベイが Enterprise 限定だった**~~ ✅ Premium へ（自社だけで完結する自己計測なので）
- [x] ~~**識別子が実態とズレていた**~~ ✅ `brandScoreBasic→brandScoreInner` / `brandScoreFull→brandScoreIntegrated`
- [x] ~~**BrandScoreView の basic がアウター表示だった**~~ ✅ インナー表示へ反転。アウター・市場浸透・総合はカードごと非表示
- [x] ~~**料金ページ・features・FAQ・用語集が旧 split のまま**~~ ✅ すべて追随
- [ ] **「部署別ヒートマップ」は料金ページに載せていない** — 機能ごと削除済み（`48283cd`）で実装が無い。載せるなら先に機能を作る必要がある
- [ ] **既存 Premium 4社（ID INC. / CTD / MEGUTAMA / リィツ）がインナーサーベイを使えるようになった** — 値付けの前提が変わるので、営業・請求側の認識合わせが要るかもしれない


- ✅【対応済み 2026-06-25・方針①採用】管理画面のペルソナ入力項目が Persona Builder の出力に追いついていない（不足フィールド多数）（2026-06-24 調査 → 2026-06-25 実装） — **対応**: 方針①（管理画面に不足フィールドを追加＋ビルダーを管理画面レイアウトに呼応）で実装。①Tier1（意思決定要因/購買障壁/ブランドへの期待）を離散カラム化＋管理画面で編集可（commit 891f854・本番反映済）②ビルダーを管理画面に呼応＝課題・悩み＋ペインを「課題・ペインポイント」1欄に統合（Stage1 022164d）、主な目標→ニーズ表記、説明欄追加でcopyAIの`状況:`入力を強化、Tier2は詳細設定アコーディオン、Step2/3/5を管理画面の項目順に（Stage2'・実装済み未コミット）。**5ステップ維持**（1枚統合カード＝4ステップ化は北川さん判断で不採用）。**残**: 実機E2E（使い捨て企業でconnect→brand_personas→管理画面反映の通し確認）。 — **当初状況**: 管理画面 `/admin/brand/strategy` のペルソナ編集は discrete 6項目のみ（`PersonaItem` ＝ name / age_range(年齢層) / occupation(職業) / description(説明) / needs(ニーズ) / pain_points(課題・ペインポイント)）。一方 Persona Builder ツールの最終出力（`app/tools/persona/app/[sessionId]/components/persona-types.ts` の `Demographics` ＋ `GoalsData` ＋ `JourneyMap`）はもっと多い。
  - **ツール出力にあって管理画面に入力欄が無いフィールド**: 勤務先規模(company_size) / 居住地(location) / 性格特性(personality_traits) / 主な目標(primary_goals) / 課題・悩み(challenges ※pain_points とは別) / 意思決定要因(decision_factors) / 購買動機(buying_motivation) / 購買障壁(buying_barriers) / ブランド期待(brand_expectations) / 成功定義(success_definition) / 性別(gender) / 役職(company_role) / 趣味(hobbies) / 利用メディア(media_channels) / 日常(daily_routine) / 口癖(quote) / カスタマージャーニー(journey_map)。
  - **重要**: これらは連携 `/api/tools/persona/connect` で `brand_personas` の **`persona_data`(jsonb) ＋ `journey_map_data`** に**保存はされている**が、管理画面UIが**表示も編集もしていない**＝ツールで作ったリッチな内容が branding.bz 側では見えない／欠落して見える。discrete列への写像は `lib/tools/persona-mapping.ts`（needs / pain_points / age_range / occupation / description）。
  - **要対応（判断ポイント）**: ①管理画面のペルソナ編集に不足フィールドを追加し `persona_data` を表示・編集可能にする か ②連携で来たリッチ情報は「読み取り専用表示」に留める か。まず①②どちらの方針かを北川さんに確認 → 実装。
  - **関連ファイル**: 管理=`app/admin/brand/strategy/page.tsx`（`PersonaItem` 型・fetch・handleSubmit）／ ツール型=`app/tools/persona/app/[sessionId]/components/persona-types.ts`／ 連携=`app/api/tools/persona/connect/route.ts` ＋ `lib/tools/persona-mapping.ts`／ DB=`brand_personas`（discrete列 ＋ `persona_data` jsonb ＋ `journey_map_data`）。

### ✅ プラン制限の実装（Phase 1〜4 完了・**本番反映済み**・2026-08-14）

> 指示書: Drive `260716_プラン制限実装_指示書_v1.md`（v1.4 まで）
> 料金ページ側: `260716_料金ページ改訂案_v2.md`（Card削除＋Enterprise）／`_v3.md`（Free掲示編集＋計測のEnterprise移動）

**何が完成したか**: プランは DB の `companies.plan` に持ち、判定は `lib/billing/entitlements.ts` 一箇所。
API・RLS・UI の三層で止める。UI でボタンを隠すだけでは URL 直叩きで通るため、必ずサーバー側に置いた。

| 層 | 実装 |
|---|---|
| DB | プラン4カラム＋12社の配置。migration 6本適用済み |
| 判定 | `entitlements.ts`（18機能×5プラン）。`getEffectivePlan` の遅延評価で期限切れは free に落ちる |
| API | 51箇所のゲート。403 `{plan_required, requiredPlan, feature}` ／ 429 `{usage_limit_exceeded}` |
| RLS | 10ポリシーにプラン条件（`company_plan_allows()`・期限切れ判定込み）。ブラウザ直書き経路を塞ぐ |
| 運用 | superadmin でプラン・期限・デモ区分を編集（service_role の API 経由） |
| UI | ロックバッジ14項目・アップセル面11画面・期限予告・構築ツールの残り回数 |

**ゲート全体表（何がどのプランで止まるか）**

| 機能 | free | standard | premium | enterprise |
|---|---|---|---|---|
| 構築ツール（colors/persona/personality/stp） | ✓ 各月3回 | ✓ 無制限 | ✓ | ✓ |
| ブランド掲示 閲覧／編集 | ✓ | ✓ | ✓ | ✓ |
| PDF出力／本体連携／CIマニュアル | 403 | ✓ | ✓ | ✓ |
| スマート名刺／閲覧解析／マイクロFB | 記録停止 | ✓ | ✓ | ✓ |
| タイムライン／お知らせ＋Web Push | 403＋RLS | ✓ | ✓ | ✓ |
| ビデオラーニング／理解度テスト／KPI | 403 | 403 | ✓ | ✓ |
| ブランドスコア（簡易版・アウターのみ） | 403 | 403 | ✓ | ✓ |
| インナーサーベイ／ブランドスコア完全版／市場調査 | 403 | 403 | 403 | ✓ |
| メンバー上限 | 5 | 50 | 300 | 無制限 |

※ `card` は販売終了。DB の check 制約には含めず、コード側の `Plan` 型にのみ温存している（Early Access 終了時の
ダウングレード受け皿として復活させる可能性があるため。復活は `SELLABLE_PLANS` に1語足すだけ）。
※ 名刺の記録系4本は「閲覧は残し記録だけ止める」方式で、403 ではなく 200＋`recorded:false` を返す。
配布済みの QR を殺さないための判断。

**併せて塞いだ既存の穴（プラン制限とは独立）**

1. 🔒 `goal_kpis` / `goal_periods` が全ログインユーザーに開いていた（マルチテナント分離漏れ）
2. 🔒 `personal_goals` に他社の company_id を差し込めた／更新で付け替えられた
3. 管理画面の「メンバーの目標を削除」が 0 行削除で静かに失敗していた
4. いいね解除が DELETE ポリシー欠落でずっと動いていなかった
5. `.delete()` の 0 行を成功扱いしていた9箇所（RLS で弾かれても成功トーストが出る）

**⚠️ 未着手（Early Access 開始までに要判断）**

- [ ] **Stripe 連携** — 決済・サブスクリプション。EA 期間中（90日）は不要だが、終了までに必要。
      現状プランを変える手段は superadmin の編集UIだけ
- [ ] **期限切れの日次 Cron** — `plan_expires_at` を過ぎた企業を free に落とすバッチ。
      **機能面は `getEffectivePlan` の遅延評価で守られている**ので急がない。
      必要なのは「契約プランの表示と実態を揃える」データ整合の観点のみ
- [ ] **プラン変更履歴テーブル** — 現状 `companies.plan` を上書きしており、
      いつ誰がどのプランへ変えたかが残らない（API の console.info のみ）。
      課金と突き合わせる段階で必要になる。`company_plan_history`（company_id / from / to /
      changed_by / changed_at / reason）を想定

**次のマイルストーン**: Early Access 開始（LP 実装・参加者への `plan='premium'` ＋ `plan_expires_at`=登録+90日 の付与運用）。
EA 専用の分岐はコードに作っていない＝実効プラン判定がそのまま働き、期限が来れば自動で free に落ちる。

### 🆕 入力サポートのログイン内完結／メール通知／スコア推移のプラン修正（**push済み・本番green**・2026-08-16 その7）

- [x] ~~**入力サポートの申し込みが外部の問い合わせフォームに出ていた**~~ ✅ ログイン内のダイアログで完結（`/contact?subject=setup-support` への遷移を廃止）
- [x] ~~**「いつ空いているか」を文章にする手間で止まる**~~ ✅ Popover + Calendar で候補日を最大3件積む方式に。「日程はお任せします」も併設
- [x] ~~**依頼に気づけるのがスーパー管理画面のバッジだけ**~~ ✅ 依頼が入ったらメールで通知（入力サポート・プラン変更の両方）
- [x] ~~**相談を受けても「どこで詰まったか」が分からない**~~ ✅ 依頼時点のセットアップ進捗をサーバ側で数え直して控える
- [x] ~~**プランを問わず出る画面で「担当者」と書いていた**~~ ✅ Free に専任担当は付かないので「ID INC. のスタッフ」に。プラン変更ダイアログも同様に
- [x] ~~**Premium にスコア推移グラフが出ていた**~~ ✅ `BrandScoreView` の推移カードだけ `isFull` の囲みが漏れていた
- [x] ~~**ポータルのお知らせが1件＝1カードで細切れに見える**~~ ✅ 1枚のカードに集約し、行を1行に畳んで見出しもカード内へ
- [ ] **`brandScoreFull` の他の要素にも `isFull` の囲み漏れが無いか未確認** — 料金ページの Enterprise 欄は「統合ブランドスコア／スコア推移の自動記録／ギャップ分析／市場調査手配」の4つ。今回直したのは推移のみで、**ギャップ分析は未確認**
- [x] ~~**`escapeHtml` が5ファイルに重複したまま** — 今回は7つ目を作らず `lib/mail/superadmin-notify.ts` に共通化したが、既存の contact / signup / join-company / superadmin-signup-requests / members-join-requests は手つかず。別タスクとして起票済み~~ ✅ 2026-10-27 リファクタリング A #4 で `lib/mail/escape-html.ts` に一本化（`6614472`）
- [ ] **スーパー管理 `/superadmin/support-requests` の画面を目視できていない** — 検証セッションが superadmin 権限を持たないため。API のゲート（401/403）とビルドは確認済み

### 🆕 市場調査スコアの精度／PWA更新トースト（**push済み**・2026-08-25）（2026-10-27 確認：origin/main に反映済み）

- [x] ~~**「その他」「あてはまるものはない」を競合として拾っていた**~~ ✅ 受け皿行を除外（`benchmark.competitorMax` と順位の母数が汚れていた）
- [x] ~~**段階構成が変わった年を素で引き算していた**~~ ✅ 共通段階で `computeMarketScore` を掛け直し、構成差は注記で出す
- [x] ~~**「新しいバージョンがあります」のトーストが邪魔**~~ ✅ 廃止し SW を即時有効化に
- [x] ~~**push していない** — 本番はまだ受け皿行を競合に含んだままで、ベンチマークと順位がずれている~~ ✅ 2026-10-27 確認：origin/main に反映済み
- [ ] **既存の割り当てには遡って効かない** — 除外が効くのは自動割り当ての提案時。すでに `market_survey_stage_scores` に保存済みの調査は、割り当てをやり直さないと競合セットが古いまま
- [ ] **`portal/market-survey` に推移が無い** — 単一調査の結果ビューのみ。ポータルで推移を見るのはダッシュボード（`BrandScoreView`）
- [ ] **前回比は整数まるめ** — `computeMarketScore` が `clamp`（`Math.round`）を通す既存挙動。小数で見たい場合は別途
- [ ] **PWA の切り替えは1回だけ旧SWを経由する** — 既存ユーザーは次回アクセス時に古いSWからの入れ替えが1度起きる。その回だけトーストが出る可能性がある

### 🆕 middleware の 504（**push済み**・2026-08-21）

- [x] ~~**外部通信の1回のハングでサイト全体が 504 になる**~~ ✅ `getUser()` に4秒タイムアウト＋失敗時は素通り
- [x] ~~**公開ページまで middleware を通していた**~~ ✅ matcher をログインが要る経路だけに絞った
- [x] ~~**タイムアウト値の根拠が無い**~~ ✅ 実測 p99 71ms / max 161ms に対して約25倍。数値はコード内コメントに記載
- [ ] **`[middleware] セッション更新をスキップ` の監視** — 本番ログにこれが出るなら 4 秒が短すぎるか別の問題。出ないことを継続的に見る
- [ ] **原因側は未解明のまま** — Auth は正常でリクエストが Supabase に到達した形跡も無い。edge → Supabase 間のハングと推定しているだけで、再発するかは分からない
- [ ] **除外した API の判断は静的な確認どまり** — cron・card-view・analytics が cookie セッションに依存していないことはコードで確認したが、本番トラフィックでの検証はしていない
- [ ] **`middleware` ファイル規約が deprecated** — ビルド時に「Please use "proxy" instead」の警告が出ている（今回の修正とは別件・既存）

### 🆕 スーパー管理の整理（**push済み**・2026-08-16 その13）

- [x] ~~**「残存アカウントの削除」で他社の名刺プロフィールを消せた**~~ ✅ スーパー管理へ移設し、対象を孤立 auth ユーザーだけに閉じた（profiles には触れない）
- [x] ~~**承認待ちが別ページで、企業を見にきたときに気づけない**~~ ✅ 企業一覧の上のアコーディオンへ
- [x] ~~**企業詳細が縦に長く、性格の違うものが混在**~~ ✅ 基本情報／ブランドオントロジーのタブに
- [x] ~~**「企業」と「ブランド」で同じものを2つの名前で呼んでいた**~~ ✅ 表示語とアイコンを統一
- [x] ~~**却下確認がブラウザの confirm**~~ ✅ AlertDialog に（誰にメールが行くかも確認画面に出す）
- [ ] **孤立アカウント画面は「取得失敗」と「0件」が同じ見た目** — 実際に7件あるのに「ありません」と出た事象があり、原因を特定できていない（作成直後で dev サーバー未コンパイルの可能性）。取得に失敗したらそう表示する作りにしたい
- [ ] **cospark の削除を本人に知らせていない** — 承認済みアカウントのため却下フローを通っておらず通知経路が無い。次にログインしようとした時点で入れなくなる
- [ ] **デモ判定は手作業のまま** — 3社の is_demo を手で訂正した。登録経路から自動で決まる仕組みは無い

### 🆕 ポータルの表示速度（**push済み・本番green**・2026-08-15 その6）

- [x] ~~**ポータルの初回表示でスケルトンが長く出る**~~ ✅ データ取得の3段直列を2段に（往復を1回削減）
- [ ] **改善幅を実測できていない** — ブラウザからユーザーのセッションで投げるクエリのため、ログイン無しでは再現できない。北川さんの体感待ち。変わらなければ Network タブで最遅リクエストを特定するところから
- [ ] **管理者は `/api/onboarding` も待ってから描画される** — オンボーディング中かどうかでダッシュボードの中身ごと差し替わるため構造上やむを得ない。API 自体は 10〜30ms なので主因ではなさそう
- [ ] **自分の投稿を `limit` なしで全件取得している** — 統計の期間フィルタをクライアント側で切り替えるための作り。今の規模では問題ないが、数千件になると効いてくる

### 🆕 セットアップ案内の一本化／タブ整理（**push済み**・2026-08-15 その5）

- [x] ~~**管理画面とポータルでセットアップ案内の見え方が2種類ある**~~ ✅ `OnboardingChecklist` に一本化（`surface` で面ごとの差だけ切り替え）
- [x] ~~**進捗カードがブランドスコアのページ内にあり、タブを切り替えると消える**~~ ✅ 独立タブ `/admin/setup` に移設
- [x] ~~**タブバーが4ページ5箇所に複製されている**~~ ✅ `DashboardTabs` に集約（114行削除）
- [x] ~~**タブ名がサイドバー項目と同名で区別できない／機能名と一致しない**~~ ✅ ラーニング分析・スマート名刺分析・Good Action分析
- [x] ~~**ブランドスコアの空状態が名刺を主役に説明していた**~~ ✅ 市場調査を主役にし、入口も追加
- [x] ~~**「名刺を配布する」の遷移先に QR が無い**~~ ✅ `/admin/card-template` へ
- [x] ~~**`OnboardingMiniCard` が未使用のまま残っている** — `DashboardTabs` が `OnboardingChecklist` に切り替わったので参照ゼロ。別セッションがオンボーディングを触っている間は消さずに置いてある~~ ✅ 2026-10-27 削除（`9113abe`・リファクタリング A #5）
- [ ] **`/admin` を直接開くと `/admin/brand-score` に飛ぶ** — サイドバー経由はセットアップ未完了なら `/admin/setup` に着地するが、`app/admin/page.tsx` のサーバー側リダイレクトは brand-score のまま。ログイン直後にここを通る導線があると未完了でもスコア画面に着く
- [ ] **「タブ名・パンくず・ページタイトル」が3系統に分かれている** — 今回3タブ連続で不揃いが見つかった（例: タブ=スマート名刺／タイトル=アクセス解析）。1箇所にまとめないと今後もずれる
- [ ] **オンボーディング案内文の「タイムライン」表記** — `lib/onboarding/steps.ts` の「タイムラインやお知らせで日常に広げる」は正準表記だと「Good Action投稿」。未対応

### 🆕 プラン変更の依頼／メンバー上限／名刺閲覧数（2026-08-14 その4）

- [x] ~~**アップセル面の CTA が料金ページへのリンクで導線が切れる**~~ ✅ その場で依頼できるダイアログ＋スーパー管理の処理キューを新設（`2a81fca`・本番反映済み）
- [x] ~~**Enterprise だけ問い合わせフォームに飛んで依頼が積まれない**~~ ✅ 受け口を1つに統一（`5de1de9`・**未 push**）
- [x] ~~**メンバー上限が定義だけで一度も効いていない**~~ ✅ 4経路すべてに `checkMemberCapacity`（`ccb0f35`・本番反映済み）。Free は5名（`a5829c6`）
- [x] ~~**名刺の閲覧数が水増しされる**~~ ✅ 重複排除・開発トラフィック・自社閲覧の3点を修正し、汚れた272件を削除（本番反映済み）
- [x] ~~**プラン外ページで「取得に失敗しました」が出る／CIマニュアルだけ操作面が出る／ポータルの鍵が見えない**~~ ✅ 修正（`fbec112` `2c70495` `2e23334`・**未 push**）
- [ ] **プラン変更依頼のメール通知が無い** — 画面内のバッジのみ。スーパー管理を開かないと気づけないので、依頼が滞留しうる。新規登録の承認は Resend でメールを送っているので同じ仕組みを足せる
- [ ] **承認/却下の結果が依頼者に伝わらない** — `handled_note` は社内メモとして持っているが、依頼者への通知経路が無い。プランが変わったことは画面で分かるが、却下されたことは分からない
- [ ] **既存の超過会社を戻す導線が無い** — プランを下げて上限を超えた会社は、既存メンバーがそのまま残る（追加だけ止まる）。誰を外すかは人が決める話なので自動では削らない方針だが、超過している事実を管理画面に出していない
- [ ] **料金ページの Free 5名表記が未コミット** — `app/(site)/plan/page.tsx` は別セッションが編集中のため、こちらではコミットしていない（想定規模〜5名／メンバー上限5名／サポート メール／1人あたり ¥0、Standard は 5〜50名）
- [ ] **Standard の「1人あたり目安 ¥396〜1,980」が下限5名と合わない** — 5名で計算すると ¥3,960。表記を直すか「10名以上での目安」と但し書きするか未決
- [ ] **Free と Standard のサポートがどちらも「メール」で差にならない** — 差をつけるなら Standard を「メール（優先対応）」等にする

### 🆕 表示速度／スーパー管理の最終ログイン（**push済み・本番green**・2026-08-14）

- [x] ~~**ポータルと管理画面のブランドスコアの表示が遅い**~~ ✅ 往復回数を減らして解消（outer-score 1.4〜1.6秒 → 0.10〜0.19秒／inner-score 最大2.0秒 → 0.21〜0.24秒）
- [x] ~~**誰が実際にログインしているか画面から分からない**~~ ✅ スーパー管理の企業詳細に「最終ログイン」列を追加
- [ ] **最終ログインは1人ずつ `getUserById` を呼んでいる** — 現状の規模（1社あたり最大6名）では問題ないが、数百名規模の企業が出たら `listUsers` でまとめて引く形に変える。該当箇所にコメント済み（`app/api/superadmin/company-logins/[id]/route.ts`）
- [ ] **同じ「最終ログイン」を管理画面のメンバー一覧にも出すか未検討** — 今回はスーパー管理のみ。会社の管理者が自社メンバーの利用状況を見たい場面はありそうだが、指示が無いので広げていない
- [ ] **inner-score をさらに速くする余地（保留）** — 回答の集計を SQL 側の RPC に寄せれば 0.1 秒程度まで落ちる見込み。現状 0.2〜0.3 秒で体感上の問題は無いため着手していない

### 🆕 ポータル展開／管理者／CSV一括登録（**main反映済み**・2026-08-06 その8）

- [x] ~~**ブランチを main にマージして本番デプロイ**~~ ✅ PR #9（`521cbc5`）・deployment success 確認済み
- [ ] **ポータルの表示を実機で確認していない** — `/portal` のブランドスコアと `/portal/market-survey` は会員ログインが要るため Claude 側から見られていない。**管理職区分のアカウントで崩れがないか要確認**
- [ ] **CSVのパスワードが平文** — 北川さん判断で「CSVにパスワード列」方式を採用。ファイルが共有フォルダに残るリスクは実装で消せない。後から「各自にパスワード設定メールを送る」方式へ切り替え可能（`/reset-password` は実装済みで、CSVからパスワード列を外すだけ）
- [ ] **市場調査を「過年度」にする導線が無い** — 反映のオン/オフを廃止した結果、手動の逃げ道は `archived` だけになったが UI から設定できない（API はある）。必要なら一覧の「…」メニューに追加する
- [ ] **cron のスナップショットが30日固定** — 画面の集計期間を 6ヶ月〜全期間にしたが、自動記録は `calculateSnapshot(supabase, company_id, 30)` のまま。**画面と推移グラフが食い違う**。直すには `brand_score_schedules` に集計期間の列を足す
- [ ] **管理者バイパスは現状維持** — `isAdmin=true` は区分に関わらず全ページ表示。区分の効きを実機で見るには admin ではない staff アカウントが要る

### 🆕 市場調査の取り込み／アウター2本立て（**main反映済み**・2026-08-06）

- [x] ~~**ブランチを main にマージして本番デプロイ**~~ ✅ 2026-08-06 に PR #6 でマージ（`cf97ff5`）・deployment success 確認済み
- [ ] **2025年のGT表を取り込む** — 年次推移は2件目から線になる。2025年の調査（`ID : Client B/c118_株式会社リィツメディカル/01_ブランディング/05_ブランド認知度調査/`）を取り込めばその場で2点になる。**5段階の対応表は定点観測の基準なので変えないこと**
- [ ] **想起の競合に「その他」「あてはまるものはない」が混ざる** — 純粋想起は自由回答なので、受け皿の選択肢まで競合として並んでいる。競合トップ13.6%は「その他」で会社ではなく、実質の競合トップは日本アルコン11.8%。「41社中1位」の41も実際の会社は39社
- [ ] **市場調査の実施日を後から編集できない** — 取り込みダイアログでしか入力できず、未入力だと推移の横軸が取り込み日になる（画面には `(取込日)` と出る）。2026年分は API 経由で 6/12〜6/18 を投入済み
- [ ] **`/mapping`（指標の割り当て）への導線が無い** — 「指標の割り当て」ボタンを「AI考察を再生成」に置き換えたため URL 直打ちのみ。自動割り当てが外れたときに人が直す唯一の手段なので、タイトル横の「…」メニューに戻すか要判断
- [ ] **属性別（開業医/勤務医・エリア）は GT表に無い** — BD1〜BD11 は表側の定義だけで実データは `03_cross_pct` 側。エリア差は大きい（認知：中京・甲信越100% / 北海道・東北・北陸64%）ので、取り込むなら別ファイルの対応が要る
- [ ] **印象一致度をスコアに使うか未決** — `market_surveys.impression_score`（0/20/40/60/80/100）は保存しているが画面にも算出にも出していない。使うなら刻みの粗さを解消する必要がある

### 🆕 レポート整合／AI考察（`feature/survey-report-alignment`・**main反映済み**・2026-08-05 その4）

- [x] ~~**ブランチを main にマージして本番デプロイ**~~ ✅ 2026-08-05 に FF マージ（`fac3803`）・deployment success 確認済み
- [ ] **Cron の同日重複ガードが無い** — 手動記録（`POST /api/brand-score/snapshots`）は同日2回目を409で弾くが、Cron（`/api/cron/brand-score-snapshot`）は無条件 INSERT。手動記録した日に予定日が重なると同じ `snapshot_date` の行が2本入る
- [ ] **Cron の集計期間が30日固定** — `calculateSnapshot(supabase, company_id, 30)` のハードコード。画面で90日を選んでいても自動記録は常に30日で計算される
- [ ] **`calcNextSnapshotDate` の月末ズレ** — 月を単純加算するため起点日が31日だと 1/31→3/3 のように飛び、以降ずっとずれ続ける（`schedule-utils.ts`）。頻度に「任意（Nヶ月ごと）」を足す場合は同時に直すこと
- [x] ~~**アウタースコアに外部調査の取り込み口が無い**~~ ✅ 2026-08-06 に市場調査の取り込みを実装（PR #6）。アウター＝市場浸透0.75＋デジタル接点0.25。印象一致度は「市場の期待と自社イメージ」として画面に出したが**スコアには算入していない**（5項目中いくつ当たったかの分数で、周りの0〜100スコアと単位が違い、1項目の増減で20点飛ぶため）
- [ ] **Cowork のレポート修正を確認する** — 指示書は Drive `c118_RTM/RTM_ブランド戦略会議/260805_インナーブランディング調査レポート_修正指示_v1.md`。スライド10「全60セル（30問×2群）中の最低値」は32問構成での再計算が必要

### 🆕 インナーサーベイ 5段階統一（`feature/brand-penetration-journey`・**main反映済み**）

- [x] ~~**設問別スコアの軸整理**~~ ✅ 2026-08-05 その4で「浸透段階／設問タイプ WHY・HOW・WHAT」の2軸に整理し、領域軸を削除
- [x] ~~**ダッシュボードとサーベイ詳細の軸の不一致**~~ ✅ 2026-08-05 その4でダッシュボードのインナースコアも5段階に変更
- [x] ~~**ブランチを main にマージして本番デプロイ**~~ ✅ 2026-08-05 に `feature/survey-report-alignment` ごと FF マージ（`fac3803`）・deployment success 確認済み
- [ ] **総合スコアの基準混在をどう扱うか決める** — 全32問の単純平均に変更したため、過去スナップショット（WHY35%/HOW30%/WHAT35%）と基準が混在する。移行時点は 62.0 で一致したが偶然。推移グラフに注記を出すか、過去分を再計算するか未決
- [ ] **社内配信サーベイの回答者識別** — 既存2サーベイ（「第1回ブランドサーベイ」90行・「第1回 ブランド浸透度調査」39行）は全回答行の `submitted_at` が同一で、回答者を区別する情報が存在しない。`respondent_id` を採番しても1人に潰れる。**社内配信フロー（`/portal/survey/[id]` → respond API）が提出時刻を同一値で入れていないか要調査**。今後の回答も同じ問題を抱える可能性
- [ ] **現場版を単独取り込みした場合の Q24 上書き運用を決める** — 文言が「名刺交換で強みを伝える」になるため `reference_data.stage='advocacy'` の上書きが必要だが、UIからの設定導線は未実装（DB直接更新の前提）
- [ ] **パターン判定「内向き型」の向きを確定** — 指示書は「推奨 − 行動 ≥ 5」だったが、定義（実践はしているが外に渡せていない）に沿う「行動 − 推奨 ≥ 5」で実装した。今回のデータでは差が出ないが来年ズレる
### 🆕 ブランドオントロジー（未来設計＋カードUI刷新・本番反映済み）

- [x] ~~**push（＝共有・本番デプロイ）**~~ ✅ 2026-07-19 に未来設計11コミット、2026-07-21 にカード刷新一式を push・Vercel Ready。コードとDBが揃った状態。
- [ ] **実機E2E（最重要の残タスク）** — superadmin でログインし、テックブリッジ（デモ）で一周してから ID INC. へ。
  - 未来設計：獲得目標を作る → 実績に測定値を入れる → `verifies` で繋ぐ → 進捗が出る → 提供価値を `target` にする → コピーAIで「目指す」として出る（事実として断定されない）。
  - カードUI：5段構成になっているか／「…」から件数・凡例／未接続チップ→一覧→該当ステップ遷移／「編集する」の畳み・展開／3Dの初期構図で全要素が見えるか・回転/ズーム/ホバー説明バー/クリック詳細／⛶全画面の開閉（リーク有無）／出力テストの2パネルとハイライト。
  - ※**一部は画面操作で確認済み**（2026-07-21）＝テックブリッジで未接続チップ行クリック→Step4焦点パネル→AI提案5件→1件承認で未接続26→24→削除で復帰、関係フォームの種別セレクト9種（communicatedAs 不在）と verifies の端点絞り込み、ID INC. の「AI提案」バッジ18件。**未確認は未来設計の一周（獲得目標→測定値→verifies→進捗→target昇格→コピーAI）と3Dの操作性**。Claude 側のローカルプレビューはセッションが失効すると `/superadmin` に到達できず（パスワード入力は不可）、その間の担保は tsc/build・ユニット・SQL（ロールバック付き）・Nodeからのロジック実行まで。特に**3Dの自動フィット係数**（`VIEW_W*0.40` / `VIEW_H*0.38`）と**ハイライトの効き具合**（`MIN_LEN=4`）は実物を見ないと詰められない。
- [ ] **`philosophy_elements` の `service`（事業内容）分離**（要計画・単独タスク推奨） — 事業内容が理念の器に同居（全社20行・理念要素の27%）。到達判定の根選定・3D配置・プロンプトのすべてが `service` を special-case しており、分類学として濁っている。影響が表示/AI/ツール同期の製品全面に及ぶため、オントロジー構造是正（2026-07-21）では意図的に見送った。
- [ ] **`proof_points.value_proposition_id` 列の DROP** — 裏づけは `evidencedBy` 辺に一本化済み（20260721163027）で全行 null・書き込み経路ゼロ。新コードの本番稼働を確認後に DROP。あわせて `map-data.ts` の `proofFks` 引数など deprecated 読み替えの掃除。
- [ ] **オントロジーの「使わせる」フェーズ（ロジックより優先度が高い）** — 構造の器は整ったが、`promisedTo` 0行（ペルソナが全社で未接続＝約束の相手が体系に無い）・`conflictsWith` 0行（矛盾チェックが構造的に空振り）・未来設計の実運用ゼロ・グラフが実質2社のみ。焦点パネル／構築度スコア／「約束されていないペルソナ」チェックは全てこの穴を埋めるための装置なので、**リィツかテックブリッジで実際にグラフを埋める運用を1周回して、装置が人を動かすか検証する**のが次の一手。
- [ ] **`RELATION_RULES` の粒度**（実害が出てから対応で可） — 現在は kind 単位（`requires` は「理念→獲得目標」）。意味的には「**ビジョン**→獲得目標」が正しく、行動指針→獲得目標も通る。element_type 単位まで絞るにはトリガが理念テーブルを引く必要があり一段重い。
- [ ] コピーAI `body_copy` の maxTokens 上限調整（スモークで末尾が切れた）。
- [ ] **未使用になった依存・関数の整理**（要判断）：`d3-force` / `@types/d3-force` はアプリ参照ゼロ（3D一本化で不要に）。`lib/brand/map-data.ts` の `concentricLayout` も未使用（`buildBrandMapGraph` は現役）。`package.json` を触るため未実施。
- [ ] **superadmin から他社の理念・提供価値を編集する導線**（要判断）：`/admin/brand/*` は `useAuth()` で自社を解決するため、他社を見ている superadmin 画面からリンクすると自分の会社が開いてしまう。現状チップは「登録先の案内」に留めている。

### 🆕 コピーAI／ペルソナビルダー（feature ブランチ・main未反映）

#### ジャーニーUI差し替え（2026-06-20・実装済み・未コミット）
- [x] ~~ジャーニーUI方針：タッチポイント中心化（感情カーブは優先度の注釈に格下げ）~~ ✅
- [x] ~~マルチペルソナ化：`session_data.personas[i].journey_map` 構造へ＋後方互換移送＋connect全ペルソナ書込~~ ✅
- [x] ~~Step4Journey 全ペルソナ集約ビュー：感情グラフ重ね描き／TPプール集約／優先度＝カバー人数×ネガ感情～~ ✅
- [x] ~~フィルタchip：「全員 ⇔ 単体ペルソナ」が感情グラフ・TPプール・Accordionの3箇所に連動~~ ✅
- [x] ~~suggest-journey: 「短い共通ラベル」プロンプトに変更（cov集約が効くように）~~ ✅
- [x] ~~「感情：すべて/ネガのみ」フィルタ削除（相対優先度Highと重複のため）~~ ✅
- [ ] **Lv2タッチポイント分類体系**（`lib/persona/touchpoint-vocabulary.ts` 新設・12カテゴリ・90ラベル前後・**brand_creative カテゴリでID INC.発注機会の間接導線を組み込む**）— 指示書作成済み（`outputs/260620_ペルソナビルダー_Lv2_タッチポイント分類体系_指示書.md`）→ Claude Code に渡す
- [x] ~~**Step2「デモグラフィック」→「ペルソナ生成」改名**~~ ✅（ステッパー＝基本情報/ペルソナ生成/課題・購買行動/ジャーニー設計/確認・出力。2026-06-25 時点で反映済み）
- [x] ~~**管理画面ペルソナとの呼応**~~ ✅（2026-06-25・§3「ペルソナビルダー↔管理画面ペルソナの呼応」参照。Stage1 push済／Stage2'＋Step5は未コミット。5ステップ維持で確定）

#### 元の残タスク
- [ ] 実データでフルパイプライン一周（ID INC.でペルソナ作成→連携→コピーAI）を実施。
- [ ] main 反映・本番デプロイの判断（§開発状態）。`lib/claude-api.ts` モデルhotfixの main 反映も保留中。
- [ ] コピーAI: richなvoice注入（`persona_data` 口癖等を生成器へ）／body_copyトークン上限調整／クライアント画面への開放。
- [ ] リィツメディカル【B】3件（取引施設数・対応スピード実測値・医師の声）を次回打合せで確認→管理画面から追加。


### 🔴 Phase 2（進行中）
- [ ] タイムライン機能の完成
- [ ] KPI管理機能の完成
- [ ] Brand Scoreダッシュボードの改善

### 🟢 UI/導線（フォローアップ）
- [x] ~~ブランドパーソナリティの人格(traits)編集を `/admin/brand/personality` に集約~~ ✅ traits をパーソナリティへ、トーンをバーバルへ移動して整理（2026-06-03）
- [x] ~~ポータルメニュー「感じられ方」のリンク先を /portal/personality（独立ページ）へ確定する~~ ✅ サイドバーを /portal/verbal → **/portal/personality** に変更＋アクティブ判定追加、breadcrumb/dynamic-title に personality 登録、ダッシュボードに「らしさ」4象限概観カード設置。本番デプロイ済み（2026-06-03）

### 🟣 モバイルUX是正（基準v1.0準拠・1バッチずつ verify→deploy）
- [x] ~~batch1 基準確定＋グレー濃色化~~ ✅（235a48f）
- [x] ~~batch2 §3タップ領域44px~~ ✅（f7b35dd）
- [ ] batch3 §1メタ文字の12px未満廃止（`text-[10/11px]→text-xs`・日時14px）。survey5段階caption/KPI密集ウィジェットは幅制約ありで個別確認。例外据え置き＝通知数バッジ・アバター頭文字
- [ ] batch4 カード/ダイアログの title 16-18px＋KPIセットアップ入力16px化
- [ ] phase2 認証画面・スマート名刺(/card)・管理(/admin)を同基準で監査・是正

### 🟠 本番準備
- [ ] RLSポリシー設定（全テーブル）
- [ ] Stripe決済連携
- [x] ~~認証フロー整備~~ ✅ ドメイン認証・承認制参加・サインアップUI刷新・ログイン専用化完了
- [x] ~~認証システム抜本改修~~ ✅ @supabase/ssr 移行・cookieベース・Provider統合（2026-06-02）
- [ ] `flowType: 'pkce'` への変更（別フェーズ。既存セッション全無効化リスクあり）
- [ ] middleware.ts → proxy.ts へリネーム（Next.js 16 deprecation 警告対応）
- [ ] **4ツール無料上限のテスト対応恒久化**（旧: STP無料上限のテスト対応。2026-07-16 に「月に3回」で4ツール統一済み。案①: `@include.bz` 等のホワイトリスト分岐を `lib/tools/free-limits.ts` の判定に追加／案②: `MONTHLY_FREE_LIMIT` を env 化してテスト環境のみ大きい値）。未実装。現状はDB手動リセットで都度対応
- [ ] **`robots.ts` の disallow 非対称を是正**（2026-07-16 発見・優先度低）: 他3ツール（stp/persona/colors）は `/tools/{name}/app/` と `/tools/{name}/auth/` を Disallow しているのに **personality だけ両方漏れ**。SEO 実害はほぼ無い（認証必須ページなので実質インデックスされにくい）が統一のため `app/robots.ts` に2行追加する
- [ ] **`lib/supabase.ts` の module-top-level lazy 化**（2026-07-16 発見・優先度低・潜在リスク）: `export const supabase = createClient()` が モジュール評価時に `createBrowserClient(URL!, ANON_KEY!)` を即時実行。`NEXT_PUBLIC_SUPABASE_URL`/`NEXT_PUBLIC_SUPABASE_ANON_KEY` が未設定な環境で `import { supabase } from '@/lib/supabase'` する module を評価すると落ちる。**現状は Preview に両 env が入っているので実害ゼロ**。他プロジェクト流用時や env オペミス時に再発するので `export function getSupabase()` パターンへの lazy 化を検討（ただし広範に import されているため影響範囲大＝大工事）

### 🟡 Phase 3 残り
- [ ] 理念策定ツール（/tools/philosophy）
- [ ] コピーライティングツール（/tools/copy）

### 🔵 保留
- [ ] **【バックログ・設計済み】管理画面からの表現ルール追加生成（パーソナリティ診断ベース）**
  - **内容**: `brand_personalities`（診断結果）を入力に `tone_rule` を追加生成する API＋UI。診断ツールを一度通した企業が、あとから表現ルールだけ増やせるようにする。
  - **前提（調査済み）**: 診断ツールの連携（`/api/tools/personality/connect`）は既に `governance_rules` へ直接書いている（`rule_type='tone_rule'` / `scope='global'` / `source='personality_diagnosis'`）。ポータルの「表現ルール」もスーパー管理のステップ2も同じテーブルを見ているので、**「スーパー管理で参照する」仕組みは新規に作る必要がない**。
  - **確定済みの設計判断**:
    - 置き場所 = `/admin/brand/personality`
    - 診断未実施の企業では生成ボタンを出さず「先にパーソナリティ診断を」と案内する
    - `source='admin_generated'` を使う。**診断connectは `source='personality_diagnosis'` を全削除→再INSERTする置換方式**のため、同じ source にすると再診断で追加分が消える
    - 企業adminは `governance_rules` にRLSで直接書き込めない（`select` と `superadmin_all` のみ）ため、service_role＋`admin_users` 判定の専用APIが必須
    - 生成は候補提示 → 1件ずつ承認（AI草案パネルと同じ作法。いきなり本登録しない）
    - 役割分担: `draft-extraction`＝禁止語・主張ルール（事業データから）／本機能＝トーンルール（人格から）
  - **着手条件**: 実企業（またはID INC.）が診断→連携を実運用し、ルール追加の実需要が見えたとき。
- [ ] **`governance_rules.scope` は注入絞り込み未接続**（`getGuardrails` に scope 絞り込み機構はあるが呼び出し元が誰も `scopes` を渡しておらず、全ルールが常時注入＝安全側）。設定しても効かないためUIからは撤去済み（DB列・API・機構は温存、新規は `'global'`）。ルールが数十件規模になり文脈別の出し分けが必要になったら、**注入漏れリスク**を設計した上で「接続する／列を廃止する」を判断する
- [ ] RAG（pgvector）によるAIブランドアドバイザー
- [ ] 理解度スコアを `brand_score_snapshots` / スコア推移グラフへ統合（知識も時系列で追う）
- [ ] generate-questions の出題バリエーション微調整（短文ビジョンのTF逐語化・否定形の単調さ）
- [ ] 理解度テストのリマインドメール、再受験対応

---

## 5. 技術メモ・教訓

| 日付 | 内容 |
|------|------|
| 2026-10-27 | **Vercel Functions の既定は米国東部（iad1）** — `x-vercel-id` が `hnd1::iad1` なら、エッジは東京でも関数は米国。東京の Supabase との往復が1回150ms前後になり、1つの API で4〜5回直列に重なる。`vercel.json` の `regions: ["hnd1"]` で DB と同じ東京に置く |
| 2026-10-27 | **メモリだけのページキャッシュは再読込で消える** — 「キャッシュがあれば取り直さない」作りの画面に sessionStorage の保存分をそのまま使うと、引っ張り更新しても古い内容が出続ける。保存分は表示にだけ使い、取り直しの判定は「この読み込み以降に取得したか」で行う（`lib/page-cache.ts` の fresh / stale） |
| 2026-10-27 | **編集フォームに「前回の内容を先に出す」を入れない** — 先に出した古い値の上に、裏の取り直しが入力中の値を書き換える。入れるなら、ユーザーが触った入力欄は取り直しで書き換えない（目標・KPI管理の `periodFormTouched`） |
| 2026-10-27 | **React 19 の createPortal に document.documentElement を渡すと body の中に入る** — `<html>` 直下に置きたいときは、自分で作った div を `<html>` に append してそこへ portal する（引っ張り更新のインジケーター） |
| 2026-10-27 | **effect の依存に state を入れると、変わるたびに後始末が走る** — 引っ張り更新で refreshing を依存にしていたため、離した瞬間に後始末が body の transform を消し、更新中にページが上に戻っていた。タッチ処理から読む値は ref で持つ |
| 2026-10-27 | **shadcn の SidebarProvider は cookie に書くだけで読まない** — 開閉を保つには描画前に読む必要がある。サーバーで cookies() を読むと静的ページが全部動的になるので、head のインラインスクリプトで html に印を付け CSS で閉じた見た目にする |
| 2026-10-27 | **CSS の「新しく現れた要素を動かす」だけではスケルトン後のフェードが効かない画面がある** — 外枠の div が同じだと React は作り直さず中身だけ入れ替える。MutationObserver でスケルトンが消えた描画を捉え、Web Animations で動かす |
| 2026-10-07 | **日本語見出しは keep-all＋文節の `<wbr>`** — keep-all だけだと句読点の無い見出しは端で折れ、overflow-wrap: anywhere は flex/grid の見出しを1文字幅まで縮める（break-word を使う）。BudouX は「ひろげる、と｜どける。」と区切る誤りがあり不採用 |
| 2026-09-23 | **`USING (true)` を外すと、隠れていた別のポリシーが表に出る** — PUBLIC 向けの superadmin ポリシーが、anon が実行権を持たない関数を呼んでいた。これまでは `USING (true)` と OR で結ばれていたので関数の評価まで進まなかった。外した途端に anon の SELECT が **0件ではなく権限エラー**になった。**ポリシーを外したら、残ったポリシーを anon で評価したときに何が起きるかまで実測する**。 |
| 2026-09-23 | **SELECT だけ見て棚卸しすると、書き込み側の `true` を見落とす** — `companies` の DELETE、`profiles`・`news` の UPDATE/DELETE が、ログイン済みなら誰でも実行できた。初期に「ログインしている＝社内の人」という前提で書いたポリシーが、セルフサインアップ導入後もそのまま残っていた。**権限の棚卸しは cmd を問わず `qual` と `with_check` の両方を見る**。 |
| 2026-09-23 | **SQL Editor で public に作った表は、既定で API から丸見え・書き放題になる** — Supabase の既定権限で anon / authenticated に全権限が付き、RLS は無効で生まれる。退避表はアプリから使わないので誰も気づかず、9日間そのままだった。**作った瞬間に RLS 有効化と revoke までを1本の SQL で済ませる**（CLAUDE.md に追記済み）。 |
| 2026-09-23 | **関数の実行権は PUBLIC にも付いている** — `revoke ... from anon` だけでは PUBLIC 経由で呼べてしまう。`revoke ... from public, anon, authenticated` まで書いてから `has_function_privilege` で実測する。**トリガ関数は revoke しても発火は止まらない**（EXECUTE の確認は CREATE TRIGGER 時だけ）ので、API から呼ばせる必要の無い DEFINER 関数は迷わず外してよい。 |
| 2026-09-23 | **単体では無害な公開設定が、別の穴の入口になる** — `element_relations` を anon に全件読ませていたこと自体は表示用の判断だったが、そこから証拠の ID が集まり、入力を検証しない DEFINER 関数と組み合わさって全社の評価を書き換えられた。**権限は表ごと・関数ごとではなく、組み合わせたときに何ができるかで見る**。 |
| 2026-09-14 | **`text-[11px]` を書いても 14px になる（`globals.css` の「本文最低14px」底上げ）** — signup のステップ表示を小さくしても効かず、computed style で気づいた。ステップ進捗バーは除外対象なので **`data-stepper` を付ける**のが正規の逃げ道。除外すると `text-xs` は本来の 12px に戻るので、PC で見た目を変えたくない箇所は `text-sm` を明示する |
| 2026-09-14 | **中央寄せの行のはみ出しは、右端の座標だけ見ると過小評価する** — signup のステップ表示は右端が 10px 出ているだけに見えたが、`justify-center` で左右に均等にはみ出しており実際は 71px 超過（カードの `overflow-hidden` で両端が欠けていた）。**行の必要幅（scrollWidth や子要素の合計）と使える幅を比べる** |
| 2026-09-14 | **文節を `inline-block` でまとめると、1文節が最狭幅の1行より長いと割れる／はみ出す** — 375px で確認した見出しが 320px では文節の中で折れた。**区切りの長さは最も狭い幅（320px）のカード1行で決める** |
| 2026-09-14 | **説明文は、書く前に実装で裏を取る** — 公開文言が実装より広い意味になっていた：インナースコアは実際には**サーベイ回答のみ**（理解度テストは knowledge-gap だけが参照）、コントラストの合否は**明背景の2組のみ**（暗背景は表示だけ）、STP・ペルソナに**画像出力の実装なし**、カラーの CSS は**クリップボードへのコピー**。grep で呼び出し元とテーブルを確認してから書く |
| 2026-09-14 | **ニュース記事の `published_at` は遡及日付のことがある** — news 12件中11件の `created_at` が 2026-06-27 で、`published_at` は4〜7月。「公開当時の仕様」を現行コードで判定せず、**該当ファイルの `git log --follow` と各リビジョンの内容**で確かめる |
| 2026-09-14 | **狭い幅で折り返しを止めると、別の要素が画面外に押し出される** — ヘッダー右を全部 `whitespace-nowrap` にしたら 320px でハンバーガーが画面外に出てメニューに入れなくなった。折り返しを許すと「ログイン」が1文字ずつ縦に並ぶ。物理的に入らない幅では、**代わりの導線がある要素（メニュー内にもあるログイン）を隠す** |
| 2026-09-14 | **文言を差し替えたら、スマホ幅で語の途中の改行を必ず確認する** — 375px で「確／かめる」「ブ／ランディング」「5／名」と語の途中で折れた。PC 幅と grep だけでは見つからない。文言は変えず、`<br className="sm:hidden" />` や区切り単位の `whitespace-nowrap` で折り位置だけ決める |
| 2026-09-14 | **JSX で日本語の文を2行に分けて書くと、句点の後に空白が入る** — 別行に書いた「数字にします。」と「次の打ち手…」の間の改行が半角スペース1つになり、画面に隙間が出た。日本語の文は1行で書く |
| 2026-09-14 | **料金の比較表記は、画面に出す前に自分で割り算する** — 「1人あたり ¥396〜1,980」の上限は10名時の値で想定規模（5〜50名）と合わず、「コンサルの1/10以下」も比較範囲の下限では成立していなかった |
| 2026-09-14 | **ルートを追加した直後の tsc は `.next/dev/types/validator.ts` で落ちる** — dev サーバの型（新ルートを含む）と前回ビルドの `.next/types`（含まない）が食い違うため。ソースの誤りではない。**`next build` を先に通してから tsc を再実行**すれば0件になる |
| 2026-09-14 | **プレビュー画面が非表示だと要素の位置が全部0で返る** — `getBoundingClientRect` が使えず余白を測れない。**`~/dev/include-bz/node_modules/playwright`（Chromium キャッシュ済み）でヘッドレス計測**すると実寸が取れる。当たり判定の18.7px重なりはスクショの目視では分からなかった |
| 2026-09-14 | **中央寄せの絶対配置ナビは、右側に足すたびに取り合いになる** — `absolute left-1/2 -translate-x-1/2` は右クラスタと押し合わず、幅が足りないと重なる。画面幅が Δ 広がっても間隔は Δ/2 しか広がらないので、表示開始幅は**実測値から逆算**して決める |
| 2026-09-14 | **社名はメモリより repo のステータスと実ファイルで確かめる** — 8/31 に「アイディ株式会社が正」とメモリに残したが、9/2 に法人番号で登記商号「ID株式会社」に確定し直されていた。**法務表記を書く前に最新のステータスと実ファイルを見る** |
| 2026-09-14 | **クラッシュで残った git のロックファイル** — `.git/ORIG_HEAD.lock`・`index.lock`（9/9・0バイト）で pull が止まった。**git プロセスが無いことと作成日時を確認してから削除**する（動いているセッションのロックを消すと壊す） |
| 2026-08-31 | **「サイトの正」は1画面のなかでも割れる** — 料金ページのアップセル帯だけプラン副題が古いまま取り残され、同じページの上下で Premium の説明が食い違っていた。**同じ事実を2箇所に書いた時点で、片方だけ直す事故は必ず起きる。**プラン名や区分を変えたら、そのページ内を語で grep して全部拾う |
| 2026-08-31 | **資料と実装が食い違ったら、まず実装を読んで正を決める** — 資料は「Free で PDF出力・掲示反映まで一本道」と書いていたが、`entitlements.ts` は `pdfExport`/`portalSync` とも `free:false` で API も実際に止めていた。**どちらが正しいかは条文ではなくコードが決める。**そのうえで「資料に寄せるか実装に寄せるか」は商品判断として人に返す |
| 2026-08-31 | **実装済みなのに機能一覧に無い機能がある** — マイクロフィードバックは名刺ページで収集し管理画面で集計まで動いているのに、`/features` に載っていなかった（FAQ には言及あり）。**機能を足したときに一覧へ登録する導線が無い**ので、営業資料との突き合わせのような外部視点でしか見つからない |
| 2026-08-31 | **LP（`app/(site)/page.tsx`）は JS からスクロール・寸法計測ができない** — `scrollIntoView` / `window.scrollTo` が効かず、`document.scrollingElement.scrollHeight` がビューポート高と同値で返る。**マウスホイールのスクロールは正常に効く**ので、このページの目視確認はホイール操作で行うこと（プレビューの自動スクロール＋スクリーンショットに頼らない） |
| 2026-08-31 | **「横串」を4枚目のカードで表現しない** — 計測を3つのステップと同じ形のカードにすると、並びの4番目＝次のステップに見える。**形が意味を語ってしまう**ので、横串は「3枚の下に幅いっぱいの帯」で表す。帯の上端に3枚を貫く線を引くと、文章を読まなくても関係が伝わる |
| 2026-08-31 | **構造の指示は根拠ごと書き残す** — 同じ日に「計測が横串」→「発信が横串」→「計測が横串」と2度反転した。結論だけ書いてあると次に触る人がまた迷う。**なぜそうなのかを実装の事実で残す**（インナースコア＝浸透の測定／アウタースコア＝発信の測定／理解度テストは構築のブランドデータを正解キーにする＝計測は3つを参照しないと成立しない）。docs/branding-bz-overview.md にこの根拠を書いた |
| 2026-08-31 | **数え方が揺れる呼称を正準表記にしない** — 「3レイヤー構造」「4レイヤー構造」と行き来していた。3ステップ＋横串1つという形なので**どちらの数字も間違いになりうる**。数を含まない「レイヤー構造」に改め、glossary から「旧称は使わない」の断定も外した |
| 2026-08-31 | **区分を増やすときは「どの説明文がどの区分の話か」まで動かす** — レイヤーを3→4に増やす作業で、見出しだけ足して本文を放置すると「浸透」の説明に「スコア化」が残り、新設した「計測」と中身が重なって区分の意味が消える。**箱を足す前に、既存の本文を1文ずつどの箱の話か仕分ける。** 今回は LP の body 1文と features の機能2件を移動させた |
| 2026-08-31 | **画面の区分を変えたら meta description も直す** — features を4グループにしたのに meta は「構築・浸透・発信を支える機能」のままだった。指示書には無かったが、説明文だけ古い区分で残ると同じ不整合が検索結果側で再発する。**表示と一緒に、そのページを説明しているテキストも探す** |
| 2026-08-31 | **`md:grid-cols-4` は使わない（1枚が狭くなりすぎる）** — 3枚→4枚に増やすとき `md:grid-cols-3` を単純に4にすると、md（768px）で1枚あたり約170pxになり本文が読めない。**`sm:grid-cols-2 lg:grid-cols-4` で中間幅は2列に畳む**。1280px＝4列273px・900px＝2列416px を実測して確認した |
| 2026-08-31 | **同じファイルを別セッションが触っているときは hunk 単位で staged する** — CLAUDE.md の冒頭を直したかったが、末尾に別セッションの未コミット追記があった。ファイル単位で `git add` すると相手の作業まで巻き込む。`git add -p` は対話式で使えないので、**`git diff` の該当 hunk だけをファイルに切り出して `git apply --cached`** する |
| 2026-08-25 | **集計表の「受け皿」はコード付きの行として実在する** — GT表の `q1_AC` に「その他 13.6%」「あてはまるものはない 11.8%」が他社と同じ形式で並んでいた。行の形だけ見ると会社と区別が付かず、競合として拾ってベンチマークの最大値と順位の母数を汚していた。**外部由来の表を機械的に読むときは「値が入っている＝中身がある」と見なさない**。ラベルで受け皿を落とす判定が要る。 |
| 2026-08-25 | **平均で作った指標は、分母が変わると実態が動かなくても数字が動く** — 市場浸透スコアは「スコアが出ている段階の平均」。推奨(20点)の設問が翌年なくなっただけで 52→60 に上がり、「浸透が進んだ」と読めてしまう。**年をまたいで比べる指標は、比較のたびに共通部分だけで計算し直す**。構成が違うこと自体も画面に出して、黙って別物を比べない。 |
| 2026-08-25 | **UI を消すときは、それが唯一の操作手段になっていないか確かめる** — PWA の更新トーストを消すだけだと、`skipWaiting:false` のまま新SWを有効化する手段が無くなり、全タブを閉じるまで古い資産が配られ続ける。見た目を消す変更でも、裏の状態機械のどこに繋がっているかを見る。 |
| 2026-08-21 | **全リクエストの前段に置いた外部通信は、その1回のハングをサイト全体の障害に変える** — middleware が全パスに掛かり、その中で Supabase Auth への往復をタイムアウト無しで待っていた。**Auth 自体は正常（p99 71ms）だったのに**、edge → Supabase 間が一度ハングしただけでログイン不要の LP まで 504 になった。外部が「落ちる」必要すらなく、1回詰まれば足りる。**前段（middleware・共通レイアウト）で外部を呼ぶときは、①本当に全パスで要るのか ②失敗・遅延したときに素通りできるか、を必ず決めておく**。セッション更新のように「できたら嬉しい」処理は、落ちてもページを返すのが正しい。 |
| 2026-08-21 | **Promise を放置してもリクエストは死なない** — タイムアウトを `Promise.race` だけで作ると、待つのはやめられるが通信自体は生き続け、Edge の実行時間を食い続ける。接続を本当に打ち切るには `AbortSignal.timeout` を fetch に渡す必要がある。両方掛けておくと、abort が効かない経路（DNS で止まる等）も race 側で受け止められる。なお **race の敗者に置いた setTimeout も同じ**で、勝敗が決まったら `clearTimeout` しないとタイマーが残る。 |
| 2026-08-16 | **「どこかの会社の管理者か」は認可ではない** — 残存アカウント削除の API は、呼び出し元が管理者であることだけを確かめ、削除対象がその会社のものかを見ていなかった。しかも `profiles.delete().eq('email', email)` に会社の絞り込みが無く、手前の「members に居ないこと」チェックは members を持たない profiles を素通りする。結果、他社の名刺プロフィールを消せた。**company スコープのデータを触る API は「誰か」ではなく「その会社のものか」を確かめる**。 |
| 2026-08-16 | **同じ値のトークンでも、役割が違うなら統合しない** — 色を統合したいと言われて洗い出すと同値が11組あったが、まとめてよいのは1組だけだった。shadcn の `--background`/`--card`/`--popover` が同じ白なのは「いまたまたま一致している」だけで、まとめるとカードだけ色を変えられなくなる。**値の一致は統合の理由にならない。役割が同じかどうかで判断する**。 |
| 2026-08-16 | **内部状態の復旧手段を、原因の分からない人の画面に置かない** — 「『既に登録されています』エラーが出る時に使用」という削除ボタンを契約者の管理画面に出していた。壊れているのはこちらの状態で、直すのもこちら。さらに、片付けたあとは常設メニューから外して画面だけ残す、という置き方もある（発生源が塞がっていれば、常時見えている必要はない）。 |
| 2026-08-16 | **「ずれている」の指摘は、直す前に測る** — スイッチと見出しの上下中心がずれて見えると言われたが、実測すると**箱の中心は 0.3px しか違わなかった**。原因は和文の行ボックスが下側に余白を多く取ることで、**字面の中心が箱の中心より 0.6px 上**に来ること。目分量で「1px 下げる」と逆方向に外していた。`canvas.measureText` の `actualBoundingBoxAscent/Descent` と `Range.getBoundingClientRect()` を突き合わせれば字面中心は出せる。**見た目の指摘ほど、数字にしてから触る** |
| 2026-08-16 | **開閉する領域は条件レンダリングにしない** — `{cond && <div/>}` だと閉じた瞬間にスペースが詰まってページが飛ぶ。**常時マウントしたまま `grid-rows-[0fr]↔[1fr]` で高さを動かす**（中身は `min-h-0 overflow-hidden` の箱に入れる）。⚠️ `max-height` での代用は、閉じ切るまでの速さが中身の量で変わるので使わない。margin も一緒に transition に乗せないと、隙間だけ先に消える |
| 2026-08-16 | **ヘッダーとページの間は context で繋ぐ（`components/portal/portal-search.tsx`）** — ヘッダーに検索を置くと「どの画面で・どんな placeholder で出すか」をヘッダー側が知る必要がある。ここにページ名の分岐を持つと画面が増えるたびに触ることになるので、**検索したい画面が `useRegisterPortalSearch(placeholder)` で名乗り出る**形にした（`PortalSearchProvider` が受け、query を返す）。ヘッダー側は登録があるかどうかしか見ない。パンくず（`lib/portal-breadcrumb.ts`）の `parent` も同じ考え方で、**マップ1箇所に足せば導線が出る** |
| 2026-08-16 | **`p-3` を書いても16pxになる（`globals.css` のカード統一ルール）** — 「角丸＋枠＋`p-3`〜`p-8`」に当てはまる要素はパディングが16pxへ統一される。タイムラインのカードを12pxにしたくて `p-3` に変えても見た目が変わらず、計測して初めて気づいた。**方向指定（`px-3 py-3`）が既定の逃げ道**で、ルール側のコメントにそう書いてある。**効かない CSS に出会ったら、まず `globals.css` の統一ルールを疑う**（角丸12px統一も同じ条件で拾っている） |
| 2026-08-16 | **戻り導線は「パンくず」か「ページ内リンク」のどちらか一方にする** — お知らせ詳細にパンくずの親リンクを足したら、ページ内の「← 戻る」と同じ働きの導線が2つ並んだ。どちらが正か迷わせるだけなので後者を削除した。**新しい導線を足すときは、既に同じ役割のものが無いか画面全体を見てから足す** |
| 2026-08-16 | **パンくずのラベルは遷移先の画面名に合わせる** — お知らせ詳細の親を「お知らせ」と書くとカテゴリ名にも読め、押した先が一覧だと分からない。「お知らせ一覧」に直した。**リンクのラベルは、押した先の画面のタイトルと一致させる** |
| 2026-08-16 | **表の折り返し対策は「固定文言」と「可変長」で分ける** — 列名・バッジは中身が決まっているので `whitespace-nowrap` で足りるが、社名のように伸び続けるものを nowrap にすると表が横に広がって別の問題になる。可変長は `truncate` ＋ `title` 属性（全文はホバー）にする |
| 2026-08-16 | **「1枚にまとめて」は2通りに読める** — カード2枚を1つにする依頼で、最初は「枠を1本にして中を罫線で割る」形を作ったが、狙いは「カードの中にカード」だった。**同じ言葉で違う絵になるときは、既存画面の中から手本を探して合わせる**（今回はポータルの「私たちの『らしさ』」＝グレー地の器＋白カードが正解だった）。作り直しは1往復で済んだが、先に手本を探していれば0往復だった |
| 2026-08-16 | **`{条件 && ( … )}` の中に JSX コメントを置くとビルドが落ちる（再発）** — 説明コメントを `{/* … */}` のまま条件式の括弧の中に置くと root が2つになり「Expected '</', got 'ident'」で落ちる。**教訓として記録済みだったのに同じセッション内で2度繰り返した。** 条件式に説明を足したくなったら、括弧の外（`{条件 && (` の前）に置くか、既にあるコメントブロックに書き足す |
| 2026-08-16 | **Recharts は系列にデータが無くても凡例を出す** — プラン別に系列を絞るとき、`dataKey` の値を null にするだけでは `<Line>` が定義されている限り凡例に名前が並ぶ。「使えないはずの系列名が見える」状態になるので、**`<Line>` ごと条件で出し分ける**。同じ「枠だけ残る」問題をカード単位では直したのに、グラフの系列側で見落とした＝**一度見つけた失敗パターンは、同じ画面の別レイヤーにも無いか探す** |
| 2026-08-16 | **監査も実測で裏取りするまで信じない** — 「無認証ルート27件」と報告したが、実際に塞ぐ段になって11件が偽陽性と判明した。grep は文字列しか見ておらず、`auth.getUser` をラップしたヘルパー（`getAdminContext` / `getMemberContext`）や秘密認証（`BRAND_ONTOLOGY_API_SECRET` の fail-closed）を「認証なし」と誤判定していた。**ルートの安全性は grep ではなくコードを読んで判定する。** 件数を報告する前に、少なくとも数件は開いて中身を確かめる |
| 2026-08-16 | **ゲートは認証の上にしか乗らない** — プラン制限で51箇所にゲートを貼ったが、`generate-questions` は**認証レイヤーそのものが無く**、ゲートを貼る土台が無かった。プラン判定を足しても、誰が呼んでいるか分からないルートでは意味をなさない。**「機能を絞る」作業の前に「本人か」を確かめる層があるかを見る**。今回は51箇所を数えて満足し、認証の有無を数えていなかった |
| 2026-08-16 | **`guardCompanyFeature` はプランを見るが、呼び出し元が誰かを見ない** — `guardCompanyFeature(companyId, feature)` は「その会社のプランで使えるか」しか判定しない。`company_id` をクライアントから受けるルートでは、他社の ID を渡されるとそのまま通る。実際 company-scoped の27件中14件がこの状態で、「ガードしてあるように見えて素通り」だった。**`requireCompanyMember()` を先に通してから** `guardCompanyFeature` を呼ぶこと |
| 2026-08-16 | **プラン設計は「どちらが自社だけで完結するか」で切る** — 計測の split を「basic＝アウター／full＝インナー」で切っていたが、インナーサーベイは自社の社員に配るだけで完結する自己計測、アウター（市場調査）は外部の手配と解釈が要る。**伴走とセットで売るべきなのは後者**なので、Premium＝インナー／Enterprise＝統合＋市場調査に入れ替えた。機能の重さではなく「顧客だけで完結するか」で線を引く |
| 2026-08-16 | **プランを問わず出る画面に、上位プランでしか成り立たない言葉を書かない** — 入力サポートの案内はプランに関係なく出るのに、文面が「担当者がサポートします」だった。専任の担当者が付くのは上位プランだけで **Free には付かない**＝付かない人にも約束したことになる。実態どおり「ID INC. のスタッフ」に直し、同じ性質のプラン変更ダイアログも揃えた。**再発しないよう、両ファイルの先頭コメントに理由ごと残した**（「文面に『担当者』を使わない」）。表記だけ直すと次に触る人が同じ言葉に戻す |
| 2026-08-16 | **プラン分岐は「データを空にする」ではなく「枠ごと出さない」** — スコア推移が Premium に出ていた原因は、`variant=basic` のときに系列データ（total/inner）を null にしていただけで**カード自体は描画していた**こと。結果アウター1本のグラフという中途半端な状態で、Enterprise 限定のはずの機能の枠が見えていた。同じファイルの他8箇所では `isFull` が効いていたので**単なる取りこぼし**。データを削る対処は「見た目は残る」ので、機能の出し分けには使わない |
| 2026-08-16 | **react-day-picker の `{ before, after }` は「範囲外」ではなく「範囲内」** — 過去日と3ヶ月より先を落とすつもりで `disabled={{ before: today, after: today+3mo }}` と1オブジェクトで渡すと、**2日の“あいだ”を指す区間マッチャ**として解釈され狙いと逆になる（過去日が選べてしまう）。正しくは `disabled={[{ before: … }, { after: … }]}` と2つのマッチャを配列で渡す。境界は実機で確認するのが確実（今日〜3ヶ月後の同日まで可・その翌日から不可） |
| 2026-08-16 | **`{条件 && ( … )}` の中にコメントとJSXを並べると root が2つになる** — 説明コメントを `{/* … */}` のまま条件式の括弧の中に置いたら「Expected '</', got 'ident'」でビルドが落ちた。JSX コメントも式の子として数えられるため。**コメントは条件式の外か、要素の内側に置く** |
| 2026-08-15 | **並列の塊のあいだに1本だけ挟まった await は、それだけで1往復** — ポータルのデータ取得は「9本並列 → 1本 → 4本並列」で、真ん中の1本（`personal_goals`）のためにブラウザ→Supabase の往復が丸ごと1回増えていた。その1本が依存していたのは前段の結果1つだけで、後段と同時に投げられた。**並列グループを分ける前に「この await は後ろのグループに混ぜられないか」を見る**。管理画面の集計APIで同じ形を直したのと同じ話。 |
| 2026-08-15 | **同じ情報を2つの実装で見せていると、片方だけ育って食い違う** — セットアップ案内は管理画面がコンパクト版、ポータルが全ステップ版と別実装で、進捗の見え方が2種類あった。1つのコンポーネントに寄せ、面ごとの違い（閉じられるか・戻り方を案内するか）は `surface` プロパティ1つに閉じ込めた。**「同じものを2画面で見せたい」ときは、コンポーネントを分けるのではなく差分をプロパティにする**。 |
| 2026-08-15 | **表示名が「タブ・パンくず・ページタイトル」の3系統に分かれていて、必ずどれかがずれる** — タブ名を3つ変えたが、3回とも3系統が不揃いだった（タブ=スマート名刺／パンくず=スマート名刺／タイトル=アクセス解析、など）。1画面の名前が3ファイルに散っている構造そのものが原因で、**名前を変えるたびに3箇所を grep する運用**でしのいでいる。いずれ1つの定義から3系統を引く形にしたい。 |
| 2026-08-15 | **画面の説明文は、実装の重みと合っているかを確かめる** — ブランドスコアの空状態が「名刺閲覧データでアウタースコアを測定できます」と書いていたが、実際のアウターは市場浸透75%＋デジタル接点25%で、名刺は条件次第で寄与0%（card_enabled オフ／期間内PV30件未満）。案内どおり名刺を配ってもスコアが動かず「壊れている」と受け取られる。**重みを持つ機能の説明文は、重みの定義（ここでは `OUTER_TRACK_WEIGHTS`）と突き合わせる**。 |
| 2026-08-15 | **「◯◯する」という導線は、その動詞ができるページに送る** — 「名刺を配布する」が `/admin/members`（アカウント管理）を指していた。配布に使う QR の一括/個別ダウンロードは `/admin/card-template` にあり、遷移先では配布できなかった。ラベルの動詞と遷移先の機能が一致しているかは、リンクを足すときに毎回確かめる。 |
| 2026-08-15 | **`rounded-xl` はデザイントークンに連動していない** — `tailwind.config.ts` は `lg: var(--radius)` / `md: calc(--radius - 2px)` / `sm: calc(--radius - 4px)` を定義しているが、**`xl` は Tailwind 既定の 12px 固定**。shadcn の `<Card>` が `rounded-xl` なので、カードだけが `--radius` の外側にある。**トークンで揃えたつもりでも、使っているクラスがトークン由来か確かめる。** |
| 2026-08-15 | **却下された変更をコミットしてしまった** — ユーザーが中断した編集のあと、`python3 ...`（判定つき）と `git commit` を**別行**に書いたため、判定が失敗してもコミットだけが実行された。結果、コミットメッセージと中身が食い違う履歴（`99f2bb0`）が残った。**中断・失敗でコミットまで到達しないよう、判定とコミットは同じ `&&` チェーンに繋ぐ。** |
| 2026-08-15 | **小さい文字は globals.css が 14px に底上げしている。ただし列挙漏れがある** — `:is(.text-xs, .text-[9px], .text-[10px], .text-[11px], .text-[12px], .text-[13px], .text-[0.8rem])` を 14px に上げるルールがあり、`text-[12px]` と書いても **14px になる**（button・タブ・svg 配下だけ除外）。一方 **`text-[10.5px]` や `text-[11.5px]` は列挙に無いので素通りする**ため、0.5刻みを使った箇所だけ本当に小さく出る。実際サポートカードで「説明文（12px指定→14px）が見出し（11.5px→11.5px）より大きい」という逆転が起きた。**サイズを指定する前に、その値がこのルールの対象かを確かめる。** どうしても12pxにしたい場合は inline style で上書きする（クラスでは勝てない）。 |
| 2026-08-15 | **出し分けを1箇所に足しても、入口が別なら直らない** — セットアップ中の着地先を「進捗タブ」にする改修で、サイドバーとタブバーには出し分けを入れたが、**ポータルからの入口（`/admin` への静的リダイレクト）だけが素通り**していた。同じ判断を使う場所が3つあるとき、2つ直して満足すると残り1つが必ず表に出る。**「その状態を使う場所」を先に数え上げてから直す。** |
| 2026-08-15 | **CSS 変数は「どこで使うか」で値が変わる。同じクラスでも場所が違えば別の色になる** — ポータルに置いたカードで管理画面と同じ色を出そうとして2回外した。`--sidebar-background` は **3段**で定義されている＝`:root`（18%）／`[data-portal]`（明るいグレー・globals.css）／`AdminDataProvider` が SidebarProvider へ渡すインライン（21%・**これが実際の管理画面**）。`bg-sidebar` を使うと2段目を、`:root` の値を直書きすると1段目を拾い、どちらも実物と一致しない。**トークンを別の文脈へ持ち出すときは、上書きが何段あるかを先に数える。** |
| 2026-08-15 | **クラスの効きを試すなら、実際に置く場所の内側で測る** — 上の件で `document.body` 直下に要素を差し込んで`getComputedStyle` を見ており、「合っている」と誤って報告した。実際のカードは `[data-portal]` の内側にあり、そこでは別の値になる。同様に、ソースに `hover:` 付きでしか無いクラスを裸の名前で試すと「生成されていない」と誤診する（`hover:border-ds-app-accent-hover` で実際に起きた）。**検証用の要素は、本番と同じ祖先・同じ形で置く。** |
| 2026-08-15 | **「既定値が入っているカラム」は完了判定に使えない** — オンボーディングの「ビジュアル登録済み」を `companies.brand_color_primary is not null` で見ようとしたが、この列は `DEFAULT #000000` で**全社が最初から true**。実データで空の会社（TAKUMI/CTD）まで true になって初めて気づいた。同じ形で `invite_links` 単独も危うい＝招待リンクを使わず直接メンバーを追加した会社（テックブリッジ）が未完了になる。**判定に使う前に、空の会社と充実した会社の両方で実データを引いて、真偽が割れることを確かめる。** |
| 2026-08-15 | **ds系トークンに不透明度修飾（`/10`）は効かない** — `--ds-app-accent` は hex 値の CSS 変数なので、`bg-ds-app-accent/10` は**透明**になる（computed style で確認）。淡い階調が要るときは素の `bg-blue-50` を使う。アプリ面の生 blue 58箇所のうち53箇所が淡色なのはこの構造的な理由で、統一漏れではない。逆に**値が同じ中間色の直書き**（`border-blue-700` = `--ds-app-accent-hover`）はトークンに寄せる。なお生成されるのは `hover:` 付きのクラスだけなので、裸のクラス名で効きを試すと「効かない」と誤診する。 |
| 2026-08-14 | **「セッション内でだけ覚える」をフック内 state で書くと、ほぼ発火しない** — セットアップ完了の通知を「未完了→完了に変わった瞬間」に出す実装で、基準値をフック内の state/ref に置くと**一度も鳴らない**。最後のステップを終える動線（お知らせ＝`/admin/announcements`、招待＝`/admin/members-portal`、投稿＝`/portal/timeline`）はいずれもページ遷移を跨ぐため、戻ってきたときには新しいフックが「初回観測＝既に完了」と判断して黙るから。**モジュール変数に置くと remount を跨いで覚えていられ、リロードで消える**＝「セッション内・メモリのみ」という要件を満たしたまま実際に鳴る。ただし**グローバル1値にすると別企業を跨いだときに誤発火する**ので `Map<companyId, boolean>` にする。「メモリのみ」の置き場所は state だけではない、という話。 |
| 2026-08-14 | **「定義してテストも書いた」と「実際に呼ばれている」は別** — `MAX_MEMBERS` は entitlements に定義され `getMaxMembers` のテストまであったのに、呼ぶ場所がテスト以外に1つも無く、全プランで人数が青天井だった。料金ページには「50名」「300名」と書いてあるのに効いていない状態。**上限・制限のたぐいを足したら、grep して呼び出し側があるかを必ず確かめる**。テストが通っていることは実装が使われている証拠にならない。 |
| 2026-08-14 | **RLS で保護されたテーブルを anon で読むと、重複排除のような「無ければ書く」判定が常に通ってしまう（3回目）** — 名刺の閲覧記録は5分の重複排除を持っていたが、直近アクセスの確認を anon クライアントで投げており、SELECT ポリシーが authenticated 限定だったため常に0件＝「直近アクセス無し」と判定してリロードのたびに記録していた。エラーが出ないので誰も気づかない。**RLS 下の読み取りは「0件」と「読めない」を区別できない。判定に使う読み取りは service_role で行い、読み取り失敗はログに残す**。 |
| 2026-08-14 | **ローカル開発と Preview は本番の Supabase を見ている＝開発中の操作が顧客の数字になる** — `card_views` の216件が localhost 由来だった。アクセスログ・利用回数など「実際に使われた回数」を記録する API は、`VERCEL_ENV`/`NODE_ENV` で本番だけ記録するようにする。記録した数字がスコアの材料になっている場合、汚れはスコアごと嘘になる。 |
| 2026-08-14 | **画面はプランで分岐しているのに、データ取得だけがプランを見ていないと無関係なエラーが出る** — プラン外の会社でサーベイ管理を開くと、アップセル面の上に「サーベイ一覧の取得に失敗しました」が重なっていた。取得の useEffect が `companyId` だけを見て走り、403 を受けて必ず失敗するため。**ゲートは描画と取得の両方に置く**。なお `company` は `companyId` より後に届くので、両方揃うまで待ってから判定しないと「プラン外」と誤判定して永久に取得しなくなる。 |
| 2026-08-14 | **配色は「置く面の明暗」とセットで持つ** — ロックバッジは暗い面用の配色（`text-green-200` 等）を面に関係なく使っており、明るいポータルのサイドバーでは鍵が地色に溶けて「枠だけあってアイコンが無い」ように見えた。描画はされている。同じ部品を明暗どちらの面にも置くなら、`tone` のようなプロパティで明示的に切り替える。 |
| 2026-08-14 | **Tailwind の content グロブに `lib/` が無く、`lib/` にしか無いクラスは CSS に生成されていなかった** — サイドバーのプランバッジが「薄い紫地に薄い文字」で読めなかった原因は配色ではなくビルド設定。配色定数 `PLAN_TONES` は `lib/billing/plan-display.ts` にあるが、content は `app/` と `components/` だけを走査していたため `text-purple-800` が生成されず、文字色がサイドバーの明るい文字色を継承していた。**他プランのバッジが読めていたのは `text-green-800` / `text-amber-800` がたまたま `app/` 側でも使われていたからで、偶然に助けられていた。**クラス名を定数として持つファイルは必ず content に含める。`lib/brand/rule-display.ts` の遵守レベル配色も同じ理由で効いていなかった。 |
| 2026-08-14 | **並行セッションが「参照する側」だけコミットして HEAD が壊れる** — `plan-gate.tsx` は別セッションが commit したが、そこが import する `PLAN_TONES_ON_DARK` はこちらの未コミット作業ツリーにしか無く、**HEAD 単体では TS2305 でビルドが落ちる状態**だった。ローカルは作業ツリーを見るので `tsc` も dev サーバも通ってしまい気づけない。**同じ repo を複数セッションで触る日は、push 前に `git stash` して HEAD 単体で `tsc` を通す。** （既出の「ローカル build は未コミット作業ツリーを見るので通ってしまう」と同じ穴。今回は他セッション由来という新しい入口だった） |
| 2026-08-14 | **RLS で書き込みを止めると、UI は「成功した」と嘘をつく** — supabase-js の `.delete()` / `.update()` は `.select()` を繋がない限り影響行を返さず、**RLS で 0 行になっても `error` は null**。そのため管理画面の「メンバーの目標を削除」は削除できていないのに成功トーストを出していたし、いいね解除は DELETE ポリシーが無いまま何年も動いていなかった（0行がエラーにならないので誰も気づけない）。プランゲートを RLS に載せる前に、`.select('id')` で影響行を受け取り 0 件を「権限がありません」として扱う形に9箇所を統一した。**書き込み系に RLS 条件を足すときは、UI 側が 0 行を検出できるかを先に確認する** |
| 2026-08-14 | **同じ判定を2箇所に書くと、片方だけ直す日が必ず来る** — プラン判定はアプリ（`entitlements.ts`）と RLS（`company_plan_allows()`）の両方に必要だった。ブラウザから supabase-js で直接書くテーブルには API ゲートを差せないため。二重実装は避けられないので、①RLS 側は10ポリシーに式を撒かず SQL 関数1本に集約 ②`entitlements.ts` の該当 feature に「RLS 側にも同条件あり（migration 名）」の相互参照コメントを置く、の2点で「両方直す」を思い出せるようにした。同じ理由で `BrandScoreView` は basic/full の2ファイルに割らず `variant` の条件レンダリングにしている |
| 2026-08-14 | **権限は安全側（free）に、課金事故は顧客側に倒す** — `getEffectivePlan` は company が無い・未知のプラン名なら free を返す（安全側）が、`plan_expires_at` が壊れた文字列のときだけは契約プランのまま返す。値の不備で有償顧客の機能を止めるのは事故だから。**「安全側」は一律ではなく、誰が損をするかで向きを決める** |
| 2026-08-14 | **指示を実装を読まずに名前で決めると、経路ごと塞いでしまう** — 指示書は `/api/portal/oauth-gate` を「standard 以上」としていたが、実体は**どの企業にも紐づかない孤児 auth ユーザーを削除する**経路だった。プランで止めると free 企業のメンバーが Google ログインできなくなる。同様に `shared-profile` は GET（構築ツールのプリフィル）と PATCH（本体への書き戻し）で意味が違うため、PATCH だけを止めた。**ゲートを貼る前にそのルートが何をしているかを読む** |
| 2026-08-14 | **【その後解消】この「4本しかない」状態は `37cd848` で9本に揃えた**（announcements / survey / market_survey / quiz / ci_manual を追加）。サイドバーの出し分けも href の直書き分岐をやめ、項目側の `toggleKey` に持たせた＝項目が増えるたびに分岐を書き足す形だったのが抜けの原因だったため。 |
| 2026-08-14 | **「とりあえずトグルで切って凌ぐ」と決める前に、そのトグルが何を覆っているかを数える** — プラン制限（Phase 1〜3）が入るまでの暫定策として「Free 企業は機能トグルをオフにする」が浮かぶが、トグルは `timeline`／`kpi`／`card`／`learning` の4本しかなく、**サーベイ結果と市場調査は対象外**（`survey_enabled` は未実装）。さらに `isPortalPageVisibleForRole` の `if (isAdmin) return true` で管理者には区分設定も効かない。**暫定策の適用範囲を確認せずに「運用でカバーできる」と判断すると、塞げていない穴を塞いだつもりになる。** 現に効いているのは承認制だけ、という事実まで降りて初めて安全度が分かる。 |
| 2026-08-14 | **「遅い」の原因はデータ量ではなく往復回数のことがある** — ブランドスコアの表示が遅く、11,760行のリィツが重いのだと思い込みかけた。ところが回答が39件しかない ID INC. でも同じだけ遅い。集計APIが独立した問い合わせを1本ずつ順番に待っており、Supabase への1往復およそ0.2秒が単純に積み上がっていた（outer-score は7回直列＝約1.5秒）。**行数を疑う前に、直列に await している問い合わせの数を数える**。データ量が違う会社どうしで同じだけ遅ければ、それは往復回数の問題。 |
| 2026-08-14 | **`{score: null, message}` のような「データが無いときの別形」は、使う側すべてでガードが要る** — inner-score API はサーベイ0件の会社に `scores` キーの無い応答を返す。管理画面とポータルのサーベイ結果画面はガード済みだったが、新設した `BrandScorePortalSection` だけ漏れていて、`innerScore.scores.total` で TypeError → エラー画面になった（TAKUMI 等8社が該当）。**既存画面が同じAPIをどう受けているかを見てから新しい呼び出し側を書く**。型が `any` 相当だと TS も止めてくれない。 |
| 2026-08-14 | **auth スキーマは PostgREST に公開されていないので、最終ログインはクライアントから読めない** — `auth.users.last_sign_in_at` を `supabase.from(...)` で引こうとしても届かない。service_role の `auth.admin.getUserById` を使う API を立てる必要がある。また `profiles`（名刺の従業員）には `auth_id` が無く、`members` が `profile_id ↔ auth_id` を繋いでいる。**「従業員のログイン状況」は profiles 単体では出せない**という前提を先に確かめる。 |
| 2026-08-06 | **機能を消しても、その機能を売っている文章は消えない** — 「部署別ヒートマップ」は `48283cd refactor: ブランドスコアから部署別スコアの表を削除` で実装が無くなっていたのに、料金ページ・FAQ・機能ページ・トップの4ファイルに記述が残り、**実装のない機能を売り続けていた**。しかも本セッション序盤の Phase 0 調査（削除前）では実在を確認していたため、その記憶のまま「実装済み」と説明してしまい、北川さんの「そんな機能実装してる？」で初めて露見した。**UI コンポーネントを削除する PR では、その機能名で公開ページを grep する**（`grep -rn "<機能名>" app/\(site\)`）。同種の危険は「ギャップ分析」にもあり、画面上の名前は「共感 × 知識 ギャップ」で料金ページの表記と一致していない |
| 2026-08-06 | **プラン構成を変えたら、機能名だけでなく「その機能を前提にした説明文」も虚偽になる** — 計測を Premium → Enterprise へ移した際、features の行を移すだけでは足りず、Premium の description「社員が学び、理解し、体現する仕組みと、**それを数値で追う計測基盤**」が残ると計測を含まないプランで計測を謳うことになる。同じ理由で FAQ の「ブランドスコアは Premium プランでご利用いただけます」も虚偽になる。**プランから機能を抜くときは、features 配列だけでなく description・subtitle・FAQ・トップ・機能ページを横断で洗う**。今回は北川さんが指示書で「description 書き換えは必須」と明示していたため取りこぼさずに済んだ |
| 2026-08-06 | **`readOnly` のような「見せる/見せない」の真偽値は、行き先まで一緒に消してしまう** — `BrandScoreView` は管理画面とポータルで共有しているが、リンクを `!readOnly &&` で囲んで href を直書きしていたため、ポータルに**別の行き先のリンクを出す**という選択肢が構造上取れなかった。`innerLink` / `outerLink` を `{href,label} | null` の props にし、未指定なら従来挙動へフォールバックさせて解決。**共有コンポーネントで「出す/出さない」だけを持たせると、後から「別のものを出す」が足せない**。リンク先の判断（区分で見られるページか）は呼び出し側に持たせるのが正しく、そうしないとコンポーネントが認可の知識を持ち始める |
| 2026-08-06 | **「既定値を決めた」ことと「既存行に既定値が入った」ことは別** — 区分の既定を staff にすると決め、UI とヘルパーを直して push したが、migration を当てていないので既存行は `role_category = null` のまま。サイドバーの分岐を `roleCategory === 'staff'` と書いたため、null が else に落ちて「従業員」ラベルが出続けた（`memberRoleLabel(null)` のフォールバックを従業員にしていたので、一見それらしく見えて原因が分かりにくい）。**列の既定値に依存する分岐は、SQL を当てるまで null が来る前提で書く**。判定は `isStaffRole`（`role == null || role === 'staff'`）のような**ヘルパー1本に寄せて、直接比較を散らさない** |
| 2026-08-06 | **「管理者は常に表示」の抜け道があると、出し分けの設定を自分では検証できない** — 区分ごとの表示設定で従業員を off にしても、北川さん（admin かつ role=staff）には全ページ見えたまま。`isPortalPageVisibleForRole` の先頭に `if (isAdmin) return true` があるため。仕様としては維持と判断したが、**この手のバイパスを入れると、設定を作った本人が効きを実機確認できなくなる**。検証には非 admin のアカウントが要る、と分かる場所（設定画面の注記）に書いておく |
| 2026-08-06 | **RLS で保護されたテーブルをクライアントから読むと、エラーも出ずに空が返る（同じ穴に2回落ちた）** — `admin_users` の SELECT ポリシーは `auth.uid() = auth_id`（自分の1行だけ）。クライアントから `select().eq('company_id', …)` しても他人の行は返らず、管理者列が**全員 OFF に見えていた**。同じ日に `brand_score_snapshots` でも「前回記録日 —」で同じことが起きており、そちらは `catch` で握り潰していたため気づけなかった。**RLS のあるテーブルを一覧表示する用途で読むときは、必ず service_role の API を通す。** クライアントから読んでよいのは「自分のデータ」だけ |
| 2026-08-06 | **スカッシュマージを続けると、同じ内容なのに履歴がずれて競合になる** — #6〜#8 を squash merge した結果、main とブランチに同じ内容が別コミットとして存在し、PR #9 が CONFLICTING になった。中身の衝突ではないので、`main 固有のファイル・内容がゼロ`であることを確認したうえで `git merge -s ours origin/main` で履歴だけ繋いだ（**merge 前後の tree ハッシュ一致を確認**）。`-s ours` は相手側の変更を黙って捨てるので、**「相手に固有の内容が無い」ことを確かめずに使わない**。長い feature ブランチを使い回すなら、squash ではなく通常マージにするか、マージのたびにブランチを切り直すほうが安全 |
| 2026-08-06 | **導出できるものを人に入力させない** — 市場調査の「反映する/止める」は、どの調査が現行かを人に切り替えさせる手作業の帳簿だった。実施日が入っていれば「最新で3段階以上スコアが出ているもの」で決まる。同様に、一覧のバッジも保存値ではなく状態から出す形に変えた。**状態から決まるものを状態として持つと、来年の調査を取り込んだ瞬間に自動で入れ替わる** |
| 2026-08-06 | **同じ数字を2箇所で計算しない（コンポーネント化の判断）** — ブランドスコアを管理画面とポータルで共用するとき、総合スコア・5段階の並び・推移グラフの行という派生値をどちら側に置くか迷ったが、**コンポーネント側に持たせた**。呼び出し側で計算すると、片方だけ直したときに同じサーベイが画面ごとに違う点数になる。インナースコアの算出も `computeSurveyScores` に切り出してスナップショットと推移APIで共通化した |
| 2026-08-06 | **ローカルの `npm run build` は「未コミットの作業ツリー」を見ているので、コミット漏れを検出できない** — `page.tsx` で `SnapshotScheduleCard` に `recordSlot` を渡す変更だけをコミットし、受け取る側のコンポーネントを staging に入れ忘れた。作業ツリーには両方あるためローカルビルドは通り続け、**Vercel が committed tree でビルドして初めて型エラーになった**。マージ直前に気づけたのは PR の check を見たため。`-A` を使わず対象ファイルを明示指定する運用（別セッションの作業を巻き込まないため）では、**props を足したら渡す側と受ける側の両方を staging に入れたか確認する**。あるいは push 後に CI のグリーンを待ってからマージする |
| 2026-08-06 | **「未計測」と「0点」を混ぜると、測っていないことが低評価として集計される** — アウタースコアで、名刺のPVが3件しかない会社の「関心度0点・遷移率0点」がそのまま加重平均に入り、市場浸透79点の会社のアウターが50点になっていた。スマート名刺をオフにしている会社は名刺ページ自体が非公開なので、アクセスが無いのは当たり前。**測れないものは null にして分母から外す**（5段階の `absent`／`unmapped` を分けているのと同じ考え方）。同じ理由で、GT表のパーサも読めない値は 0 ではなく null にしている |
| 2026-08-06 | **「各企業認知者ベース」の設問は、母数の小さい会社が順位を壊す** — ブランド認知度調査のロイヤリティ設問で、n=27 の 81.5%（22人）を n=182 の 78.0% と同じ土俵で並べたため「12社中2位」と出た。調査会社のレポートは1位。認知率が低い会社ほど分母が小さくなるので、**%だけを並べると無名の会社が上位に来る**。調査票が N数一覧のページをわざわざ置くのはこのため。`MIN_BENCHMARK_BASE_N=50` で切ったところレポートと一致した。母数が読めないセルは判断材料が無いので残す |
| 2026-08-06 | **設問の種類が違う数字を、同じ物差しで比べさせない** — 純粋想起（何も見せずに社名を書いてもらう）は第1想起なら全社の合計が最大100%にしかならず、41の回答に分散すれば平均は2.1%になる。助成想起の認知83%と並べると「想起が低い」と読めるが、低さは市場の評価ではなく割り算の構造。段階ごとに変換式を変え（想起は10%で50点・30%で100点）、AI考察のプロンプトにも明記した。**同じ画面に%とスコアが並ぶときは、どちらで比べるのかを本文に書く** |
| 2026-08-06 | **点数にできるからといって点数にしない** — 市場が重視する上位5項目のうち自社イメージでも上位に入る数を「印象一致度」として0〜100で出したが、実体は5分の3＝60。同じ画面の 79.0／91.0 とは単位が違い、1項目の増減で20点飛ぶ。**定点観測に使えない数字を、使える数字の隣に置かない**。順位の対比表だけを残し、点数は表示から外した（DBには保存してある） |
| 2026-08-06 | **系列色は印に、文字は黒に** — アウターを緑にした流れで凡例やリンクの文字まで系列色にしたところ、青と緑の文字が並んで系列名そのものが読みにくくなった。識別は左の色印が担うので、**文字は本文色のまま**にする。同様に、SD法の対義語を右端に置くとバーの空白が「対義語側」に見えるが、実際その大半は「どちらともいえない」（革新的な22.0%の残りは、古くさい7.1%と中立70.9%）。**引き算で読めてしまう置き方をしない** |
| 2026-08-05 | **同じデータの「切り方」が2つあると、矛盾していないのに矛盾して見える** — クライアントのレポートは30問を設問番号の並びで4領域に切り「行動体現3.37が最低」、画面は意味で5段階に切り「理解57.1が最低」。**どちらも正しく、原因は Q24「自部門の貢献を説明できる」が並び順では行動体現の塊に入るが意味は理解であること**。数字が合っているかを検算しても発見できず、両方の集計を並べて初めて分かった。**同じ指標を2箇所で見せるなら切り方も揃える**か、揃えられないなら食い違いの理由を書いておく。今回は画面を正本として軸を5段階に一本化し、レポート側の修正指示を別途作成した |
| 2026-08-05 | **AIに数値を語らせるときは「与えられた数値だけを使う」と縛り、出力を全件検算する** — サーベイ詳細のAI考察は、集計済みの値だけを JSON で渡し、プロンプトで新しい数値を作らないよう明示した。生成後に 10.9pt差・15.6pt差・19.4pt差・149人中32人・Q24 2.89 の全てを画面の実測値と突き合わせ、捏造ゼロを確認。**検算しない限り「もっともらしい数字」は混入し得る**前提で運用する。あわせて生成結果は DB に保存して未生成時のみ自動生成＝表示のたびにAPIを叩かない |
| 2026-08-05 | **「クリア」「達成」のような達成感のある語は、単なるしきい値判定に使わない** — 通過率の説明を「そこまでの段階を全部クリアした人の割合」と書いたところ、北川さんから「できちゃってるってことでしょ？」と指摘。実際は各段階の平均が3.5点以上かという線引きにすぎず、3.5は5点満点では「まあまあ」。**認知51.8%が「半分の人はもう認知の課題を終えた」と誤読される**。「平均3.5点以上だった人の割合」と事実だけを書く形に直した |
| 2026-08-05 | **PostgREST の行数上限は「エラーにならない」ので最も危険な部類のバグ** — `.select()` に上限指定が無いと既定1000行で黙って切られ、集計が「先頭1000行だけの値」になる。**件数もエラーも返らない**ため、画面には一見それらしい数字（実例: 33件）が出て気づけない。既存サーベイが6人×15問=90行だったため2年近く顕在化せず、243名×30問=7,290行の取り込みで初めて露見（約1.1pt のズレ・毎日3時の cron も影響下）。**集計クエリは全件取得を明示する**（`lib/brand-score/fetch-all-rows.ts`）。「1000件」という数字を見たら上限を疑う |
| 2026-08-05 | **丸めた値を再集計すると誤差が拡大する** — API が設問ごとの平均を小数2桁に丸めて返し、画面側がその値で加重平均を取っていたため、設問1問だけのマスで実測と 0.1 ずれた。0〜100換算は25倍なので**丸め誤差 ±0.005 が ±0.125 に増幅**する。設問数の多い段階スコアは誤差が相殺されて一致したため、発見が遅れた。**再集計される可能性がある値は表示用に丸めず、丸めは描画時に行う** |
| 2026-08-05 | **「1人=1レコード」の手がかりが無いテーブルで人数を数えると静かに間違う** — `brand_survey_responses` は匿名設計で回答者IDを持たず、人数を「行数 ÷ 設問数」で推定していた。職種別にフォームを分けた取り込み（BO版30問／SP版30問→マージ後32問）では各群が全設問に答えないため、実数 243/149 が 228/140 になっていた。**その群が実際に回答した設問の種類数で割る**のが正しい。ただし1つの役職群が複数の設問セットにまたがると、この推定自体が成立しない（368 vs 392）。**人数を主役にする指標を作るなら `respondent_id` を持たせる**（暫定で `submitted_at` をキーにしたが、同一秒の複数提出で1人に潰れる。実際に既存2サーベイは全行同一タイムスタンプで回答者を区別する情報が存在しなかった） |
| 2026-08-05 | **リンクの受け皿が無いと、認証は成功しているのに何も起きない** — Supabase の Site URL がマーケLP（Supabase クライアントを読み込まない）だったため、パスワードリセット／マジックリンクのトークンが誰にも拾われず捨てられ、トップページが開くだけだった。**リンク自体は正常**で、supabase-js は「クライアントが生成されたときに URL のハッシュを読む」ので、クライアントの無いページに飛ばすと無言で失敗する。`resetPasswordForEmail` の `redirectTo` を明示して Site URL 設定に依存させないのが確実 |
| 2026-08-05 | **クライアント描画のページは `curl` で検証できない** — デプロイ反映の確認で `/admin/login` を curl したが文言が0件で「未反映」と誤判定しかけた。実際は `checkingSession` 中スプラッシュを返す設計で、HTMLソースに本文が含まれないだけだった。同様に「POSTが405を返す＝ルートが存在する」も誤りで、**存在しないパスでも405が返る**。**反映確認は実ブラウザで実物を見る** |
| 2026-07-21 | **未コミットのまま長時間持つと並行セッションの `git reset` で消える** — 3Dビューの実装一式（新規ファイル含む）が別セッションの `reset: moving to HEAD` で消滅し、作り直した。git に入っていない作業は復旧できない。**並行作業がある前提で、区切りごとに即コミットする**（以降この運用に切り替え、実際に守れている） |
| 2026-07-21 | **「初回の値で確定」させると非同期の後追いで壊れる** — 「編集する」の開閉を最初の `onStatusChange` で latch していたが、`inspection` は後から確定するため初回は必ず未完了。結果、完了しても開いたままだった。**非同期で確定する値に依存する初期化は、確定するまで追従させる**（ユーザー操作があればそちらを優先） |
| 2026-07-21 | **番号で並ぶUIは番号ハードコードが必ず腐る** — ウィザードにステップを1つ挿入/削除するたび、`gotoStep(4)`・`activeStep === 5`・`step <= 5`・案内文の「ステップ5」が一斉にズレた（実際にクイックアクションが別ステップを指すバグが発生）。**`STEPS` から `LAST_STEP` を導出し、他所のマッピングも定数経由にする** |
| 2026-07-21 | **ID を人に見せない（見せるなら「内部ID」と明示）** — 達成条件と測定値で `metric_key` を手入力させていたため、目標と測定値でキー・単位がズレると黙って「判定不能」になっていた。**辞書テーブル（`metric_definitions`）を置いて名前で選ばせ、キーと単位は定義から自動で埋める**と、不一致が原理的に起きなくなる |
| 2026-07-21 | **「データ不足」と「条件を満たさない」を混同しない** — aggregate 判定で、一致する測定値が0件でも `latest` なら `NO_MEASURED_DATE`（測定日がない）を返していた。原因の違う2つが同じ文言になると利用者は直しようがない。**母集団を先に作り、空なら NO_MATCHING_MEASUREMENT、母集団はあるが日付が無い場合だけ NO_MEASURED_DATE** |
| 2026-07-19 | **`select` に列を足し忘れると絞り込みが黙って空になる** — `governance_rules` の select に `rule_type` が無いのに `r.rule_type` でフィルタしていたため `bannedTerms` が常に `[]`（禁止語チェックが無言で無効化）。エラーにならないので気付けない。**フィルタに使う列は必ず select に含める＋抽出は純粋関数に切り出してテストを書く**。合わせて実在値の確認も必須だった（`discouraged_expression` は存在せず、正しくは `banned_word` / `claim_rule` / `compliance_rule` / `tone_rule`） |
| 2026-07-19 | **ハッシュはDB側で算出する** — 人間判断の override 失効判定に使う `rule_hash` は `achievement_rule::text` の sha256 を DB（トリガ＋RPC）で計算する。アプリ側で JSON を直列化すると**キー順や空白の差でハッシュがぶれて誤失効**する。RPC は SECURITY DEFINER＋service_role のみに絞る |
| 2026-07-19 | **テストの substring 一致は文言衝突に注意** — 「current VP は ASPIRATION に入らない」の assert が、注記文言「移行候補・まだ**現在の約束**ではない」に引っかかって偽陽性で落ちた。プロダクト側の文言を変えて解消。`includes()` で否定を検証するときは、他の行に同じ語が現れないか確認する |
| 2026-07-19 | **プロンプト改修は「0件なら従来と完全一致」をテストで固定する** — ASPIRATION ブロックは素材0件なら注入せず、`buildCopySystemPrompt` の出力が従来と**文字列完全一致**することを assert。既存企業への影響ゼロを構造的に担保できる |
| — | supabaseクライアントのauth設定にlock:false必須（LockManagerタイムアウト回避） |
| — | QRコードは1000x1000px高解像度対応 |
| — | provided_valuesはPostgreSQL配列型（text[]） |
| 2026-03-31 | ドメイン認証: companies.email_domain カラム追加、フリーメール除外リスト（gmail, yahoo等）で企業ドメインのみマッチ |
| 2026-03-31 | 承認制参加: members.status='pending'→管理者承認で'active'。拒否時はmember+profile+auth user削除 |
| 2026-03-31 | /portal/auth はログイン専用化、新規登録は全て /signup 経由に統一（Google OAuth含む） |
| 2026-03-31 | UIラベル統一: 「企業名またはブランド名」を全画面（signup, admin, STP, colors, persona）で使用 |
| 2026-04-06 | companies.mvv / brand_color_primary / brand_color_secondary / brand_story のAI参照を brand_guidelines / brand_visuals へ移行。スーパー管理画面からUI削除 |
| 2026-04-06 | スーパー管理画面: 企業カスケード削除API、管理者テーブルにメール・名前表示 |
| 2026-04-06 | ミニアプリ全3種にAutoSaveIndicator追加（Google Docs風、saving→saved→fade out） |
| 2026-04-06 | STP Step5: TargetingDisplay / PositioningDisplay にtitle・showIcon propsで表示カスタマイズ（ポータル/管理画面に影響なし） |
| 2026-06-02 | STP無料プラン上限: `app/api/tools/stp/sessions/route.ts` の `FREE_LIMIT = 3`。`status='completed'` のセッション数でカウント（作成のみ・in_progressは対象外）。管理者/特定ドメインのバイパス分岐は無し（admin_users参照はcompany_id紐付け用のみ） |
| 2026-06-02 | テスト対応: kitakawa@include.bz の完了済みセッション3件を `archived` に退避しカウントを0にリセット（個別データ操作。制限ロジック自体は全ユーザーで有効のまま）。本アカウントは今後さらに3件completeすると再ロックする |
| 2026-06-02 | 参加リクエスト通知: Resend (`noreply@branding.bz`) を `/api/signup/join-company` と `/api/members/join-requests` (approve分岐) に組み込み。管理者宛は `admin_users.auth_id` → `supabaseAdmin.auth.admin.getUserById()` でメール解決。`RESEND_API_KEY` 未設定時はスキップ、送信失敗時も本処理は成功扱い（contact APIと同パターン） |
| 2026-06-02 | members status フィルタ: `/admin/members` 一覧クエリは `is_active` で「有効/無効」を表示するため status フィルタを掛けていなかった。pending メンバーを除外する際 PostgreSQL の `!= 'pending'` は NULL を除外してしまい既存レコードが消えるリスクがあるため、SELECT に `status` を含めて **クライアント側で `.filter(m => m.status !== 'pending')`** する方式を採用 |
| 2026-06-02 | **認証「読み込み中」固まりの根本原因＝自前lock実装の単一障害点**。@supabase/ssr へ移行し cookie ベース＋middleware.ts の getUser() で期限切れトークン自動リフレッシュ。lock 上書きは廃止（旧「lock:false必須」メモは無効化） |
| 2026-06-02 | AuthProvider 6種（admin/portal/superadmin/tools/stp/unified）を AppAuthProvider（セッション層）+ AdminData/PortalDataProvider（データ層）に統合。旧 hook（useAuth/usePortalAuth等）は alias で互換維持し既存88箇所は無変更。診断レポート: `docs/auth-diagnosis-report.md` |
| 2026-06-02 | **@supabase/realtime-js@2.106.2 は phoenix サブモジュール欠落バグ**で middleware が Module not found→全ページ500。package.json overrides で 2.105.4 に固定して回避 |
| 2026-06-02 | Header.tsx の isLoggedIn 分岐は SSR/CSR 差で Hydration mismatch → mounted フラグで初期表示をSSRと一致させてからCSRで切替 |
| 2026-06-02 | マイページ遷移を高速化: クライアントで getUser+admin_users を待たず /mypage Server Component で cookie 判定し 307 即リダイレクト |
| 2026-06-02 | ログイン/登録ページ（admin/login, portal/auth, signup）のロゴリンクは絶対URLでなく相対パス `/` に。プレビュー環境のlocalhost外ブロック回避＋全環境で正しく動作 |
| 2026-06-02 | メンバー削除は Service Role API（/api/members/[id]）で timeline投稿/いいね/コメント→members→profiles→auth.users をFK順に連鎖削除。孤立auth.users復旧用に /api/members/cleanup-orphan と管理画面UIを追加 |
| 2026-06-03 | **機能トグルは配列駆動**。`lib/constants/feature-toggles.ts` の `FEATURE_TOGGLES` が唯一の定義源（key=companiesのbooleanカラム名）。設定ページは配列をmap、PATCH API（/api/admin/settings, service_role, company_idガード）は `FEATURE_TOGGLE_COLUMNS` で許可カラム判定、両Providerの companies select も同配列をspread展開。→ 新機能は **companiesにカラム追加＋配列に1行** で全箇所自動対応。判定は全箇所 `isFeatureEnabled(company, key)`（`!== false` 方式＝null/未追加でも有効扱い） |
| 2026-06-03 | 出し分け方針: タイムライン/KPIは社内に閉じるためサイドバー項目＋各ページ＋ポータルトップのウィジェット＋管理ダッシュボードのタブを非表示。**スマート名刺は公開ページ /card/[slug] を門番ガード**（認証外のサーバーComponentで `companies(*)` joinの `card_enabled` を見て「非公開」表示。slug発行ロジックとデータは不変、再オンで一斉復活） |
| 2026-06-03 | `card_enabled` は **profiles と companies の両テーブルに存在**。profiles.card_enabled=個人ごとの名刺公開フラグ（/card の既存 `.eq('card_enabled', true)` フィルタ）、companies.card_enabled=今回追加の会社単位トグル。**別物**。公開ページは両方を独立に評価 |
| 2026-06-03 | `/admin/analytics`（アクセス解析）にアウター指標は同居していない（純粋な名刺閲覧解析）。`OuterScoreSection.tsx` はフォルダにあるが **どこからもimportされていない孤立ファイル**。アウタースコアは `/admin/brand-score` 側で `/api/analytics/outer-score` 経由表示（名刺トグルでは触らない） |
| 2026-06-03 | **コンセプトビジュアルは新カラム `concept_visuals(jsonb配列)` とレガシー `concept_visual_url(単一URL)` の二重持ち**。保存時に `concept_visuals[0]` を `concept_visual_url` へ必ず同期（CIマニュアル表紙 `lib/ci-manual/sections/cover.tsx` とseedが単一URLを参照するため）。読込は新カラム優先・空ならレガシーを1枚として配列化。portalスライドショーは `app/portal/guidelines/ConceptVisualSlideshow.tsx`（カルーセルlib未導入のため自前実装、枠高さは先頭画像で固定しobject-cover敷き詰め）。アップロード先は `brand-assets` バケット `{companyId}/concept-visuals/` |
| 2026-06-03 | **Supabase MCP `apply_migration` でカラム追加してもPostgRESTのスキーマキャッシュが自動リロードされない**ことがある（このプロジェクトはDDL用イベントトリガー未設置の疑い）。新カラムを含むPATCH/INSERTが `PGRST204 column not found in schema cache` で失敗 → 保存できない症状。対処は `NOTIFY pgrst, 'reload schema';` を execute_sql で実行。dev/prod は同一Supabaseプロジェクトなので一度直せば両方解消 |
| 2026-06-03 | **ポータルのアクセス権は `members` 行（auth_id + is_active=true）で判定**（`PortalDataProvider`）。管理画面は別系統で `admin_users` 判定。企業＋初期ユーザーを作る処理は admin_users だけでなく **profiles＋members も必ず作る**（手本: `app/api/members/create/route.ts`）。members 無し＝管理画面は入れるがポータルは「アクセス権限がありません」 |
| 2026-06-03 | **brand_* 行は企業作成時に作られず、各編集ページ初回保存で upsert される**。管理ブランドページ（guidelines/verbal/visuals）の `brand_*` 取得は `.single()` でなく **`.maybeSingle()`**（新規企業は0件で `.single()` だと PGRST116→「データの取得に失敗しました」）。配列取得（`.order()`）の values/personas/terms は0件でも問題なし |
| 2026-06-03 | **ブランド表示の真の参照元は `brand_guidelines`/`brand_visuals`**。`companies.slogan/mvv/brand_color_*` は表示にほぼ未使用の孤立カラム（mvv/secondaryはデッド、primaryはCIマニュアルのフォールバックのみ）。新規企業モーダルから当該入力UIを削除済み |
| 2026-06-03 | **ポータルの slogan 漏洩バグ**: ダッシュボード見出し/サイドバーは `PortalDataProvider.slogan`（=brand_guidelines.slogan）を表示。行が無い企業で `setSlogan` を呼ばないと前に見た企業の値が残る。→ 無条件 set ＋ fetch 開始時に null リセットで解消。slogan 空のときダッシュボード大見出しは非表示 |
| 2026-06-03 | **右下FABは共通コンポーネント `components/ui/fab.tsx`（Fab/FabButton）を使う**。生の `<div className="fixed bottom-...">` は新規に書かない。variant=primary(黒)/secondary(白枠)、icon/type(submit)/form/disabled を受ける。ローディング切替は呼び出し側で icon と children を出し分け |
| 2026-06-03 | **mission/vision は「コピー＋空行＋説明文」を1カラムに保存**。表示側は `lib/brand-mvv.ts` の `splitBrandCopy()`（最初の空行 `/\n\s*\n/` で2分割、空行なしは全文コピー扱い）で出し分け、編集側は `combineBrandCopy()` で再結合。DBスキーマ・編集の運用（1テキスト）は不変。説明文の表示は `whitespace-pre-line` で改行保持（card/kpi にも付与済み） |
| 2026-06-03 | **左端カラーバー装飾は「らしさ」カード方式**＝`relative overflow-hidden rounded-*` の上に `absolute left-0 top-0 bottom-0 w-1 bg-*` を重ね、カードの角丸でクリップして丸端に見せる（`border-l-2` の直線とは別物）。行動指針・事業内容もこの方式（青）に統一。内側は `pl-5` でバーと本文の重なり回避 |
| 2026-06-03 | **セクション見出しH2は `text-xs font-bold ... tracking-wide`**（旧 text-sm から1段階縮小、全123箇所）。複数H2を縦に積むセクションカードは `CardContent` の `space-y-6`（24px）で section 間を空け、`space-y` 仕様で最上段H2のみ余白据え置き。マーケLP/ツールの大見出し（text-xl/2xl/4xl）は対象外 |
| 2026-06-03 | **管理サイドバーの実体は `app/admin/components/AppSidebar.tsx`**（`Sidebar.tsx` は未使用の旧版）。ポータルは `app/portal/components/PortalSidebar.tsx`。各ページ見出しはパンくず方式（`lib/admin-breadcrumb.ts` / `lib/portal-breadcrumb.ts`、マップで pathname→{section,title}）に集約済みで本体h1は無し |
| 2026-06-03 | **ブランド基盤の項目オーナーシップ（最終形）**: 行動指針=`brand_guidelines.action_guidelines`（編集=ブランド方針）／特性traits=`brand_guidelines.traits`（編集=ブランドパーソナリティ）／パーソナリティ概要=`brand_guidelines.personality_summary`（編集=ブランドパーソナリティ・ポータル感じられ方のレーダー下に表示）／トーンオブボイス=`brand_personalities.tone_of_voice`（編集=バーバル・ポータルもバーバルに表示）。**brand_guidelines は複数画面が同一行を触るため必ず PATCH（部分更新）で。行が無ければ INSERT** |
| 2026-06-03 | **行動指針の移設**: 旧 `brand_personas` 先頭ペルソナ行の `action_guidelines` 相乗り → `brand_guidelines.action_guidelines` カラムへ移行（apply_migration＋データ移行＋NOTIFY reload）。ブランド戦略はペルソナを delete→insert で作り直すため、行動指針を相乗りさせると保存のたびに消えるリスクがあった。これを解消。読み取り側はポータルブランド方針/タイムラインのカテゴリ/管理ダッシュボード/CIマニュアル。`brand_personas.action_guidelines` カラムはレガシー残置（無害） |
| 2026-06-03 | **「保存したのに他ページ往復で消える」の2大原因**: ①**カラム追加/削除のDDL後に `notify pgrst,'reload schema'` を忘れる**と書き込みが PGRST204 で静かに失敗（ロゴ基本形 logo_images で再発）→ apply_migration の直後に必ず reload。②**管理編集ページは `page-cache`（モジュール内Map）でSPA往復時の再fetchをスキップ**する設計のため、**保存成功時に `setPageCache` で最新値を更新しないと往復で保存前の表示に戻る**。visuals は対応済み。他のブランド編集ページも同パターンの潜在リスクあり（保存後 setPageCache 未実施） |
| 2026-06-03 | **ビデオラーニング**: `app/api/learning` 配下は全て service_role。認証は cookie `getUser()` で 管理者=admin_users / メンバー=members(is_active).profile_id・company_id を解決（共通ヘルパー `lib/learning/auth.ts`、ブラウザは @supabase/ssr cookie のため Route Handler で getUser 可）。`views` は1セッション=1行をINSERT→PATCH、進捗は既存値とMAXで巻き戻り防止・completedは一度trueなら維持。duration確定もviews PATCHに同梱（videos PATCHは管理者専用のまま）。集計は analytics ルートのJSで動画別＋メンバー別マトリクスを生成。プレイヤー(`YouTubePlayer.tsx`)はYT.Playerが渡したDOMをiframeで置換するため、React管理ノードを直接渡さず手動生成した子ノードを渡す（アンマウント時 NotFoundError 回避）。新規2テーブルはRLS有効・ポリシー無し（service_roleのみ）。MVPは全社利用可（プラン制限は Stripe 実装後） |
| 2026-06-04 | 理解度テストは**サーベイ（共感）と別物**＝正誤のある知識テスト。サーベイ匿名回答テーブルと混ぜず専用4テーブル（記名 profile_id 持ち）で分離 |
| 2026-06-04 | k匿名は**API側で担保**：results に個人行を返さない／participants にスコアを載せない／部署・役職・設問別は n≥3／overall・company_average も n<3 で抑制（UI隠蔽ではなくデータを出さない） |
| 2026-06-04 | 受験用 `take` は `correct_option_id`/`explanation` を SELECT せず除外（提出前の正解リーク防止）。本人確認は `getMemberContext`/`getAdminContext`（セッション）、クライアント `profileId` 不使用 |
| 2026-06-04 | 採点は**単純正答率**（カテゴリ加重なし）。ギャップ分析は共感（サーベイ）×知識（テスト）を WHY/HOW で対比 |
| 2026-06-04 | AI設問生成：汚染ブランドデータ（別クライアントの混入）をAIが無視して整合データのみで作問＝「捏造禁止」ルールが機能。配信前の管理者レビュー必須 |
| 2026-06-04 | 複数セッション並行時のコミットは**パス明示 stage**（`git add -A` 不使用）で他作業の巻き込みを防止 |
| 2026-06-04 | 死んだコード検出は **`npx knip`** が決定版（未使用ファイル/export/依存をまとめて検出）。ただし「未使用export」でも**内部使用**しているケース（例: `getContrastRatio` は `calculateAccessibilityScore` が内部利用、`PORTAL_PAGE_KEYS` は型生成に利用）は消すと壊れる → 削除前に必ず内部参照を grep 確認 |
| 2026-06-04 | **同期/バックアップツール（iCloud/Time Machine等）が git 操作を巻き戻す**：`git rm` で削除したファイルが**未追跡で物理復活**（mtimeが元のまま）し、削除済み export を import してビルドを壊す。さらに `.next/` 内に **「○○ 2.ts」形式の重複ファイル**を生成し `tsc` が `Duplicate identifier` で落ちる。対処: `find . -name "* 2.*" -delete`＋復活ファイル再削除。恒久対策は同期対象から repo を除外 |
| 2026-06-04 | **console.log 一括削除の落とし穴**：行ベース削除は `console.log('msg', {` のような**複数行ログの1行目だけ消してオブジェクト本体を孤立**させ構文崩壊する。括弧バランスを追う方式で削除し、必ず `tsc` で検証。`console.error/warn` は残す |
| 2026-06-04 | **データProvider（Admin/Portal）はログアウト・ユーザー切替で app固有 state を必ずリセット**。AppAuthProvider は signOut が SPA `router.replace`（全リロードしない）＋同一idで user 参照を保持するため、リセットしないと**同タブで別ユーザーがログインした瞬間に前ユーザーの企業/権限/プロフィールが一瞬露出**する。`if(!user)` 分岐と fetch 開始時の両方でリセット |
| 2026-06-04 | **Context value は useMemo / 関数は useCallback で参照安定化**。`value={{...}}` を毎レンダー新規生成すると、user の参照を保っても全 consumer が再レンダーし「user?.id 依存で再取得を抑える」最適化が相殺される。AppAuth/Admin/Portal の3 Provider で対応 |
| 2026-06-04 | **生成数クランプは client/server 二重で一致**：サーバー `normalizeCount`（floor・0〜20・NaN/負はfallback4）に対し client の `<input type=number max=20>` は**タイピング/ペーストを制限しない**ため、onChange でも同ロジックでクランプしないと「合計N問」表示と実生成数が乖離する |
| 2026-06-08 | **並列セッション環境では未コミットの作業が消える**：複数Claudeセッションが同一repoで作業中、誰かの `git reset`/`checkout`/ブランチ操作で**自分の未コミット変更（新規ファイル含む）が working tree から消失**する（ビデオラーニング階層化の実装が2回消えた）。対策＝**作業はこまめに main へ commit**（push は `merge-base --is-ancestor` で fast-forward 確認後）。DDL（マイグレーション）は git 管理外なので DB には残るが、コードが消えると不整合になる |
| 2026-06-08 | **Turbopack `.next` キャッシュ破損**で dev が `Module not found: next-dev-turbopack.js` / `corrupted database` / `Unable to open static sorted file *.sst`：dev 起動中に git reset/checkout でファイルを大量に入れ替えると Turbopack 永続キャッシュ(`.sst`)が不整合化する。対処＝**dev停止→`rm -rf .next`→`npm run dev` 再起動**（ソース不変・生成物のみ削除で必ず直る）。本番(Vercel)は毎回クリーンビルドのため無関係 |
| 2026-06-09 | **カラースキームを「役割で1色」に統合**（commit 781a8db）。ニュートラル=gray（slate/neutral廃止）/ アクセント・情報=blue（sky/indigo廃止）/ success=green（emerald廃止）/ warning=amber（yellow廃止）/ error=red。**アクセントは橙#FF6A00を一度全面適用→ユーザー判断でblueへ巻き戻し**（橙トークン・config・globalsは完全撤去済み）。**重要な落とし穴**＝スコア/ランクのティア配色（green→blue→amber→orange→red）・感情スケール（red→orange→gray→green→emerald）・KPIカテゴリは「段階/項目の区別」用の**Layer 3 多色で、意味色統合の対象外**。一律 sed で潰すとティアが同色化して壊れる→必ず文脈確認。規約は `branding-bz/CLAUDE.md` カラー章に明文化 |
| 2026-06-09 | **並列セッションの再確認**：色作業中に別経路で `PortalSidebar.tsx`/`PortalLayoutClient.tsx`/`visuals/page.tsx`＋新規 `lib/brand/integrity.ts` 等が working tree に出現。コミットは `git add -u`＋無関係分を `git restore --staged` で除外し**自分の12ファイルのみ**を commit。`git add -A` は他セッションの作業を巻き込むので使わない |
| 2026-06-10 | **理念オントロジーの正本は `philosophy_elements`**（mission/vision=各社1行singleton、value/action_guideline/service=複数行）。`brand_guidelines` の mission/vision/values/action_guidelines/business_content は DROP 済み（退避テーブルにバックアップ）。表示・AI・編集は全て `lib/brand/philosophy.ts`（`fetchPhilosophy`）経由。編集は行差分CRUD（id一致でUPDATE・新規INSERT・消えた行DELETE）。values_sort/business_content_sort（表示順設定）は brand_guidelines に残置 |
| 2026-06-10 | **element_relations はポリモーフィック端点(kind+id)**。直接FK（proof_points.value_proposition_id等）は残し、跨ぐ関係のみ本テーブル。端点検証は SECURITY DEFINER トリガ（存在＋同一company）。トリガ関数は EXECUTE を anon/authenticated から剥奪（トリガは権限無しでも発火する）。`lib/brand/elements-catalog.ts` が5種を `{kind,id,label}` で返す共通取得 |
| 2026-06-10 | **マイグレは必ずローカル.sql先行→適用**（`branding-bz/CLAUDE.md` 恒久ルール化）。MCP `apply_migration` 使用時も同一SQLを `supabase/migrations/<version>_<name>.sql` に保存し同コミットに含める（version はリモート `schema_migrations` 記録値に合わせる）。破壊的変更（DROP）は退避テーブルへ事前バックアップ。旧 iCloud フォルダ撤去→**正本は `~/dev/branding-bz`＋GitHub** |
| 2026-06-10 | **AI判定の誤検知/ハルシネーション対策**: 1社1回のClaude呼び出し（ルート毎に呼ばない＝コスト/レート対策）、NG/OK例をfew-shot、「明確な違反のみ報告」指示、返却の quoted_text が原文に実在・rule_id/target_ref が実在することをコード側で検証し通らないものは破棄。プロンプトで `target_ref` と label を**別行**に（同一行だとAIがlabelをrefに混入させ全dropするバグ）。1チェック≒3,000〜6,000 tokens（sonnet） |
| 2026-06-16 | **モバイルUX基準v1.0が判定基準**（`CLAUDE.md`「モバイルUX基準（確定版v1.0）」）。タップ44px（**glyphは20-24px維持し `padding`/`min-h-11` でヒット領域だけ44px確保**）・入力16px（iOSズーム防止）・コントラスト4.5:1・常用テキスト12px未満廃止・見出し二段階（タイトル16-18px/eyebrow14px）。是正は **token→共通コンポーネント→codemod→個別** の順、1バッチずつ実機/プレビュー確認後にデプロイ |
| 2026-06-16 | **`--muted-foreground` を 45.1%→40%**（globals.css・白地で約4.7:1→約5.7:1）で日時/メタ/薄ラベルを全画面底上げ。これ以上薄いグレーを小文字に当てない。**FABは例外的に `h-14`(56px)**（fab.tsx・浮遊アクションボタン。インライン大は `h-12` のまま） |
| 2026-06-16 | **作業フォルダ移転**: branding-bz 正本は **`~/dev/branding-bz`＋GitHub**。旧 `~/Documents/.../ID_bzサービス開発/branding-bz`(iCloud) は凍結＝新規作業しない。.md知識はリポ内（CLAUDE.md @import）、成果物はGoogle Drive、`.env.local` は各自手元。STATUSは `docs/BRD-PROJECT-STATUS.md`（repo内）へ移設済み。プレビューは作業ルートが ~/dev のセッションで行う |
| 2026-06-18 | **コピーAI設計の核**: ①事実は機械・語りはAI（craft採点はLLMでなくコードで合成）②生成器≠批評器（生成sonnet／批評opusの別モデル）。INTENT(引用禁止)/FACT(引用可)/RULES(禁則) を物理分離してプロンプト注入。クリシェ密度・継承重複(containment)・数値捏造は決定論計算、Tension/Stance/藁人形チェックのみLLM。批評は処方箋のみ返し本文は書かせない（先祖返り防止） |
| 2026-06-18 | **コピーAI DB**: `copy_projects/insights/angles/drafts/quality_reviews`（RLS superadmin_all＋member_select）。人間ゲートはクライアントから id のみ受け、本文はサーバ再取得（改ざん防止）。インサイトは pain_points 等へ source_ref 接地必須・接地しない候補はコード破棄 |
| 2026-06-18 | **ペルソナ粒度はセグメント型(役割アーキタイプ)に統一**＝オントロジー(discrete pain_points)に揃えるため。suggest-goals の課題は短い体言止め。rich profile(口癖等)は voice 素材として temporarily 任意保持。connect は company のペルソナを sync(上書き)するため既存ペルソナのある company でうかつに連携しない |
| 2026-06-18 | **JSON生成の途中切れ対策**: suggest 系で maxTokens 不足だと長文出力が切れて `JSON.parse` 失敗。maxTokens 引き上げ＋「完結した最後のオブジェクトまでで配列を閉じる」救済パーサで復旧。継承重複は対称Jaccardでなく containment(|A∩B|/|A|) で測る（短いコピペを大コーパスで希釈しないため） |
| 2026-06-20 | **ジャーニーは孤立データ**: 生成時は guardrails＋relations を注入する(入力はオントロジー参照)が、`journey_map_data` の出力は下流(コピーAI/オントロジー)から読まれない。コピーAIの起点は pain_points。ジャーニーUIシンプル化は3案提示中 |
| 2026-06-20 | **ジャーニーUIをタッチポイント中心に再定義**：ジャーニー＝「ブランド施策を当てるタッチポイントを洗い出す道具」。感情カーブは「優先度の注釈」に格下げ。`Persona.journey_map` でマルチペルソナ化、UIは「全ペルソナ集約ビュー」（重ね描き感情グラフ＋集約TPプール＋単体絞り込みフィルタ）。優先度＝`カバー人数 × ネガティブ感情` で算出（`calcPriority` 関数で1箇所集中・調整容易）。集約キーは `(stage_idx, normalize(tp_name))` |
| 2026-06-20 | **タッチポイント表記の集約バグ→共通ラベル化で対処**：suggest-journey が「具体的・固有名詞（括弧でキーワード補足）」で出していたためペルソナ間で文字列が一致せず cov=1 ばかりで優先度が全Lowに張り付いた。プロンプトを「短い共通ラベルで、同じ接点は必ず同じ表記」「長い括弧付き固有表記禁止」に変更して解消（実生成で 3人カバー15行・2人カバー4行に）|
| 2026-06-20 | **感情フィルタ削除（重複機能の整理）**：相対優先度に変えた後は「ネガのみ」と「優先度High」が同じものを別の言い方で再フィルタする状態に。`emotionFilter` state＋UI＋適用ロジックを削除。残るのは「表示ペルソナ（全員/各ペルソナ）」と並び替え（優先度/ステージ/カバー人数）＋「全ペルソナ接触のみ」フィルタ |
| 2026-06-20 | **タッチポイント語彙の偏り対策＝Lv2分類体系**：suggest-journeyの代表ラベルが17件のデジタル偏重だったため、AIの選択肢自体がオンライン中心になっていた。`lib/persona/touchpoint-vocabulary.ts` で12カテゴリ・90ラベル前後（オンライン検索/オウンド/ペイド/SNS/アーンド／イベント／人的対面・紹介／紙媒体／CS／物理体験／検討購入／**ブランドクリエイティブ表現**）を体系化。業態タグ（saas/b2b/b2c/manufacturing/medical/local_smb等）で `★主要` マークを付与。`brand_creative` カテゴリ（ロゴ/CI/空間/サイン/ムービー/パッケージ/印刷物）は **ID INC.のクリエイティブ領域を網羅して間接的セールス導線を組み込む** マーケ意図あり |
| 2026-06-21 | **公開サイト ダークデザイン全面移行＋制作事例ショーケース刷新（本番デプロイ）**：旧LP(`/lp`)を `/` 系（`app/(site)`）へ昇格、旧デザインは `/classic` 退避。トップの「Made with」風ショーケースを7列パターン化＋読み込みごとにランダム並び替え。各カードを実クライアントの実事例に差し替え（画像は `public/marketing/images/showcase/showcase-NN.jpg`、PNG→JPG q80最適化。業種ラベルは `lib/constants/industries.ts` の業種マスタに準拠）。一部カードはカスタマーボイス化（櫻井運輸/テックブリッジ/ritz medical）。無料ツール4ページ（STP/ペルソナ/カラー/パーソナリティ）をダーク化＋ファーストビューのキャッチを「AIでブランディングを加速させる。」に統一。`/portal/auth` も新デザインに調整 |
| 2026-06-23 | **AIボタンの文言・配置ルールを策定し4ツール統一**（`docs/260622_AIボタン文言ルール_v1.md`）。文体「AIで{動作}」（動作語＝STP/カラー=提案→「提案生成」・ペルソナ=生成・パーソナリティ=診断）、ローディング「{動作}中…」、配置＝見出し直下・左寄せ（下部ナビ内に置かない／二重配置しない）。見出し下リード余白は全ステップ16px(`mb-4`)に統一 |
| 2026-06-23 | **STP Step4 ポジショニングをドラッグ操作型に改修**（`InteractivePositioningMap`新設：Pointer Events・`touch-action:none`・ヒット領域22px・`setPointerCapture`・viewBox 5:3全幅・1カラム＝リスト→詳細スライダー→チャート）。表示専用 `PositioningMap`・`PositioningData`・APIは不変。**ペルソナ Step4（ジャーニー設計）は 表示フィルタ＋感情カーブ＋タッチポイント候補プールを1カードに統合**（感情グラフ＝ステージナビ＋ペルソナ別詳細アコーディオン、ペルソナ選択は上部フィルタに集約）。4ツールのヘッダーロゴを LP と同じ `/logo.svg`(top -2px) に統一（本番デプロイ済み） |
| 2026-06-23 | **git運用の教訓**：`git add <file> && git commit` は**インデックス全体**をコミットするため、並列セッションがステージ済みの変更（旧 `Step2Demographics`/`Step3Goals` の削除・再作成）を**巻き込んで誤コミット**した。対策＝**`git commit -m "…" -- <path>` のパス指定コミット**で自分の変更だけを確定する（`git add -A` 同様に巻き込み注意） |
| 2026-06-25 | **ペルソナbuilder↔管理画面の呼応＝Tier整理**: 管理画面ペルソナフォームが正＝Tier1（discrete: needs/pain_points/decision_factors/buying_barriers/brand_expectations）＋本人基本（name/age_range/occupation/description）。ビルダーのTier2（性別・役職・勤務先規模・媒体・性格特性・購買動機）は `persona_data` 止まりで管理画面非表示＝「詳細設定」アコーディオンへ。**description はオントロジー(graph)の端点ではないが copyAI が personaBlock の `状況:` として読む生きた入力**（`lib/copy/ontology-blocks.ts`／`insights.ts`／personality診断も参照）＝消さず、自動連結より入力文章を優先。孤立フィールド（居住地/趣味/成功定義/1日の過ごし方/口癖）は consumer 無し＝撤去。**「案3＝1枚統合カード」は Step2+3 を1枚にする＝必然的に4ステップ化するため、ステップ数を保ちたい要件では統合せず各ステップを管理画面レイアウトに揃える（5ステップ維持）方が合う** |
| 2026-06-26 | **ジャーニーの扱い＋ポータル接し方の表示改善**: ジャーニー設計は branding.bz 連携の対象外（`brand_personas.journey_map_data` には書くが管理/ポータルで表示しない）＝**PDFのみ反映**と決定。Step5に `Step4Journey` を `readOnly` で埋め込み（編集UI/AI生成/フッター/見出し/ペルソナ一覧カードを隠した実ビュー）、PDFテンプレにジャーニー節を追加、連携ダイアログに注記。ポータル「接し方」＝`PersonaCarousel`(2.5枚 scroll-snap)・顔アイコン・brand_expectations・課題色をビルダーと統一(orange)・ニーズ/課題3件＋もっと見る(grid 0fr→1frアニメ)。**判断**: セグメント説明文をペルソナ「説明」へ転化する案は性質が違う（集団の括り≠個人の背景）ため不採用。**運用教訓**: 提案でも懸念は実装前に率直に指摘する（黙って実装しない）。**git**: 並行セッションが `components/*PositioningMap.tsx` を編集中＝パス明示コミットで巻き込み回避 |
| 2026-06-26 | **STP Step2セグメンテーションのUI改善**: AIが出力済みなのに画面に出ていなかった `size_hint`/`priorities` を表面化（Step3ターゲット選定の判断材料の取りこぼし解消）。切り口に **A/B/C/D 番号バッジ**（色分け・5つ目以降グレー）、各セグメントに **規模感バッジ**（大=緑/中=黄/小=灰、クリックで循環）、**「重視すること」入力欄**、**2列グリッド**化＋削除ボタンをカード右上に。型・API・プロンプトは不変。**運用**: 並行セッションが同フォルダで大規模リファクタを実時間編集中だったため、本Step2のみをパス指定コミット(`697ecfd`)＆push＝検証済みの自分の変更だけを安全に出荷（リファクタ確定後に別途出荷） |
| 2026-06-27 | **並列セッション環境ではローカル `tsc` が本番ビルドと一致しない**: 別チャットがローカルにのみ存在する編集（例：`StepProgressLoader` に新 export を追加）を入れた状態だと、自分の `npx tsc --noEmit` は**ローカルの未コミットファイルを参照して通る**が、Vercel は origin のコミット済みツリーでビルドするため `has no exported member` で落ちる。**対策**＝push 前に「自分が import している先（例: `components/stp/StepProgressLoader.tsx` の `StepProgressPanel` export）がコミット済みか」を確認する。インポート依存が未コミットなら、その export だけ追加コミットで先に出す（実際 `StepProgressPanel` の追加コミットでデプロイ復旧）。`git status`／`git diff origin/main -- <dep>` で依存の同期状態を見る、または `next build` でローカル本番ビルドを通してから push するのが安全 |
| 2026-06-27 | **React useEffect の deps は「配列の参照」で発火する罠**: `setSubTargets(prev => prev.filter(...))` は中身が同じでも**毎回新しい配列**を返すため、それを依存に持つ autosave/再生成 effect が無限に再発火し、適合マップが「リロードのたびに再生成」される事故になった。**対策2点**＝①フィルタ結果が同一なら**同じ参照を返す**（`filtered.length===prev.length ? prev : filtered`）②effect の発火判定は配列参照ではなく**実値を正規化した文字列を ref に保持して比較**（`lastTargetsRef` 方式：`${mainTarget}|${[...subTargets].sort().join('|')}` を前回値と比較し、変化時のみ再生成）。マウント直後は初回フラグで skip、生成中は busy ref で autosave を抑止。さらにハードリロードは unmount cleanup が走らないため、デバウンス保存ではなく**生成完了時に即時保存**する |
| 2026-06-28 | **上書き確認の累積処理パターン**: サーバーが複数項目の上書き確認を `409 needsConfirm` で**1項目ずつ順番に**返す設計だと、クライアントが「今回確認した項目だけ」を送ると前ラウンドの確認が毎回失われ、サーバーが先頭項目で再び 409 → **無限ループ**になる。**対策**＝確認済み overwrite フラグを `accumulatedConfirm` state に**累積**し、各ラウンドで `{...accumulatedConfirm, 今回分:true}` の `newConfirm` を作って**直接** `executeConnect(newConfirm)` に渡す（state 更新の遅延に依存しない）。リセットは**成功時・キャンセル時・新規開始時**の3箇所。`ConnectModal.tsx` で適用 |
| 2026-06-28 | **STP「死蔵データ／届かない情報」の双方向是正**: 監査で①保存されるが表示されないカラム（`target_fit_map_data`・`brand_stance_statements`）と②ユーザー入力/AI生成だが連携で1ビットも本体に届かないデータ（`buying_factors`・`strengths`・`competitors_analysis`・`axis_rationale`・items の `reasoning`/`confidence`）を特定。**ステップ①**＝①を `/admin`・`/portal` に読み取り表示（DB変更なし、既存カラムを読むだけ）。**ステップ②**＝`companies` に `strengths(text)`/`competitors_analysis(jsonb)` を追加し、`connect/route.ts` の保存マッピングを拡張（購買決定要因→`brand_personas.decision_factors`、強み・競合分析→`companies`、軸/配置根拠→`positioning_map_data` に埋め込み）、管理画面は全件・ポータルは強みのみ表示。**教訓**＝連携APIは「ツールで作った値の出口」なので、新フィールドを足したら connect の保存マッピングと表示側の両方を同時に追わないと死蔵カラムが生まれる |
| 2026-06-30 | **UI統一のまとめ出荷（本番デプロイ・commit f4617a5）**: ①各ツールStep1の基本情報フォームを共通コンポーネント `components/shared/ToolStep1BasicInfo.tsx` に集約（STP/ペルソナは薄いラッパー化。`showCompetitors`/`targetLabel`/`targetLead`/`nextLabel` で出し分け。ペルソナは競合欄を非表示＝companies.competitors を空で潰さないガード付き。AI提案の suggest-targets は「STP専用でなく共用」扱い）。②カラー定義・パーソナリティの**フッター次へ/戻るをL仕様**(`h-14 px-6 text-base font-bold`)に統一（STP/ペルソナと同段。全16箇所）。③**プルアップ(ユーザー)メニューをポータル基準に3画面統一**（管理・スーパー管理を `h-11 px-3 gap-2 text-base font-medium` + content `p-2`）。④スーパー管理サイドバー背景を黒寄りダークグレー、管理画面サイドバーをワントーン調整、`SUPER ADMIN` ヘッダーバッジ削除。⑤ポータル: ミッションカード背景にコンセプトビジュアル(白80%スクリム＋blur)、らしさ4象限の左縦バー撤去、考え方ページの節間余白32px・沿革レイアウト・投稿カード余白(10/12px)・カード間隔(8px)・罫線撤去、ペルソナカルーセルのページネーションを見出し横へ。⑥`PersonalityTraitList` タイトル・ガイドライン見出しを18px、カラー入力を正方形(スウォッチ余白除去)＋全丸。**呼称確定**: フッター次へ系(`h-14 px-6 text-base`)を「Lサイズ」と正式命名（S/M は AIButton）。**git運用**: 並行セッションの未コミット変更（news系/`package.json`/`PalettePreview`）と混在する作業ツリーから、**自分の17ファイル＋新規1件のみをパス指定コミット**し他者WIPを巻き込まず出荷。実機はローカルプレビュー(3004)で各変更を都度検証、tsc はプロジェクト全体0エラー |
| 2026-06-21 | **「Googleで続ける」は auth.users だけ作って members を作らない**＝新規登録(`/api/signup`)と経路が別。放置すると①members無しで [[portal-access]] ゲートに弾かれ**ユーザーが詰まる**②そのメールアドレスを占有して**後の正規登録が「既に登録されています」で衝突**、の二重の害。対策＝コールバックで孤児判定→`auth.users` ごと削除（`/api/portal/oauth-gate`）。**判定は members を status で絞らない**のが要点（`status='pending'` の承認待ちを消さないため）。「Googleログインできない／メールが既に使われている」系の調査は、まずこのゲートと `auth.identities` を疑う |
| 2026-06-30 | **承認待ちの表現は「行を作る（パターンA）」が正**: 新規owner承認制を「承認まで members/admin_users を作らない（パターンB）」で作ると、その承認待ちユーザーが Google ログインした瞬間に **oauth-gate が孤児と誤判定して削除**する。company を `approval_status='pending'`・members を `status='pending'`/`is_active=false` で**先に作る**ことで、既存 gate を改修せず安全に両立できる。将来パターンBへ変える場合は gate の削除判定に「保留申請が無いこと」の確認を必ず足す |
| 2026-06-30 | **競合ドメインは「即ブロック」でなく「承認キュー＋⚠警告」**: 自動ブロックは誤検知時に正当な登録を締め出し、しかもユーザー側に理由が伝わらない。全件承認制を土台にし、競合一致は**人手判断を助ける警告フラグ**に留める設計を採用。フリーメール（gmail等）はドメインで判定できないため、そもそも自動判定に頼らず人手審査に委ねる前提が要る |
| 2026-07-15 | **shadcn `SidebarMenuBadge` は既定 `top-1.5` の上寄せ**＝項目40px/バッジ20pxだと中心が4px上にずれる。中央寄せは `top-1/2 + -translate-y-1/2` だが、既定は **peer variant**（`peer-data-[size=default]/menu-button:top-1.5`＝specificity (0,2,0)）で当たるため、**素の `top-1/2`(0,1,0) では勝てない**。同じ peer variant キーで上書きすると tailwind-merge が同一プロパティとして解決し後勝ちになる。またバッジは `rounded-full` にすると globals.css の**本文14px底上げの除外条件**に合致し、文字が肥大化しない（`rounded-md` のままだと 12px→14px に膨らむ） |
| 2026-07-15 | **CSS変数のテーマは一部だけ変えると取り残しが出る**: スーパー管理サイドバーは背景だけ紺→無彩色(`0 0% 10%`)に変更済みで、`--sidebar-accent`(紺 `213 45% 35%`)・`--sidebar-border` が紺のまま残り、アクティブ項目が**明度+25pt・色相ありで浮いていた**。通常管理画面の既存関係＝**「背景と同色相・明度+8pt」**（`220 13% 18%`→`218 14% 26%`）が事実上のルールなので、それに合わせて `0 0% 18%` に。**UIの「揃った/馴染む」は computed値の実測で確認する**（明度差・コントラスト比13.6:1 を数値で確認してから断言） |
| 2026-07-15 | **ファビコン/PWAアイコンの正本は `public/logo-mark.png`、生成は `node scripts/gen-pwa-icons.mjs`**（画像リサイズ方式。旧＝スクリプト内のベクターパス＋BG/FG定数で描画する方式は廃止）。マーク変更時は logo-mark.png を差し替えて再実行するだけ。**Next.js の `app/icon.*` は1形式に絞る**（`icon.svg` と `icon.png` が両方あると両方 `<link rel=icon>` が出て不整合）→ svg を削除して png に置換。**`.ico` は ImageMagick 無しでも PNG-in-ICO をNodeで組める**（6byteヘッダ＋16byteエントリ＋PNG本体。全モダンブラウザ対応）。検証は `sips -s format png` で読めるか＋`xxd -l 8` で type=1/count=1。**iOSは既存インストール分のアイコンが更新されない**（ホーム画面に再追加が必要） |
| 2026-07-15 | **「画像を使って」は再現SVGでは代替にならない**: 添付画像と同形状のパスがリポ内(`app/icon.svg`)にあったためインラインSVGで再現したが、北川さんの要件は**提供された正式データそのもの**。チャット添付は私からファイル化できないが、**元ファイルは Mac 上にある**（今回は `~/Desktop/Group 8963.png`）ので、`find`＋`sips`(寸法)＋`Read`(目視) で特定し `cp`→`cmp` でバイト一致を確認して採用するのが正解。再現物は削除して二重管理を残さない |
| 2026-07-15 その2 | **Next.js `<Link href="#xxx">` はハッシュだけのナビゲーションで自動スクロールが不安定**: SPA ルーターが介在すると `location.hash` は更新されるが `scrollIntoView` は呼ばれず、`html { scroll-behavior:smooth }` があっても機能しない。**対策**＝ページ内ハッシュリンクは `<a href="#xxx" onClick={e => { const t=document.getElementById('xxx'); if(t){ e.preventDefault(); t.scrollIntoView({behavior:'smooth'}); history.replaceState(null,'','#xxx') } }}>` のように onClick で明示的に `scrollIntoView` を呼ぶ。別ページからの `/features#feature-xxx` 遷移は普通のブラウザナビゲーションなので `[id] { scroll-margin-top:5rem }` が効いて 80px オフセット着地する（別ページ遷移とページ内リンクで挙動が違う） |
| 2026-07-15 その2 | **ネイティブ `<details>` の open 切替は瞬時＝CSS transition だけでは滑らかに開けない**: open 属性が付くと中身が瞬時に display される（DOM上は非表示→表示）ため、`transition: height` を当てても効かない。**Grid-rows[0fr→1fr] トリック**＝親を `grid transition-[grid-template-rows] duration-300` にし、中身を `overflow-hidden` の div でラップ→state で `grid-rows-[0fr]/[1fr]` 切替（`useState` + button で `<details>` の代わりに構築）。実測: 0px → 111px を 300ms cubic-bezier(0,0,0.2,1) で滑らかに補間 |
| 2026-07-15 その2 | **管理系ゲート画面は 3つの Provider (Admin/Portal/SuperAdmin) で重複**: 各画面が同じ「白背景+リキッドグラスダークカード+リキッドスペキュラ+BottomLogo」を独自に組んでいたため保守負債。`components/admin/GateShell.tsx` にリキッドグラス構造を切り出し（cardStyle は `/admin/login` と完全一致）、`icon` は `ReactNode` で受けて絵文字/lucide 両対応（`<ShieldAlert size={48} />` を呼び出し側から渡す）、`primary/secondary` の CTA ボタンで use case を吸収。1ファイル直せば 5画面（+404/500）に反映される。**スプラッシュ側**は `components/admin/AuthSplash.tsx`（白背景+`text-black/40 text-sm`）で認証中間8ページ（OAuth callback 2 + 後方互換リダイレクト 5 + loading）を統一 |
| 2026-07-15 その2 | **UIの「揃った」発言は実数値で証明する**（[[feedback-verify-ui-claims-numerically]]）: 「揃った」「同じ」と言う前に `preview_inspect` で font-size/color/margin/line-height/boundingBox を並べて完全一致を確認する。今回、PageHero の note prop を14px/white40 として実装しリードの18px/white60 と役割で分けたが、北川さんに「（news のリードと terms の最終更新日が）同じなのか？」と指摘されて初めて役割分割≠揃えたと気づいた。**役割で分けた要素は「揃えた」と呼ばない**、揃えるなら全対象要素のスタイルを同一にする（今回は note を廃止して children に一本化＝両者が同じ 18px/white60/mt-24 で解決）。**preview_screenshot が取れない/viewport 0px の場合も `preview_resize width=1280` で md+ 再現できる**＝検証サボりの言い訳にしない |
| 2026-07-15 その2 | **`/admin/members` 部分適用のトレードオフ**: 全 admin をダーク化するか、1画面だけダーク化するかは大きい判断。今回は北川さんの明示指示「A（部分適用）」で /admin/members だけダーク化したが、他 admin ページ（`/admin/dashboard`, `/admin/brand/*` 等）と AdminHeader/AppSidebar はライト基調のまま＝入るとちぐはぐが残る。全体ダーク化に舵を切るなら C 方針（別セッション大工事）へ切替判断が必要 |
| 2026-07-16 | **LPコピーと実装の食い違いを4ツール横断で解消（月次3回）**: 「無料で3回」LP コピーの実装が3ツール（stp/persona/personality）は**通算3回**でブロック・colors だけ**未実装で事実上無制限**という三重の乖離。統一方針=`MONTHLY_FREE_LIMIT=3` を毎月1日 0:00 JST リセット、カウント起点は `status='completed'` の `updated_at`。「有料SaaS本体を 0円と偽らない」ポリシーがあるため、後述 (④) の SoftwareApplication schema でも `offers` は同じ理由で省略した。**教訓**＝LPコピーの数値・回数は必ずコードの `const` と付き合わせる。定数だけ書いて消費側で参照されていない「デッドコード」の混在（`monthlyGenerations` が定義のみで参照ゼロ）に注意 |
| 2026-07-16 | **Google FAQ リッチリザルトは現行仕様で取れない（2023-08 以降）**: FAQPage schema を実装しても検索結果に Q&A 展開表示されない。Google は 2023-08 に FAQ リッチリザルトを政府・医療機関の公式サイトに**限定**した。一般企業サイトはどれだけ正しく書いても展開されない。ただし今回の実装は残す判断＝(a) 可視 FAQ セクション自体はロングテール検索・CV に効く（schema と無関係）(b) FAQPage schema 自体は害なし・将来 Google が方針を戻せば効く (c) 同時実装した BreadcrumbList/SoftwareApplication は実際に有効検出＝SERP 改善に効く。**教訓**＝schema を書くときは Google リッチリザルトテストで「検出されるか」を実測し、無いなら残す/削るを情報開示した上で判断する。「schema 書いたらリッチリザルトが出る」は今の常識ではない |
| 2026-07-16 | **API route の createClient はモジュールトップレベルで呼ばない（Preview ビルド落ちる）**: Next.js の `next build` は "Collecting page data" フェーズで各 route ハンドラのモジュールを評価するため、`const supabaseAdmin = createClient(URL, SERVICE_ROLE_KEY!)` を関数外で書くと `SUPABASE_SERVICE_ROLE_KEY` が undefined な環境（Vercel Preview 等）でビルドが落ちる。**対策**＝既存 `lib/supabase-admin.ts` の `getSupabaseAdmin()`（singleton lazy）を handler 内で呼ぶ形に統一。判定方法＝`grep -rE "^(const\|let\|var)[^=]*=[[:space:]]*createClient\(" app/api --include=route.ts` で行頭 const/let/var + createClient を機械抽出できるが、**helper 関数内の呼び出しは false positive** になるので、実装は「`createClient(` の最初の登場行が最初の `export function` より前か」を目視で追加確認する。**関連する潜在リスク**: `lib/supabase.ts` が module-top-level で `createBrowserClient(URL!, ANON_KEY!)` を実行しており、`import { supabase } from '@/lib/supabase'` する module を評価する環境で `NEXT_PUBLIC_SUPABASE_URL`/`NEXT_PUBLIC_SUPABASE_ANON_KEY` が未設定だと落ちる構造（現状は env が入っているので実害ゼロだが、他プロジェクト流用時に再発しうる） |
| 2026-07-16 | **3ドメインシナジー: sameAs は3サイトで完全同一配列にする**: include.bz / branding.bz / designnow.design を「同一運営者の1エンティティ」として Google/AI に名寄せさせるには、3サイトの Organization.sameAs を**同じ URL・同じ順序**の配列にする。バラバラだと名寄せが弱まる。あわせて `parentOrganization`/`publisher` で親 Organization ノード（`https://include.bz/#organization`）を参照させると、系統関係が明示できる。**教訓**＝ドメインを跨ぐ mesh は「schema」「相互リンク」「共通の運営者記載」の3辺が揃って初めて機能する（今回はフッターに DESIGN NOW リンクを追加して可視相互リンクも3辺完成） |
| 2026-07-16 | **他セッションと状態が違う可能性を疑う**: 北川さんから「ローカルが 10コミット遅れ、未追跡ファイル散乱、pull できない」と復旧指示が来たが、実測すると behind=0/ahead=0・未追跡なし・**前回セッションの実装だけが未コミットで残っていた**、という状況だった（複数セッション並行運用の情報ズレ）。**対策**＝指示に書かれた前提と実測が食い違う場合、指示に盲従せず先に `git status`/`git rev-list --count HEAD..origin/main`/`git stash list` で実測 → 指示の意図（「必ずコミット push まで完了」等）だけを汲んで手順を最適化する。指示のステップを字面どおり実行すると余計な stash 操作が入る |


---

## 6. プロジェクト間の依存

| 依存先 | 内容 |
|--------|------|
| dots.bz | Supabase認証パターンの共通化検討中 |
| include.bz | branding.bzのサービス説明ページからリンク |
