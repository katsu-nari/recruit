-- ============================================================================
-- Migration 0008: 応募者重複チェックRPC
--   判定優先順位: 1.メール一致 2.電話番号一致 3.氏名+生年月日一致 4.氏名+電話番号一致
-- ============================================================================

create or replace function public.find_duplicate_applicants(
  p_name text,
  p_phone text default null,
  p_email text default null,
  p_birth_date date default null
)
returns table (
  applicant_id uuid,
  match_reason text,
  match_priority int
)
language sql
stable
security invoker
set search_path = public
as $$
  with candidates as (
    -- 1. メールアドレス一致（最優先）
    select id as applicant_id, 'email'::text as match_reason, 1 as match_priority
    from public.applicant_persons
    where p_email is not null and p_email <> '' and lower(email) = lower(p_email)

    union all

    -- 2. 電話番号一致
    select id, 'phone', 2
    from public.applicant_persons
    where p_phone is not null and p_phone <> '' and phone = p_phone

    union all

    -- 3. 氏名 + 生年月日一致
    select id, 'name_birth_date', 3
    from public.applicant_persons
    where p_birth_date is not null and name = p_name and birth_date = p_birth_date

    union all

    -- 4. 氏名 + 電話番号一致
    select id, 'name_phone', 4
    from public.applicant_persons
    where p_phone is not null and p_phone <> '' and name = p_name and phone = p_phone
  )
  select distinct on (applicant_id) applicant_id, match_reason, match_priority
  from candidates
  order by applicant_id, match_priority asc;
$$;

comment on function public.find_duplicate_applicants is '応募者登録時の重複候補検索。優先順位: メール > 電話番号 > 氏名+生年月日 > 氏名+電話番号。';
