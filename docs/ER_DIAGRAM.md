# ER図

採用管理システムのデータベース ER 図です（Mermaid記法）。GitHub上やMermaid対応エディタでそのままレンダリングできます。

```mermaid
erDiagram
    profiles ||--o{ applications : "担当者として"
    profiles ||--o{ interviews : "面接官として(N:N)"
    profiles ||--o{ interview_interviewers : ""
    profiles ||--o{ audit_logs : "操作者"
    profiles ||--o{ attachments : "アップロード者"
    profiles ||--o{ csv_import_batches : "取込実行者"

    sites ||--o{ applications : "募集拠点"
    sites ||--o{ applications : "希望勤務地(desired_site)"

    sources ||--o{ applications : "応募媒体"
    sources ||--o{ csv_import_mappings : ""
    sources ||--o{ csv_import_batches : ""

    applicant_persons ||--o{ applications : "1人が複数応募(再応募)"
    applicant_persons ||--o{ duplicate_candidates : "重複候補として検出された側"

    applications ||--o{ attachments : ""
    applications ||--o{ interviews : ""
    applications ||--o{ duplicate_candidates : "登録時に重複検出された応募"

    interviews ||--o{ interview_interviewers : ""

    csv_import_batches ||--o{ csv_import_rows : ""
    csv_import_rows }o--o| applicant_persons : "作成した場合"
    csv_import_rows }o--o| applications : "作成した場合"

    profiles {
        uuid id PK
        text email
        text full_name
        user_role role "admin/user"
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    sites {
        uuid id PK
        text code UK "kobe/okayama_akaiwa/okayama_hayashima"
        text name
        int sort_order
        boolean is_active
    }

    sources {
        uuid id PK
        text code UK "recruit/doda/..."
        text name
        boolean is_active
        int sort_order
    }

    applicant_persons {
        uuid id PK
        text name
        text name_kana
        text phone
        text email
        date birth_date
        timestamptz created_at
        timestamptz updated_at
    }

    applications {
        uuid id PK
        uuid applicant_id FK
        uuid site_id FK
        uuid source_id FK
        uuid desired_site_id FK
        text desired_job_type
        date applied_date
        application_status status
        text decline_reason
        text rejection_reason
        date offer_date
        date hire_date
        uuid assignee_id FK
        text memo
        uuid created_by FK
        uuid updated_by FK
        timestamptz created_at
        timestamptz updated_at
    }

    attachments {
        uuid id PK
        uuid application_id FK
        attachment_type file_type "resume/resume_cv"
        text file_path
        text file_name
        bigint file_size
        uuid uploaded_by FK
        timestamptz created_at
    }

    interviews {
        uuid id PK
        uuid application_id FK
        interview_type interview_type "first/second/final"
        timestamptz scheduled_at
        int duration_minutes
        interview_format format "onsite/online"
        text location
        interview_status status
        smallint evaluation "1-5"
        text comment
        uuid created_by FK
        uuid updated_by FK
    }

    interview_interviewers {
        uuid interview_id FK
        uuid profile_id FK
    }

    duplicate_candidates {
        uuid id PK
        uuid application_id FK
        uuid matched_applicant_id FK
        uuid matched_application_id FK
        text match_reason "email/phone/name_birth_date/name_phone"
        duplicate_candidate_status status
        timestamptz created_at
        timestamptz resolved_at
        uuid resolved_by FK
    }

    audit_logs {
        uuid id PK
        uuid actor_id FK
        text actor_name
        text action
        text target_table
        uuid target_id
        text target_label
        text field_name
        text old_value
        text new_value
        timestamptz created_at
    }

    csv_import_mappings {
        uuid id PK
        uuid source_id FK
        text field_key
        text csv_column_name
        boolean is_required
    }

    csv_import_batches {
        uuid id PK
        uuid source_id FK
        text file_name
        uuid imported_by FK
        import_batch_status status
        int total_rows
        int success_rows
        int duplicate_rows
        int error_rows
        timestamptz created_at
        timestamptz completed_at
    }

    csv_import_rows {
        uuid id PK
        uuid batch_id FK
        int row_number
        jsonb raw_data
        import_row_status status
        text error_message
        uuid applicant_id FK
        uuid application_id FK
    }

    notifications {
        uuid id PK
        text type
        notification_channel channel "email/teams(将来)"
        uuid recipient_id FK
        text subject
        text body
        jsonb payload
        notification_status status
        text related_table
        uuid related_id
    }
```

## 設計メモ

- **`applicant_persons` と `applications` の分離**が本設計の要。`applicant_persons` は人物そのもの（名寄せの単位）を表し、`applications` は「1回の応募」を表す。同一人物が複数回応募（再応募）しても `applicant_persons` は1レコードのまま、`applications` が複数件ぶら下がる。これにより応募履歴タブで時系列に全応募を表示できる。
- **`duplicate_candidates`** は登録時に重複疑いを検出した場合の記録テーブル。ダッシュボードの「重複候補件数」にも使用。
- **`audit_logs`** はUPDATE/DELETEのポリシーを一切作成していないため、RLS上どのロールからも変更・削除できない（追記専用）。
- **`sites`（拠点）と `sources`（応募媒体）**はマスタテーブル化されており、行追加のみで拡張できる設計（例: 新媒体「Indeed」の追加、新拠点の追加）。
- **`interview_interviewers`** は面接官の複数登録に対応する中間テーブル。
