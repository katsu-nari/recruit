# API設計

## アーキテクチャ方針

本システムは Next.js App Router の **Server Actions** を主たる API 層として採用している。

理由:

- 全ての操作はログイン済みユーザーのセッション（Supabase Auth Cookie）を必要とし、社内ツールとして外部公開APIは不要。
- Server Action は Supabase の RLS（Row Level Security）が効いたセッション付きクライアントをそのまま利用できるため、認可ロジックの二重管理（API側 + DB側）を避けられる。
- `src/lib/services/*.ts` にビジネスロジック（Supabase へのクエリ）を集約し、`src/lib/actions/*.ts`（Server Action）がその薄いラッパー（権限チェック・エラーハンドリング・キャッシュ再検証）となる構成。将来 REST/GraphQL API を追加する場合も、`services` 層をそのまま再利用できる。
- 参照系（一覧・詳細取得）は Server Component から直接 `services` 層の関数を呼び出し、SSRで完結させている（クライアント側フェッチ不要）。

以下、Server Action を「エンドポイント」とみなして仕様を記述する。各関数は `"use server"` ディレクティブを持つファイルに定義されており、クライアントコンポーネントから直接 import して呼び出せる（内部的には POST リクエストとして扱われる）。

戻り値は原則として以下の判別可能なユニオン型（`ActionResult`）:

```ts
type ActionResult = { ok: true } | { ok: false; error: string };
```

---

## 認証 `src/lib/actions/auth.ts`

| 関数 | 引数 | 戻り値 | 説明 |
|---|---|---|---|
| `signInAction` | `email, password` | `ActionResult` | メール+パスワードでログイン |
| `signOutAction` | - | `redirect("/login")` | ログアウト |
| `requestPasswordResetAction` | `email` | `ActionResult` | パスワード再設定メール送信（メール存在有無を推測されないよう常に成功を返す） |
| `updatePasswordAction` | `newPassword` | `ActionResult` | ログイン中（またはリカバリセッション中）のユーザーのパスワードを更新 |

---

## 応募者・応募 `src/lib/actions/applicants.ts`

| 関数 | 引数 | 権限 | 説明 |
|---|---|---|---|
| `checkDuplicatesAction` | `{ name, phone?, email?, birthDate? }` | ログイン済み | 重複候補を優先順位順（メール→電話→氏名+生年月日→氏名+電話）で返す |
| `createApplicantAction` | 応募者・応募情報一式 + `existingApplicantId?`, `acknowledgedDuplicates?` | ログイン済み | 応募者(人物)+応募を新規作成。`existingApplicantId` 指定時は既存の`applicant_persons`に紐付け（再応募） |
| `updateApplicantAction` | `applicationId, applicantId, patch` | ログイン済み | 応募者情報・応募情報を更新 |
| `updateApplicationStatusAction` | `applicationId, status` | ログイン済み | ステータス変更（カンバンD&D・詳細画面のプルダウンから使用）。内定/入社時は日付未設定なら自動セット |
| `deleteApplicantAction` | `applicationId` | **管理者のみ** | 応募データを削除 |

読み取り（Server Componentから直接呼び出し、`src/lib/services/applicants.ts`）:

- `listApplications(filters, sort, pagination)` — 検索・絞込・並び替え・ページネーション
- `listApplicationsForKanban(siteId)` — カンバン用全件取得
- `getApplicationDetail(applicationId)`
- `getApplicantHistory(applicantPersonId)` — 再応募履歴（時系列）
- `listActiveApplicantOptions()` — 面接登録時の応募者選択肢

---

## 面接 `src/lib/actions/interviews.ts`

| 関数 | 引数 | 説明 |
|---|---|---|
| `createInterviewAction` | 面接情報一式（`applicationId`含む） | 面接予定を新規登録（面接官複数指定可） |
| `updateInterviewAction` | `interviewId, applicationId, patch` | 面接情報を更新 |
| `rescheduleInterviewAction` | `interviewId, applicationId, scheduledAt` | 日時のみ変更しステータスを「日程変更」に |
| `deleteInterviewAction` | `interviewId, applicationId` | 面接記録を削除 |

読み取り: `listInterviewsInRange({from, to, siteId})`（カレンダー用）, `listInterviewsByApplication(applicationId)`（詳細タブ用）

---

## 添付ファイル `src/lib/actions/attachments.ts`

