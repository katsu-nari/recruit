-- ============================================================================
-- Migration 0004: Row Level Security
--   方針:
--   - 全テーブルで RLS を有効化
--   - 参照系: ログイン済みユーザー(authenticated)のみ許可
--   - 更新系: 業務テーブルは authenticated（社内利用者は全員操作可能な運用）
--   - マスタ/ユーザー管理系: 管理者(admin)のみ更新可能
--   - audit_logs: INSERT のみ許可（UPDATE/DELETE ポリシーは一切作成しない＝誰も削除・改変不可）
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.sites enable row level security;
alter table public.sources enable row level security;
alter table public.applicant_persons enable row level security;
alter table public.applications enable row level security;
alter table public.attachments enable row level security;
alter table public.interviews enable row level security;
alter table public.interview_interviewers enable row level security;
alter table public.duplicate_candidates enable row level security;
alter table public.audit_logs enable row level security;
alter table public.csv_import_mappings enable row level security;
alter table public.csv_import_batches enable row level security;
alter table public.csv_import_rows enable row level security;
alter table public.notifications enable row level security;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
create policy "profiles_select_authenticated"
  on public.profiles for select
  to authenticated
  using (true);

create policy "profiles_insert_admin"
  on public.profiles for insert
  to authenticated
  with check (public.is_admin());

create policy "profiles_update_admin_or_self"
  on public.profiles for update
  to authenticated
  using (public.is_admin() or id = auth.uid())
  with check (public.is_admin() or id = auth.uid());

create policy "profiles_delete_admin"
  on public.profiles for delete
  to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- sites / sources（マスタ）
-- ---------------------------------------------------------------------------
create policy "sites_select_authenticated" on public.sites for select to authenticated using (true);
create policy "sites_write_admin" on public.sites for insert to authenticated with check (public.is_admin());
create policy "sites_update_admin" on public.sites for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "sites_delete_admin" on public.sites for delete to authenticated using (public.is_admin());

create policy "sources_select_authenticated" on public.sources for select to authenticated using (true);
create policy "sources_write_admin" on public.sources for insert to authenticated with check (public.is_admin());
create policy "sources_update_admin" on public.sources for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "sources_delete_admin" on public.sources for delete to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------------
-- applicant_persons / applications
-- ---------------------------------------------------------------------------
create policy "applicant_persons_select" on public.applicant_persons for select to authenticated using (true);
create policy "applicant_persons_insert" on public.applicant_persons for insert to authenticated with check (public.is_active_user());
create policy "applicant_persons_update" on public.applicant_persons for update to authenticated using (public.is_active_user()) with check (public.is_active_user());
create policy "applicant_persons_delete" on public.applicant_persons for delete to authenticated using (public.is_admin());

create policy "applications_select" on public.applications for select to authenticated using (true);
create policy "applications_insert" on public.applications for insert to authenticated with check (public.is_active_user());
create policy "applications_update" on public.applications for update to authenticated using (public.is_active_user()) with check (public.is_active_user());
create policy "applications_delete" on public.applications for delete to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------------
-- attachments
-- ---------------------------------------------------------------------------
create policy "attachments_select" on public.attachments for select to authenticated using (true);
create policy "attachments_insert" on public.attachments for insert to authenticated with check (public.is_active_user());
create policy "attachments_delete" on public.attachments for delete to authenticated using (public.is_admin() or uploaded_by = auth.uid());

-- ---------------------------------------------------------------------------
-- interviews / interview_interviewers
-- ---------------------------------------------------------------------------
create policy "interviews_select" on public.interviews for select to authenticated using (true);
create policy "interviews_insert" on public.interviews for insert to authenticated with check (public.is_active_user());
create policy "interviews_update" on public.interviews for update to authenticated using (public.is_active_user()) with check (public.is_active_user());
create policy "interviews_delete" on public.interviews for delete to authenticated using (public.is_admin());

create policy "interview_interviewers_select" on public.interview_interviewers for select to authenticated using (true);
create policy "interview_interviewers_insert" on public.interview_interviewers for insert to authenticated with check (public.is_active_user());
create policy "interview_interviewers_delete" on public.interview_interviewers for delete to authenticated using (public.is_active_user());

-- ---------------------------------------------------------------------------
-- duplicate_candidates
-- ---------------------------------------------------------------------------
create policy "duplicate_candidates_select" on public.duplicate_candidates for select to authenticated using (true);
create policy "duplicate_candidates_insert" on public.duplicate_candidates for insert to authenticated with check (public.is_active_user());
create policy "duplicate_candidates_update" on public.duplicate_candidates for update to authenticated using (public.is_active_user()) with check (public.is_active_user());

-- ---------------------------------------------------------------------------
-- audit_logs（追記専用: UPDATE / DELETE ポリシーは意図的に作成しない）
-- ---------------------------------------------------------------------------
create policy "audit_logs_select" on public.audit_logs for select to authenticated using (true);
create policy "audit_logs_insert" on public.audit_logs for insert to authenticated with check (true);

-- ---------------------------------------------------------------------------
-- csv_import_mappings（マッピング設定は管理者のみ変更可）
-- ---------------------------------------------------------------------------
create policy "csv_import_mappings_select" on public.csv_import_mappings for select to authenticated using (true);
create policy "csv_import_mappings_insert" on public.csv_import_mappings for insert to authenticated with check (public.is_admin());
create policy "csv_import_mappings_update" on public.csv_import_mappings for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "csv_import_mappings_delete" on public.csv_import_mappings for delete to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------------
-- csv_import_batches / csv_import_rows
-- ---------------------------------------------------------------------------
create policy "csv_import_batches_select" on public.csv_import_batches for select to authenticated using (true);
create policy "csv_import_batches_insert" on public.csv_import_batches for insert to authenticated with check (public.is_active_user());
create policy "csv_import_batches_update" on public.csv_import_batches for update to authenticated using (public.is_active_user()) with check (public.is_active_user());

create policy "csv_import_rows_select" on public.csv_import_rows for select to authenticated using (true);
create policy "csv_import_rows_insert" on public.csv_import_rows for insert to authenticated with check (public.is_active_user());

-- ---------------------------------------------------------------------------
-- notifications（将来のメール/Teams通知用。現状はシステム内部でのみ書込み）
-- ---------------------------------------------------------------------------
create policy "notifications_select_own" on public.notifications for select to authenticated using (public.is_admin() or recipient_id = auth.uid());
create policy "notifications_insert" on public.notifications for insert to authenticated with check (public.is_active_user());
