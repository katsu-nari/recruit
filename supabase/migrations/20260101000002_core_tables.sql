-- ============================================================================
-- Migration 0002: Core tables
-- ============================================================================

-- ---------------------------------------------------------------------------
-- profiles: auth.users の拡張プロフィール（システム利用者）
-- ---------------------------------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text not null,
  full_name   text not null,
  role        public.user_role not null default 'user',
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
comment on table public.profiles is 'システム利用者（社員）プロフィール。auth.users と1対1。';

-- ---------------------------------------------------------------------------
-- sites: 拠点マスタ
-- ---------------------------------------------------------------------------
create table public.sites (
  id          uuid primary key default gen_random_uuid(),
  code        text not null unique,
  name        text not null,
  sort_order  integer not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
comment on table public.sites is '拠点マスタ（神戸・岡山赤磐・岡山早島）。全拠点はアプリ側の疑似フィルタで表現する。';

-- ---------------------------------------------------------------------------
-- sources: 応募媒体マスタ（将来追加可能な設計）
-- ---------------------------------------------------------------------------
create table public.sources (
  id          uuid primary key default gen_random_uuid(),
  code        text not null unique,
  name        text not null,
  is_active   boolean not null default true,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
comment on table public.sources is '応募媒体マスタ（リクルート・doda等）。新媒体は行追加のみで対応可能。';

-- ---------------------------------------------------------------------------
-- applicant_persons: 応募者マスタ（名寄せの単位。再応募も同一人物として管理）
-- ---------------------------------------------------------------------------
create table public.applicant_persons (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  name_kana   text,
  phone       text,
  email       text,
  birth_date  date,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
comment on table public.applicant_persons is '応募者マスタ。重複判定・再応募の名寄せ単位となる人物エンティティ。';

create index applicant_persons_email_idx on public.applicant_persons (lower(email)) where email is not null;
create index applicant_persons_phone_idx on public.applicant_persons (phone) where phone is not null;
create index applicant_persons_name_birth_idx on public.applicant_persons (name, birth_date) where birth_date is not null;
create index applicant_persons_name_phone_idx on public.applicant_persons (name, phone) where phone is not null;

-- ---------------------------------------------------------------------------
-- applications: 応募（1回の応募エントリ。応募履歴のトランザクション本体）
-- ---------------------------------------------------------------------------
create table public.applications (
  id                uuid primary key default gen_random_uuid(),
  applicant_id      uuid not null references public.applicant_persons (id) on delete cascade,
  site_id           uuid not null references public.sites (id),
  source_id         uuid not null references public.sources (id),
  desired_site_id   uuid references public.sites (id),
  desired_job_type  text,
  applied_date      date not null default current_date,
  status            public.application_status not null default 'applied',
  decline_reason    text,
  rejection_reason  text,
  offer_date        date,
  hire_date         date,
  assignee_id       uuid references public.profiles (id),
  memo              text,
  created_by        uuid references public.profiles (id),
  updated_by        uuid references public.profiles (id),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
comment on table public.applications is '応募エントリ。1人の応募者(applicant_persons)が複数件持つことができる（再応募対応）。';

create index applications_applicant_id_idx on public.applications (applicant_id);
create index applications_site_id_idx on public.applications (site_id);
create index applications_source_id_idx on public.applications (source_id);
create index applications_status_idx on public.applications (status);
create index applications_assignee_id_idx on public.applications (assignee_id);
create index applications_applied_date_idx on public.applications (applied_date);
create index applications_desired_site_id_idx on public.applications (desired_site_id);

-- ---------------------------------------------------------------------------
-- attachments: 履歴書・職務経歴書（Supabase Storage 上のファイルへの参照）
-- ---------------------------------------------------------------------------
create table public.attachments (
  id              uuid primary key default gen_random_uuid(),
  application_id  uuid not null references public.applications (id) on delete cascade,
  file_type       public.attachment_type not null,
  file_path       text not null,
  file_name       text not null,
  file_size       bigint,
  uploaded_by     uuid references public.profiles (id),
  created_at      timestamptz not null default now()
);
comment on table public.attachments is '応募者の添付ファイル（履歴書・職務経歴書）のメタデータ。実体は Supabase Storage。';

create index attachments_application_id_idx on public.attachments (application_id);

-- ---------------------------------------------------------------------------
-- interviews: 面接予定・実績
-- ---------------------------------------------------------------------------
create table public.interviews (
  id                uuid primary key default gen_random_uuid(),
  application_id    uuid not null references public.applications (id) on delete cascade,
  interview_type    public.interview_type not null,
  scheduled_at      timestamptz not null,
  duration_minutes  integer not null default 60,
  format            public.interview_format not null default 'onsite',
  location          text,
  status            public.interview_status not null default 'not_done',
  evaluation        smallint check (evaluation between 1 and 5),
  comment           text,
  created_by        uuid references public.profiles (id),
  updated_by        uuid references public.profiles (id),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
comment on table public.interviews is '面接予定・面接履歴。応募者ごとに複数登録可能。';

create index interviews_application_id_idx on public.interviews (application_id);
create index interviews_scheduled_at_idx on public.interviews (scheduled_at);
create index interviews_status_idx on public.interviews (status);

-- ---------------------------------------------------------------------------
-- interview_interviewers: 面接官（複数登録可能な中間テーブル）
-- ---------------------------------------------------------------------------
create table public.interview_interviewers (
  interview_id  uuid not null references public.interviews (id) on delete cascade,
  profile_id    uuid not null references public.profiles (id) on delete cascade,
  primary key (interview_id, profile_id)
);
comment on table public.interview_interviewers is '面接ごとの面接官（複数可）。';

create index interview_interviewers_profile_id_idx on public.interview_interviewers (profile_id);

-- ---------------------------------------------------------------------------
-- duplicate_candidates: 応募者重複候補
-- ---------------------------------------------------------------------------
create table public.duplicate_candidates (
  id                      uuid primary key default gen_random_uuid(),
  application_id          uuid not null references public.applications (id) on delete cascade,
  matched_applicant_id    uuid not null references public.applicant_persons (id) on delete cascade,
  matched_application_id  uuid references public.applications (id) on delete set null,
  match_reason            text not null,
  status                  public.duplicate_candidate_status not null default 'pending',
  created_at              timestamptz not null default now(),
  resolved_at             timestamptz,
  resolved_by             uuid references public.profiles (id)
);
comment on table public.duplicate_candidates is '登録時に検出された重複候補。ダッシュボードの重複候補件数にも利用。';

create index duplicate_candidates_application_id_idx on public.duplicate_candidates (application_id);
create index duplicate_candidates_status_idx on public.duplicate_candidates (status);

-- ---------------------------------------------------------------------------
-- audit_logs: 操作履歴（削除不可・追記専用）
-- ---------------------------------------------------------------------------
create table public.audit_logs (
  id            uuid primary key default gen_random_uuid(),
  actor_id      uuid references public.profiles (id),
  actor_name    text,
  action        text not null,
  target_table  text not null,
  target_id     uuid,
  target_label  text,
  field_name    text,
  old_value     text,
  new_value     text,
  created_at    timestamptz not null default now()
);
comment on table public.audit_logs is '操作履歴。追記専用（UPDATE/DELETE 権限は誰にも付与しない）。';

create index audit_logs_target_idx on public.audit_logs (target_table, target_id);
create index audit_logs_created_at_idx on public.audit_logs (created_at desc);

-- ---------------------------------------------------------------------------
-- csv_import_mappings: 媒体別 CSV 列マッピング設定
-- ---------------------------------------------------------------------------
create table public.csv_import_mappings (
  id               uuid primary key default gen_random_uuid(),
  source_id        uuid not null references public.sources (id) on delete cascade,
  field_key        text not null,
  csv_column_name  text not null,
  is_required      boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (source_id, field_key)
);
comment on table public.csv_import_mappings is '媒体(source)ごとの CSV 列 ⇔ システム項目 マッピング設定。新媒体追加時も行追加のみで対応可能。';

-- ---------------------------------------------------------------------------
-- csv_import_batches: CSV取込バッチ
-- ---------------------------------------------------------------------------
create table public.csv_import_batches (
  id              uuid primary key default gen_random_uuid(),
  source_id       uuid not null references public.sources (id),
  file_name       text not null,
  imported_by     uuid references public.profiles (id),
  status          public.import_batch_status not null default 'pending',
  total_rows      integer not null default 0,
  success_rows    integer not null default 0,
  duplicate_rows  integer not null default 0,
  error_rows      integer not null default 0,
  created_at      timestamptz not null default now(),
  completed_at    timestamptz
);
comment on table public.csv_import_batches is 'CSV取込の実行バッチ単位の記録。';

-- ---------------------------------------------------------------------------
-- csv_import_rows: CSV取込 行単位の結果ログ
-- ---------------------------------------------------------------------------
create table public.csv_import_rows (
  id              uuid primary key default gen_random_uuid(),
  batch_id        uuid not null references public.csv_import_batches (id) on delete cascade,
  row_number      integer not null,
  raw_data        jsonb not null,
  status          public.import_row_status not null,
  error_message   text,
  applicant_id    uuid references public.applicant_persons (id),
  application_id  uuid references public.applications (id),
  created_at      timestamptz not null default now()
);
comment on table public.csv_import_rows is 'CSV取込の行単位の処理結果（成功・重複・エラー）。';

create index csv_import_rows_batch_id_idx on public.csv_import_rows (batch_id);

-- ---------------------------------------------------------------------------
-- notifications: 通知（将来のメール/Teams通知連携のためのスタブ）
-- ---------------------------------------------------------------------------
create table public.notifications (
  id             uuid primary key default gen_random_uuid(),
  type           text not null,
  channel        public.notification_channel not null default 'email',
  recipient_id   uuid references public.profiles (id),
  subject        text,
  body           text,
  payload        jsonb,
  status         public.notification_status not null default 'pending',
  related_table  text,
  related_id     uuid,
  created_at     timestamptz not null default now(),
  sent_at        timestamptz
);
comment on table public.notifications is '通知キュー（将来のメール・Microsoft Teams通知連携用スタブ）。現時点では書き込みのみ行い送信処理は未実装。';

create index notifications_status_idx on public.notifications (status);
