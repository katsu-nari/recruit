# 採用管理システム（株式会社スーパーレックス）

リクルート・doda等の求人媒体からの応募者情報を一元管理し、採用状況をリアルタイムで確認できる社内向け採用管理システムです。

## 目次

1. [システム構成](#システム構成)
2. [フォルダ構成](#フォルダ構成)
3. [画面一覧](#画面一覧)
4. [データベース設計](#データベース設計)
5. [API設計](#api設計)
6. [セットアップ手順](#セットアップ手順)
7. [初期データ・デモアカウント](#初期データデモアカウント)
8. [環境変数一覧](#環境変数一覧)
9. [デプロイ手順（Vercel + Supabase）](#デプロイ手順vercel--supabase)
10. [セキュリティ](#セキュリティ)
11. [今後の拡張ポイント](#今後の拡張ポイント)

---

## システム構成

| レイヤ | 技術 |
|---|---|
| フロントエンド | Next.js 16 (App Router) / React 19 / TypeScript |
| スタイリング | Tailwind CSS v4 |
| フォーム | react-hook-form + zod |
| ドラッグ&ドロップ | @dnd-kit（カンバン） |
| グラフ | recharts（ダッシュボード） |
| バックエンド | Supabase（PostgreSQL / Auth / Storage / RLS） |
| ホスティング | Vercel |

拠点（神戸・岡山赤磐・岡山早島・全拠点）は画面上部のプルダウンで切替可能。求人媒体（リクルート・doda）はマスタテーブル化されており、設定画面から追加可能な設計です。

---

## フォルダ構成

```
recruit/
├── docs/
│   ├── ER_DIAGRAM.md          # ER図（Mermaid）
│   └── API_DESIGN.md          # API（Server Actions）設計書
├── supabase/
│   ├── config.toml            # Supabase CLI設定（ローカル開発用）
│   ├── seed.sql                # 開発用シードデータ（デモユーザー・応募者）
│   └── migrations/             # 本番反映可能なマイグレーション一式
│       ├── 20260101000001_extensions_and_enums.sql
│       ├── 20260101000002_core_tables.sql
│       ├── 20260101000003_functions_triggers.sql
│       ├── 20260101000004_rls_policies.sql
│       ├── 20260101000005_storage.sql
│       ├── 20260101000006_master_data.sql
│       ├── 20260101000007_views_and_stats.sql
│       └── 20260101000008_duplicate_check_function.sql
├── src/
│   ├── app/
│   │   ├── login/, forgot-password/, reset-password/, auth/callback/   # 認証系（未ログインでもアクセス可）
│   │   └── (app)/              # ログイン必須の画面群（共通レイアウト適用）
│   │       ├── dashboard/       # ダッシュボード
│   │       ├── applicants/      # 応募者一覧・詳細・新規登録・編集
│   │       ├── kanban/          # カンバン
│   │       ├── interviews/      # 面接カレンダー
│   │       ├── import/          # CSV取込
│   │       ├── users/           # ユーザー管理（管理者専用）
│   │       └── settings/        # 設定
│   ├── components/
│   │   ├── ui/                  # 汎用UIコンポーネント（Button, Input, Dialog, Tabs 等）
│   │   ├── layout/               # サイドバー・ヘッダー・パンくず・拠点セレクタ
│   │   ├── auth/                 # ログイン等のフォーム
│   │   ├── dashboard/             # KPIカード・グラフ
│   │   ├── applicants/            # 応募者一覧・詳細・フォーム・重複ダイアログ
│   │   ├── interviews/            # 面接フォーム・カレンダー
│   │   ├── kanban/                # カンバンボード
│   │   ├── import/                # CSVマッピング・取込ウィザード
│   │   ├── users/                 # ユーザー管理ダイアログ
│   │   └── settings/               # 設定画面パーツ
│   ├── lib/
│   │   ├── supabase/              # Supabaseクライアント（browser/server/admin/middleware)
│   │   ├── services/               # ビジネスロジック（Supabaseクエリ本体）
│   │   ├── actions/                 # Server Actions（services層の薄いラッパー、認可・再検証）
│   │   ├── validation/              # zodスキーマ
│   │   ├── auth/                     # ログインユーザー取得・権限チェック
│   │   ├── calendar/                 # カレンダー期間計算ユーティリティ
│   │   └── utils/                     # 日付フォーマット等の汎用関数
│   ├── types/
│   │   ├── database.ts             # Supabaseデータベース型定義
│   │   └── labels.ts               # 日本語ラベル・カンバン表示順等の定数
│   └── proxy.ts                     # 認証ガード（Next.js 16のmiddleware後継）
├── .env.example
└── README.md
```

---

## 画面一覧

| 画面 | パス | 概要 |
|---|---|---|
| ログイン | `/login` | メール+パスワード認証 |
| パスワード再設定申請 | `/forgot-password` | 再設定メール送信 |
| パスワード再設定 | `/reset-password` | 新パスワード設定 |
| ダッシュボード | `/dashboard` | KPI・グラフ・本日/今週の面接・重複候補件数等 |
| 応募者一覧 | `/applicants` | 検索・絞込・並び替え・ページネーション |
| 応募者詳細 | `/applicants/[id]` | 基本情報・添付ファイル・面接履歴・応募履歴・操作履歴（タブ） |
| 応募者新規登録 | `/applicants/new` | 重複チェック付き登録フォーム |
| 応募者編集 | `/applicants/[id]/edit` | 応募情報・ステータス編集 |
| カンバン | `/kanban` | ドラッグ&ドロップで選考ステータス変更 |
| 面接カレンダー | `/interviews` | 月/週/日表示、面接登録・編集・日程変更 |
| CSV取込 | `/import` | 媒体別マッピング設定・取込プレビュー・重複確認・実行 |
| ユーザー管理 | `/users` | 管理者専用: 作成・削除・パスワードリセット・権限変更 |
| 設定 | `/settings` | アカウント情報・パスワード変更・拠点/媒体マスタ |

---

## データベース設計

正規化された PostgreSQL スキーマです。詳細は [`docs/ER_DIAGRAM.md`](docs/ER_DIAGRAM.md) を参照してください。主なテーブル:

- `profiles` — システム利用者（`auth.users`と1:1）
- `sites` — 拠点マスタ（神戸/岡山赤磐/岡山早島）
- `sources` — 応募媒体マスタ（リクルート/doda。行追加で拡張可能）
- `applicant_persons` — 応募者マスタ（名寄せ単位。再応募でも1人1レコード）
- `applications` — 応募（1回の応募単位。ステータス・選考結果を保持）
- `attachments` — 履歴書/職務経歴書（Supabase Storage参照）
- `interviews` / `interview_interviewers` — 面接予定・実績（面接官は複数登録可）
- `duplicate_candidates` — 重複候補の記録
- `audit_logs` — 操作履歴（**追記専用・削除不可**）
- `csv_import_mappings` / `csv_import_batches` / `csv_import_rows` — CSV取込関連
- `notifications` — 将来のメール/Teams通知連携用スタブ

ダッシュボード集計・重複チェックはDB側のRPC関数（`get_dashboard_stats`, `find_duplicate_applicants`）で実装し、往復回数とアプリ側ロジックを削減しています。

---

## API設計

詳細は [`docs/API_DESIGN.md`](docs/API_DESIGN.md) を参照してください。本システムは Next.js の **Server Actions** をAPI層として採用しており、Supabase RLSと連携した認可を行っています。

---

## セットアップ手順

### 前提

- Node.js 20.9 以上
- Supabase CLI（ローカル開発時。`npm install -g supabase` または `npx supabase`）
- Docker（Supabaseのローカルスタックを動かす場合）

### 1. 依存関係のインストール

```bash
npm install
```

### 2. Supabaseプロジェクトの準備

**ローカルで動かす場合:**

```bash
npx supabase start        # ローカルSupabaseスタックを起動
npx supabase db reset     # migrations + seed.sql を適用
```

起動後に表示される `API URL` / `anon key` / `service_role key` を `.env.local` に設定してください。

**Supabaseクラウドプロジェクトを使う場合:**

```bash
npx supabase link --project-ref <your-project-ref>
npx supabase db push       # migrations を本番/開発プロジェクトへ適用
```

マスタデータ（拠点・応募媒体・CSVマッピング初期値）は migration に含まれているため `db push` だけで投入されます。`supabase/seed.sql` はデモデータのため、動作確認用途でのみ本番以外に実行してください。

### 3. 環境変数の設定

`.env.example` を `.env.local` にコピーし、値を設定します（詳細は [環境変数一覧](#環境変数一覧)）。

```bash
cp .env.example .env.local
```

### 4. Storageバケットの確認

`resumes` バケットは migration (`20260101000005_storage.sql`) で自動作成されます（非公開・PDF限定・10MB上限）。Supabase Dashboard側での追加設定は不要です。

### 5. 開発サーバー起動

```bash
npm run dev
```

[http://localhost:3000](http://localhost:3000) にアクセスし、[デモアカウント](#初期データデモアカウント)でログインしてください（`supabase db reset` でシードデータを投入した場合）。

### 6. ビルド・Lint

```bash
npm run build   # 型チェック含む本番ビルド
npx eslint .    # Lint
```

---

## 初期データ・デモアカウント

`supabase/seed.sql` をローカル/開発環境に投入すると、以下のデモアカウント（全て同一パスワード）と応募者サンプルデータが作成されます。

| メールアドレス | パスワード | 権限 |
|---|---|---|
| admin@superrex.example.com | Password123! | システム管理者 |
| yamada@superrex.example.com | Password123! | 一般ユーザー |
| suzuki@superrex.example.com | Password123! | 一般ユーザー |

サンプルデータには、選考中・内定・入社・辞退・不採用・再応募・重複候補のケースが一通り含まれています。

> **注意:** 本番環境にはデモアカウント・ダミー個人情報を投入しないでください。本番用の管理者アカウントは、Supabase Dashboardの SQL Editor または Supabase Auth Admin API から作成することを推奨します（詳細は次項）。

---

## 環境変数一覧

`.env.example` を参照。

| 変数名 | 必須 | 説明 |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ | SupabaseプロジェクトのURL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✅ | Supabase匿名キー（クライアント公開可・RLSで保護） |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅ | Supabaseサービスロールキー（**サーバー専用・非公開**。ユーザー管理機能で使用） |
| `NEXT_PUBLIC_SITE_URL` | ✅ | アプリの公開URL（パスワード再設定メールのリンク生成に使用） |

`SUPABASE_SERVICE_ROLE_KEY` は Vercel 等にデプロイする際も **Server-side専用の環境変数**として設定し、`NEXT_PUBLIC_` プレフィックスを付けないこと。

---

## デプロイ手順（Vercel + Supabase）

### 1. Supabaseプロジェクトの作成

1. [Supabase Dashboard](https://supabase.com/dashboard) で新規プロジェクトを作成。
2. `npx supabase link --project-ref <project-ref>` でローカルとリンク。
3. `npx supabase db push` で migrations を適用（拠点・媒体マスタ・RLS・ストレージバケットまで全て構築されます）。
4. Supabase Dashboard > Authentication > URL Configuration で、Site URL / Redirect URLs に本番ドメイン（例: `https://recruit.example.com/**`）を追加。
5. Authentication > Email テンプレートで、パスワード再設定メールの文言を必要に応じて調整。
6. 最初の管理者ユーザーを作成（SQL Editorで以下を実行、またはユーザー作成後に`profiles.role`を`admin`に更新）:

```sql
-- Auth > Users から先にユーザーを作成した後、role を admin に変更
update public.profiles set role = 'admin' where email = 'admin@your-company.example.com';
```

### 2. Vercelへのデプロイ

1. GitHubリポジトリをVercelにインポート。
2. Framework Preset は自動検出（Next.js）。
3. Vercel Project Settings > Environment Variables に [環境変数一覧](#環境変数一覧) を設定。
4. デプロイ実行。`npm run build` が自動的に走ります。

### 3. デプロイ後の確認

- ログイン画面が表示されること
- 管理者アカウントでログインし、ユーザー管理画面からメンバーを追加できること
- 添付ファイルのアップロード/ダウンロードが正常に動作すること（Storageバケットのポリシー確認）

---

## セキュリティ

- **認証**: Supabase Auth（メール+パスワード）。未ログイン状態では `src/proxy.ts` により全画面が `/login` にリダイレクトされる。
- **RLS**: 全テーブルで有効化。参照は認証済みユーザーのみ、更新系もセッションユーザーの権限に応じて制御（管理者専用テーブルは`is_admin()`関数で判定）。
- **操作履歴（監査ログ）**: `audit_logs` テーブルには UPDATE/DELETE のRLSポリシーを一切作成していないため、管理者を含め誰も改ざん・削除できない。ステータス変更・権限変更・面接情報変更等はDBトリガーで自動記録される。
- **SQLインジェクション対策**: Supabaseクライアント（PostgREST経由）はパラメータ化されたクエリのみを発行し、生SQL文字列結合を行わない。
- **XSS対策**: Reactのデフォルトエスケープに加え、`dangerouslySetInnerHTML`は使用していない。
- **CSRF対策**: Server Actionsは Next.js が発行するOriginチェック付きのPOSTとして送信され、Cookieベースのセッションと組み合わせて保護される。
- **入力チェック**: 全フォームで zod によるスキーマバリデーションを実施（クライアント・サーバー双方）。
- **ファイルアップロード制限**: PDF形式のみ、10MBまで（クライアント側 + Storageバケット設定 + サーバー側の三重チェック）。
- **ファイルアクセス制御**: Storageは非公開バケットとし、署名付きURL（5分間有効）でのみダウンロード可能。削除はアップロード者本人または管理者のみ。

---

## 今後の拡張ポイント

- **メール/Teams通知**: `notifications` テーブルと `channel` カラム（email/teams）を用意済み。面接リマインダーやステータス変更通知を、Supabase Edge Functions や外部ジョブから `notifications` に書き込み→送信する形で追加可能。
- **CSV取込対応媒体の追加**: `sources` テーブルに行を追加し、`csv_import_mappings` にマッピングを設定するだけで新媒体に対応可能（コード変更不要）。
- **拠点・求人媒体の追加**: いずれもマスタテーブルのため、管理者が設定画面（媒体）またはSQLで拠点を追加するだけで対応可能。