| 関数 | 引数 | 説明 |
|---|---|---|
| `uploadAttachmentAction` | `FormData{applicationId, fileType, file}` | Supabase Storage(`resumes`バケット)へアップロードし、`attachments`にメタデータ登録。PDF・10MBまでのバリデーションあり |
| `deleteAttachmentAction` | `attachmentId, filePath, applicationId` | ストレージとメタデータの両方を削除 |
| `getAttachmentDownloadUrlAction` | `filePath` | 5分間有効な署名付きURLを発行 |

---

## ユーザー管理 `src/lib/actions/users.ts`（全て管理者専用）

| 関数 | 引数 | 説明 |
|---|---|---|
| `createUserAction` | `{email, fullName, role, password}` | Supabase Auth Admin API でユーザー作成（`service_role`キー使用、サーバー専用） |
| `deleteUserAction` | `userId` | ユーザー削除（自分自身は削除不可） |
| `resetUserPasswordAction` | `userId, newPassword` | 管理者による強制パスワードリセット |
| `updateUserAction` | `userId, {fullName, role, isActive}` | 氏名・権限・有効/無効の変更 |

---

## CSV取込 `src/lib/actions/csvImport.ts`

| 関数 | 引数 | 説明 |
|---|---|---|
| `saveImportMappingsAction` | `sourceId, mappings[]` | 媒体ごとのCSV列マッピングを保存（管理者のみ） |
| `buildImportPreviewAction` | `sourceId, csvRows[]` | CSV行をマッピング定義に従いシステム項目へ変換し、行ごとに重複チェックを実施してプレビューを返す |
| `runCsvImportAction` | `{sourceId, siteId, fileName, rows[](decision付き)}` | プレビューで決定した取込方法（新規登録/再応募として登録/スキップ）に従って一括登録。`csv_import_batches`/`csv_import_rows`に結果を記録 |

---

## マスタ `src/lib/actions/masters.ts`

| 関数 | 引数 | 説明 |
|---|---|---|
| `createSourceAction` | `name` | 応募媒体マスタへの追加（管理者のみ。将来の媒体追加に対応） |

---

## ダッシュボード集計（DB RPC関数）

パフォーマンスとクエリ数削減のため、複雑な集計は PostgreSQL の RPC 関数として実装し、1回の呼び出しで取得する。

### `get_dashboard_stats(p_site_id uuid) returns jsonb`

拠点で絞り込んだ以下の統計値を1つのJSONで返す:

`status_counts`, `source_breakdown`, `site_breakdown`, `monthly_breakdown`（直近12ヶ月）, `interviews_today`, `interviews_this_week`, `interviews_tomorrow`, `duplicate_candidates_count`, `unevaluated_interviews_count`, `offer_pending_count`, `source_hire_rate`, `site_hire_rate`, `assignee_hired_counts`, `avg_days_to_offer`, `avg_days_to_hire`

呼び出し: `supabase.rpc("get_dashboard_stats", { p_site_id })`

### `find_duplicate_applicants(p_name, p_phone, p_email, p_birth_date) returns table`

重複候補の応募者IDと一致理由・優先順位を返す。

呼び出し: `supabase.rpc("find_duplicate_applicants", {...})`

---

## ビュー（読み取り専用の結合済みデータ）

- `v_application_list` — 応募者一覧・カンバン・検索で使用する非正規化ビュー（`applications` + `applicant_persons` + `sites` + `sources` + `profiles`）
- `v_interview_schedule` — カレンダー・面接一覧用（`interviews` + `applications` + `applicant_persons` + `sites` + 面接官名の配列集約）

両ビューとも `security_invoker = true` で作成されているため、呼び出したユーザーのRLSがそのまま適用される。

---

## エラーハンドリング

全 Server Action は例外を内部で捕捉し、`{ ok: false, error: string }` を返す（例外をそのままクライアントに伝播させない）。日本語のエラーメッセージを画面上部のトースト通知で表示する。

## 認可

- 各 Server Action の冒頭で `requireUser()` / `requireAdmin()`（`src/lib/auth/current-user.ts`）を呼び出し、未ログイン・権限不足の場合は例外を投げる。
- これはUXのための一次防御であり、**最終的な防御はSupabaseのRLSポリシー**（`supabase/migrations/20260101000004_rls_policies.sql`）である。クライアントを直接操作されても、DBレベルで権限外の操作は拒否される。
