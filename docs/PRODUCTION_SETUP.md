# 本番セットアップ手順

このドキュメントは、実際の Supabase プロジェクト・Vercel を使って本番環境を立ち上げるための手順書です。
「私が担当する作業」と「あなた（リポジトリのオーナー）に行っていただく作業」を明記しています。

---

## 全体の流れ

1. **[あなた]** Supabaseプロジェクトを作成し、接続情報を私に共有
2. **[私]** Migration実行・Storage Bucket確認・Auth設定・RLS確認・初期管理者ユーザー作成
3. **[あなた]** Vercelでリポジトリをインポート（環境変数は私が用意します）
4. **[私/あなた]** 動作確認

---

## 1. Supabaseプロジェクト作成手順 【あなたの作業】

1. https://supabase.com/dashboard にログイン（アカウントがなければ作成）。
2. 「New project」をクリック。
3. 以下を入力:
   - **Name**: `recruit-superrex`（任意）
   - **Database Password**: 強力なパスワードを生成・保存（後で使います）
   - **Region**: `Northeast Asia (Tokyo)` を推奨（日本国内利用のため）
   - **Pricing Plan**: 用途に応じて選択（無料枠で動作確認は可能）
4. 「Create new project」をクリックし、プロビジョニング完了（1〜2分）を待つ。
5. プロジェクト作成後、**Project Settings > API** を開き、以下をコピー:
   - **Project URL**（例: `https://xxxxxxxxxxxx.supabase.co`）
   - **anon public** キー
   - **service_role** キー（⚠️ 機密情報。取り扱い注意）
6. **Project Settings > Database > Connection string** から、`URI` 形式の接続文字列（`postgresql://postgres:[YOUR-PASSWORD]@...`）をコピー、またはパスワードのみ控えておく。

### 私に共有いただきたい情報

以下をこのチャットで共有してください（後述の「取り扱い」も参照）:

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
DB_PASSWORD=              # Database Password（migration実行に使用、実行後は破棄可）
```

> **取り扱いについて**: `service_role` キーと `DB_PASSWORD` は強い権限を持つ機密情報です。共有後、私はこの環境変数をローカルの `.env.local`（Gitには含めません）にのみ保存し、Migration実行・管理者ユーザー作成・動作確認にのみ使用します。作業完了後は、必要であれば Supabase Dashboard から **Database Password のリセット**をしていただくと、より安全です（Project Settings > Database > Reset database password）。

---

## 2. Migration実行 【私の作業】

情報共有後、以下を実行します（実行結果はこのチャットで報告します）。

```bash
npx supabase link --project-ref <project-ref>   # Project URL から project-ref を抽出
npx supabase db push                              # supabase/migrations/ を全て適用
```

適用される内容:
- 全テーブル・Enum型・インデックス（`20260101000001`〜`20260101000002`）
- トリガー関数（updated_at自動更新、操作履歴自動記録、auth.users→profiles自動作成）（`20260101000003`）
- RLSポリシー全テーブル分（`20260101000004`）
- Storage バケット `resumes` の作成とポリシー（`20260101000005`）
- マスタデータ投入: 拠点（神戸/岡山赤磐/岡山早島）・応募媒体（リクルート/doda）・CSV初期マッピング（`20260101000006`）
- ビュー・ダッシュボード集計RPC（`20260101000007`）
- 重複チェックRPC（`20260101000008`）

**注意**: `supabase/seed.sql` はデモ用データ（ダミー個人情報・デモアカウント）です。本番プロジェクトには投入しません。

---

## 3. Storage Bucket作成 【自動・確認のみ】

`resumes` バケットは migration (`20260101000005_storage.sql`) 内で自動作成されます（非公開・PDF限定・10MB上限）。追加作業は不要ですが、念のため以下で確認します。

```sql
select id, public, file_size_limit, allowed_mime_types from storage.buckets where id = 'resumes';
```

Supabase Dashboard の **Storage** タブでも `resumes` バケットが存在し、鍵アイコン（非公開）になっていることを目視確認します。

---

## 4. Auth設定 【私が設定 / 一部あなたの確認推奨】

Supabase Dashboard **Authentication > URL Configuration** で以下を設定します（Management APIまたはダッシュボードで実施）:

- **Site URL**: `https://<あなたの本番ドメイン>`（Vercelデプロイ後のURLに合わせて更新）
- **Redirect URLs**: `https://<本番ドメイン>/auth/callback`, `https://<本番ドメイン>/reset-password` を追加

**Authentication > Providers > Email** で:
- 「Enable Email provider」がONであることを確認
- 本システムは管理者が Admin API 経由でユーザーを作成し `email_confirm: true` で即時有効化するため、**Confirm email（新規登録時のメール確認）は運用上は不要**（一般ユーザーのセルフサインアップは実装していないため）

**Authentication > Emails** で、パスワード再設定メールのテンプレート（件名・本文）を日本語に調整することを推奨します（任意）。

> Vercelのドメインが確定するまでSite URLは仮設定となるため、Vercelデプロイ完了後に**あなたによる最終確認・更新**をお願いします（手順は本ドキュメント6章）。

---

## 5. RLS確認 【私の作業】

以下を本番プロジェクトに対して実行し、意図通りにRLSが機能しているか確認します（ローカルのPostgreSQLでは検証済み。本番でも再確認）。

