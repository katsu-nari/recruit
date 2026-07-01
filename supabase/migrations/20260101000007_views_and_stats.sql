-- ============================================================================
-- Migration 0007: 一覧・ダッシュボード用のビュー & 集計RPC関数
-- ============================================================================

-- ---------------------------------------------------------------------------
-- v_application_list: 応募者一覧・カンバン・検索で使う非正規化ビュー
-- ---------------------------------------------------------------------------
create or replace view public.v_application_list
with (security_invoker = true) as
select
  a.id,
  a.applicant_id,
  ap.name,
  ap.name_kana,
  ap.phone,
  ap.email,
  ap.birth_date,
  a.site_id,
  s.name as site_name,
  a.source_id,
  src.name as source_name,
  a.desired_site_id,
  ds.name as desired_site_name,
  a.desired_job_type,
  a.applied_date,
  a.status,
  a.decline_reason,
  a.rejection_reason,
  a.offer_date,
  a.hire_date,
  a.assignee_id,
  pr.full_name as assignee_name,
  a.memo,
  a.created_at,
  a.updated_at,
  a.created_by,
  a.updated_by
from public.applications a
join public.applicant_persons ap on ap.id = a.applicant_id
join public.sites s on s.id = a.site_id
join public.sources src on src.id = a.source_id
left join public.sites ds on ds.id = a.desired_site_id
left join public.profiles pr on pr.id = a.assignee_id;

comment on view public.v_application_list is '応募者一覧・カンバン・検索用の非正規化ビュー（RLSは呼び出し元権限で評価: security_invoker）。';

-- ---------------------------------------------------------------------------
-- v_interview_schedule: カレンダー・面接一覧用ビュー（面接官名を集約）
-- ---------------------------------------------------------------------------
create or replace view public.v_interview_schedule
with (security_invoker = true) as
select
  i.id,
  i.application_id,
  ap.name as applicant_name,
  a.site_id,
  s.name as site_name,
  a.status as application_status,
  i.interview_type,
  i.scheduled_at,
  i.duration_minutes,
  i.format,
  i.location,
  i.status,
  i.evaluation,
  i.comment,
  coalesce(
    (select array_agg(pr.full_name order by pr.full_name)
       from public.interview_interviewers ii
       join public.profiles pr on pr.id = ii.profile_id
      where ii.interview_id = i.id),
    array[]::text[]
  ) as interviewer_names,
  coalesce(
    (select array_agg(ii.profile_id)
       from public.interview_interviewers ii
      where ii.interview_id = i.id),
    array[]::uuid[]
  ) as interviewer_ids,
  i.created_at,
  i.updated_at
from public.interviews i
join public.applications a on a.id = i.application_id
join public.applicant_persons ap on ap.id = a.applicant_id
join public.sites s on s.id = a.site_id;

comment on view public.v_interview_schedule is 'カレンダー・面接一覧・本日/今週の面接表示用ビュー。';

-- ---------------------------------------------------------------------------
-- get_dashboard_stats: ダッシュボードKPIを1回のRPCで取得
-- ---------------------------------------------------------------------------
create or replace function public.get_dashboard_stats(p_site_id uuid default null)
returns jsonb
language plpgsql
stable
security invoker
set search_path = public
as $$
declare
  result jsonb;
