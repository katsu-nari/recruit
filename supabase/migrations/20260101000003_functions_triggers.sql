-- ============================================================================
-- Migration 0003: Functions & Triggers
--   - updated_at 自動更新
--   - auth.users -> profiles 自動作成
--   - 操作履歴(audit_logs)自動記録（追記専用）
--   - 権限判定ヘルパー関数（RLSから利用）
-- ============================================================================

-- ---------------------------------------------------------------------------
-- updated_at 自動更新
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.sites
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.sources
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.applicant_persons
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.applications
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.interviews
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.csv_import_mappings
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 権限判定ヘルパー（RLSポリシーから参照。SECURITY DEFINER で再帰RLSを回避）
-- ---------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and is_active = true
  );
$$;

create or replace function public.is_active_user()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and is_active = true
  );
$$;

-- ---------------------------------------------------------------------------
-- auth.users 作成時に profiles を自動作成
--   Supabase Admin API 経由でユーザー作成する際、raw_user_meta_data に
--   full_name / role を積んでおくと、そのままprofilesへ反映される。
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    coalesce((new.raw_user_meta_data ->> 'role')::public.user_role, 'user')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- ---------------------------------------------------------------------------
-- 操作履歴の記録用共通関数
-- ---------------------------------------------------------------------------
create or replace function public.write_audit_log(
  p_action text,
  p_target_table text,
  p_target_id uuid,
  p_target_label text,
  p_field_name text,
  p_old_value text,
  p_new_value text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor_name text;
begin
  select full_name into v_actor_name from public.profiles where id = auth.uid();

  insert into public.audit_logs (
    actor_id, actor_name, action, target_table, target_id, target_label,
    field_name, old_value, new_value
  ) values (
    auth.uid(), coalesce(v_actor_name, 'system'), p_action, p_target_table, p_target_id, p_target_label,
    p_field_name, p_old_value, p_new_value
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- applications テーブルの操作履歴トリガー
-- ---------------------------------------------------------------------------
create or replace function public.audit_applications()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_label text;
begin
  if tg_op = 'INSERT' then
    select name into v_label from public.applicant_persons where id = new.applicant_id;
    perform public.write_audit_log('create', 'applications', new.id, v_label, null, null, null);
    return new;
  end if;

  if tg_op = 'UPDATE' then
    select name into v_label from public.applicant_persons where id = new.applicant_id;

    if new.status is distinct from old.status then
      perform public.write_audit_log('status_change', 'applications', new.id, v_label, 'status', old.status::text, new.status::text);
    end if;
    if new.assignee_id is distinct from old.assignee_id then
      perform public.write_audit_log('update', 'applications', new.id, v_label, 'assignee_id', old.assignee_id::text, new.assignee_id::text);
    end if;
    if new.memo is distinct from old.memo then
      perform public.write_audit_log('update', 'applications', new.id, v_label, 'memo', old.memo, new.memo);
    end if;
    if new.desired_job_type is distinct from old.desired_job_type then
      perform public.write_audit_log('update', 'applications', new.id, v_label, 'desired_job_type', old.desired_job_type, new.desired_job_type);
    end if;
    if new.desired_site_id is distinct from old.desired_site_id then
      perform public.write_audit_log('update', 'applications', new.id, v_label, 'desired_site_id', old.desired_site_id::text, new.desired_site_id::text);
    end if;
    if new.decline_reason is distinct from old.decline_reason then
      perform public.write_audit_log('update', 'applications', new.id, v_label, 'decline_reason', old.decline_reason, new.decline_reason);
    end if;
    if new.rejection_reason is distinct from old.rejection_reason then
      perform public.write_audit_log('update', 'applications', new.id, v_label, 'rejection_reason', old.rejection_reason, new.rejection_reason);
    end if;
    if new.offer_date is distinct from old.offer_date then
      perform public.write_audit_log('update', 'applications', new.id, v_label, 'offer_date', old.offer_date::text, new.offer_date::text);
    end if;
    if new.hire_date is distinct from old.hire_date then
      perform public.write_audit_log('update', 'applications', new.id, v_label, 'hire_date', old.hire_date::text, new.hire_date::text);
    end if;
    return new;
  end if;

  return new;
end;
$$;

create trigger audit_applications_trigger
  after insert or update on public.applications
  for each row execute function public.audit_applications();

-- ---------------------------------------------------------------------------
-- interviews テーブルの操作履歴トリガー
-- ---------------------------------------------------------------------------
create or replace function public.audit_interviews()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_label text;
begin
  if tg_op = 'INSERT' then
    select ap.name into v_label
      from public.applications a join public.applicant_persons ap on ap.id = a.applicant_id
      where a.id = new.application_id;
    perform public.write_audit_log('create', 'interviews', new.id, v_label, 'scheduled_at', null, new.scheduled_at::text);
    return new;
  end if;

  if tg_op = 'UPDATE' then
    select ap.name into v_label
      from public.applications a join public.applicant_persons ap on ap.id = a.applicant_id
      where a.id = new.application_id;

    if new.scheduled_at is distinct from old.scheduled_at then
      perform public.write_audit_log('reschedule', 'interviews', new.id, v_label, 'scheduled_at', old.scheduled_at::text, new.scheduled_at::text);
    end if;
    if new.status is distinct from old.status then
      perform public.write_audit_log('status_change', 'interviews', new.id, v_label, 'status', old.status::text, new.status::text);
    end if;
    if new.evaluation is distinct from old.evaluation then
      perform public.write_audit_log('update', 'interviews', new.id, v_label, 'evaluation', old.evaluation::text, new.evaluation::text);
    end if;
    return new;
  end if;

  return new;
end;
$$;

create trigger audit_interviews_trigger
  after insert or update on public.interviews
  for each row execute function public.audit_interviews();

-- ---------------------------------------------------------------------------
-- applicant_persons（連絡先変更）の操作履歴トリガー
-- ---------------------------------------------------------------------------
create or replace function public.audit_applicant_persons()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'UPDATE' then
    if new.phone is distinct from old.phone then
      perform public.write_audit_log('update', 'applicant_persons', new.id, new.name, 'phone', old.phone, new.phone);
    end if;
    if new.email is distinct from old.email then
      perform public.write_audit_log('update', 'applicant_persons', new.id, new.name, 'email', old.email, new.email);
    end if;
    if new.name is distinct from old.name then
      perform public.write_audit_log('update', 'applicant_persons', new.id, new.name, 'name', old.name, new.name);
    end if;
  end if;
  return new;
end;
$$;

create trigger audit_applicant_persons_trigger
  after update on public.applicant_persons
  for each row execute function public.audit_applicant_persons();

-- ---------------------------------------------------------------------------
-- profiles（権限変更）の操作履歴トリガー
-- ---------------------------------------------------------------------------
create or replace function public.audit_profiles()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'UPDATE' then
    if new.role is distinct from old.role then
      perform public.write_audit_log('role_change', 'profiles', new.id, new.full_name, 'role', old.role::text, new.role::text);
    end if;
    if new.is_active is distinct from old.is_active then
      perform public.write_audit_log('update', 'profiles', new.id, new.full_name, 'is_active', old.is_active::text, new.is_active::text);
    end if;
  end if;
  return new;
end;
$$;

create trigger audit_profiles_trigger
  after update on public.profiles
  for each row execute function public.audit_profiles();