```sql
-- 1. 全テーブルでRLSが有効になっているか
select relname, relrowsecurity
from pg_class
where relnamespace = 'public'::regnamespace and relkind = 'r';
-- 全て relrowsecurity = true であること

-- 2. audit_logs に UPDATE/DELETE ポリシーが存在しないこと（誰も削除・改変できない）
select polname, polcmd from pg_policies where tablename = 'audit_logs';
-- SELECT と INSERT のみが存在すること
```

加えて、実際にアプリケーションから一般ユーザー・管理者それぞれでログインし、以下を確認します:

- 一般ユーザーは `/users`（ユーザー管理画面）にアクセスできない（リダイレクトされる）
- 一般ユーザーはユーザーの削除・作成ができない
- 管理者は上記操作が可能

---

## 6. Vercelデプロイ手順 【あなたの作業】

1. https://vercel.com にログイン（GitHubアカウントで連携推奨）。
2. 「Add New... > Project」から **Import Git Repository** を選択し、`katsu-nari/recruit` を選択。
3. **Import** をクリック（Next.jsは自動検出されます。ビルド設定の変更は不要）。
4. **Environment Variables** に以下を設定（値は私が提供します。Production/Preview/Development 全てにチェック):

```
NEXT_PUBLIC_SUPABASE_URL=<Supabase Project URL>
NEXT_PUBLIC_SUPABASE_ANON_KEY=<Supabase anon key>
SUPABASE_SERVICE_ROLE_KEY=<Supabase service_role key>
NEXT_PUBLIC_SITE_URL=<デプロイ後に確定するVercel URL。一旦は https://recruit-superrex.vercel.app 等の予測値でも可。後で更新可能>
```

5. **Deploy** をクリックし、ビルド完了を待つ（数分）。
6. デプロイ完了後に発行されるURL（例: `https://recruit-xxxx.vercel.app`、独自ドメインを設定した場合はそちらのURL）を確認。
7. **`NEXT_PUBLIC_SITE_URL` を実際のURLに更新**し、Redeploy（Vercel Dashboard > Deployments > 最新 > "Redeploy"）。
8. Supabase Dashboard の **Authentication > URL Configuration** で、Site URL / Redirect URLs も実際のURLに更新（本ドキュメント4章参照）。

---

## 7. .env.local の設定（ローカル開発用）【私が作成】

Vercelとは別に、ローカルで `npm run dev` する場合用に、リポジトリ直下の `.env.local`（Git管理外）へ以下を設定します。共有いただいた値をそのまま使用します。

```
NEXT_PUBLIC_SUPABASE_URL=<Supabase Project URL>
NEXT_PUBLIC_SUPABASE_ANON_KEY=<Supabase anon key>
SUPABASE_SERVICE_ROLE_KEY=<Supabase service_role key>
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

---

## 8. 初期管理者ユーザー作成 【私の作業】

`scripts/create-admin-user.mjs` を使い、Supabase Auth Admin API 経由で最初のシステム管理者を作成します。

```bash
node --env-file=.env.local scripts/create-admin-user.mjs \
  --email "admin@superrex.example.com" \
  --name "採用 管理者" \
  --password "初回ログイン用の強力なパスワード"
```

実行後、`public.profiles` にも `role = 'admin'` として自動反映されます（`on_auth_user_created` トリガー）。

初回ログイン後は、**設定画面からパスワードを変更**するか、ユーザー管理画面から管理者自身のパスワードをリセットすることを推奨します。

---

## 9. 動作確認手順

デプロイ完了後、以下を実際にブラウザで確認します。

| # | 確認項目 | 手順 | 期待結果 |
|---|---|---|---|
| 1 | ログイン | 本番URLへアクセスし、作成した管理者アカウントでログイン | ダッシュボードが表示される |
| 2 | 拠点セレクタ | 画面上部のプルダウンを操作 | 全拠点/神戸/岡山赤磐/岡山早島に切り替わり、ダッシュボードの数値が変わる |
| 3 | 応募者登録 | 「応募者一覧」→「新規登録」から1件登録 | 重複チェックが走り、一覧・カンバンに反映される |
| 4 | 重複チェック | 同じ電話番号で再度登録を試みる | 重複警告ダイアログが表示される |
| 5 | カンバン | カンバン画面でカードをドラッグ&ドロップ | ステータスが更新され、応募者詳細の操作履歴に記録される |
| 6 | 面接登録 | 応募者詳細→面接履歴→「面接を登録」 | カレンダー(`/interviews`)に反映される |
| 7 | ファイルアップロード | 応募者詳細→添付ファイル→履歴書PDFをアップロード | 一覧に表示され、ダウンロードできる |
| 8 | ユーザー管理 | 管理者で `/users` にアクセスし、一般ユーザーを1名作成 | 作成でき、一覧に表示される |
| 9 | 権限制御 | 作成した一般ユーザーでログインし `/users` にアクセス | ダッシュボードにリダイレクトされる |
| 10 | パスワード再設定 | ログアウト→「パスワードをお忘れですか？」からメール送信 | 再設定メールが届き、リンクから新パスワードを設定できる |
| 11 | CSV取込 | `/import` でサンプルCSVをアップロードしプレビュー・取込 | 応募者一覧に反映される |
| 12 | 操作履歴 | 任意の応募者詳細→操作履歴タブ | ステータス変更等の履歴が時系列で表示される（削除ボタンは存在しない） |

すべて確認できれば本番稼働開始です。