begin
  select jsonb_build_object(
    'status_counts', (
      select jsonb_object_agg(status, cnt) from (
        select status::text as status, count(*) as cnt
        from public.applications
        where p_site_id is null or site_id = p_site_id
        group by status
      ) t
    ),
    'source_breakdown', (
      select coalesce(jsonb_agg(jsonb_build_object('name', src.name, 'count', t.cnt) order by t.cnt desc), '[]'::jsonb)
      from (
        select source_id, count(*) as cnt
        from public.applications
        where p_site_id is null or site_id = p_site_id
        group by source_id
      ) t
      join public.sources src on src.id = t.source_id
    ),
    'site_breakdown', (
      select coalesce(jsonb_agg(jsonb_build_object('name', s.name, 'count', t.cnt) order by s.sort_order), '[]'::jsonb)
      from (
        select site_id, count(*) as cnt
        from public.applications
        where p_site_id is null or site_id = p_site_id
        group by site_id
      ) t
      join public.sites s on s.id = t.site_id
    ),
    'monthly_breakdown', (
      select coalesce(jsonb_agg(jsonb_build_object('month', to_char(month, 'YYYY-MM'), 'count', cnt) order by month), '[]'::jsonb)
      from (
        select date_trunc('month', applied_date) as month, count(*) as cnt
        from public.applications
        where applied_date >= (current_date - interval '11 months')
          and (p_site_id is null or site_id = p_site_id)
        group by 1
      ) t
    ),
    'interviews_today', (
      select count(*) from public.interviews i
      join public.applications a on a.id = i.application_id
      where i.scheduled_at::date = current_date
        and i.status <> 'cancelled'
        and (p_site_id is null or a.site_id = p_site_id)
    ),
    'interviews_this_week', (
      select count(*) from public.interviews i
      join public.applications a on a.id = i.application_id
      where date_trunc('week', i.scheduled_at::date) = date_trunc('week', current_date)
        and i.status <> 'cancelled'
        and (p_site_id is null or a.site_id = p_site_id)
    ),
    'interviews_tomorrow', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', v.id, 'applicant_name', v.applicant_name, 'scheduled_at', v.scheduled_at,
        'interview_type', v.interview_type, 'application_id', v.application_id
      ) order by v.scheduled_at), '[]'::jsonb)
      from public.v_interview_schedule v
      where v.scheduled_at::date = current_date + 1
        and v.status <> 'cancelled'
        and (p_site_id is null or v.site_id = p_site_id)
    ),
    'duplicate_candidates_count', (
      select count(*) from public.duplicate_candidates dc
      join public.applications a on a.id = dc.application_id
      where dc.status = 'pending'
        and (p_site_id is null or a.site_id = p_site_id)
    ),
    'unevaluated_interviews_count', (
      select count(*) from public.interviews i
      join public.applications a on a.id = i.application_id
      where i.status = 'done' and i.evaluation is null
        and (p_site_id is null or a.site_id = p_site_id)
    ),
    'offer_pending_count', (
      select count(*) from public.applications
      where status = 'offer'
        and (p_site_id is null or site_id = p_site_id)
    ),
    'source_hire_rate', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'name', src.name,
        'total', t.total,
        'hired', t.hired,
        'rate', case when t.total > 0 then round((t.hired::numeric / t.total) * 100, 1) else 0 end
      )), '[]'::jsonb)
      from (
        select source_id, count(*) as total, count(*) filter (where status = 'hired') as hired
        from public.applications
        where p_site_id is null or site_id = p_site_id
        group by source_id
      ) t
      join public.sources src on src.id = t.source_id
    ),
    'site_hire_rate', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'name', s.name,
        'total', t.total,
        'hired', t.hired,
        'rate', case when t.total > 0 then round((t.hired::numeric / t.total) * 100, 1) else 0 end
      ) order by s.sort_order), '[]'::jsonb)
      from (
        select site_id, count(*) as total, count(*) filter (where status = 'hired') as hired
        from public.applications
        where p_site_id is null or site_id = p_site_id
        group by site_id
      ) t
      join public.sites s on s.id = t.site_id
    ),
    'assignee_hired_counts', (
      select coalesce(jsonb_agg(jsonb_build_object('name', pr.full_name, 'count', t.cnt) order by t.cnt desc), '[]'::jsonb)
      from (
        select assignee_id, count(*) as cnt
        from public.applications
        where status = 'hired' and assignee_id is not null
          and (p_site_id is null or site_id = p_site_id)
        group by assignee_id
      ) t
      join public.profiles pr on pr.id = t.assignee_id
    ),
    'avg_days_to_offer', (
      select round(avg(offer_date - applied_date), 1)
      from public.applications
      where offer_date is not null
        and (p_site_id is null or site_id = p_site_id)
    ),
    'avg_days_to_hire', (
      select round(avg(hire_date - applied_date), 1)
      from public.applications
      where hire_date is not null
        and (p_site_id is null or site_id = p_site_id)
    )
  ) into result;

  return result;
end;
$$;

comment on function public.get_dashboard_stats is 'ダッシュボード表示用KPIをまとめて返すRPC。p_site_id指定で拠点絞込（null=全拠点）。security invoker のため呼び出しユーザーのRLSが適用される。';
