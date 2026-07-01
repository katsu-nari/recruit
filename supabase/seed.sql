-- ============================================================================
-- 開発・デモ用シードデータ
--   `supabase db reset` 実行時、migrations 適用後に自動実行される。
--   本番環境には投入しないこと（デモ用アカウント・ダミー個人情報を含む）。
-- ============================================================================

-- ---------------------------------------------------------------------------
-- デモ用ログインユーザー（auth.users に直接投入）
--   パスワードは全員 "Password123!"
--   public.profiles は on_auth_user_created トリガーにより自動作成される。
-- ---------------------------------------------------------------------------
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at, confirmation_token, recovery_token
) values
  (
    '00000000-0000-0000-0000-000000000000',
    '11111111-1111-1111-1111-111111111111',
    'authenticated', 'authenticated',
    'admin@superrex.example.com',
    crypt('Password123!', gen_salt('bf')),
    now(), '{"provider":"email","providers":["email"]}',
    '{"full_name":"採用 管理子","role":"admin"}',
    now(), now(), '', ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '22222222-2222-2222-2222-222222222222',
    'authenticated', 'authenticated',
    'yamada@superrex.example.com',
    crypt('Password123!', gen_salt('bf')),
    now(), '{"provider":"email","providers":["email"]}',
    '{"full_name":"山田 太郎","role":"user"}',
    now(), now(), '', ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '33333333-3333-3333-3333-333333333333',
    'authenticated', 'authenticated',
    'suzuki@superrex.example.com',
    crypt('Password123!', gen_salt('bf')),
    now(), '{"provider":"email","providers":["email"]}',
    '{"full_name":"鈴木 花子","role":"user"}',
    now(), now(), '', ''
  )
on conflict (id) do nothing;

insert into auth.identities (
  provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at, id
) values
  ('11111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111',
   '{"sub":"11111111-1111-1111-1111-111111111111","email":"admin@superrex.example.com"}', 'email', now(), now(), now(), gen_random_uuid()),
  ('22222222-2222-2222-2222-222222222222', '22222222-2222-2222-2222-222222222222',
   '{"sub":"22222222-2222-2222-2222-222222222222","email":"yamada@superrex.example.com"}', 'email', now(), now(), now(), gen_random_uuid()),
  ('33333333-3333-3333-3333-333333333333', '33333333-3333-3333-3333-333333333333',
   '{"sub":"33333333-3333-3333-3333-333333333333","email":"suzuki@superrex.example.com"}', 'email', now(), now(), now(), gen_random_uuid())
on conflict (provider, provider_id) do nothing;

-- ---------------------------------------------------------------------------
-- 応募者 & 応募データ
-- ---------------------------------------------------------------------------
do $$
declare
  v_kobe uuid; v_akaiwa uuid; v_hayashima uuid;
  v_recruit uuid; v_doda uuid;
  v_admin uuid := '11111111-1111-1111-1111-111111111111';
  v_yamada uuid := '22222222-2222-2222-2222-222222222222';
  v_suzuki uuid := '33333333-3333-3333-3333-333333333333';

  v_person1 uuid; v_person2 uuid; v_person3 uuid; v_person4 uuid; v_person5 uuid; v_person6 uuid; v_person7 uuid;
  v_app1 uuid; v_app2 uuid; v_app3 uuid; v_app4 uuid; v_app5 uuid; v_app6 uuid; v_app7 uuid; v_app8 uuid;
begin
  select id into v_kobe from public.sites where code = 'kobe';
  select id into v_akaiwa from public.sites where code = 'okayama_akaiwa';
  select id into v_hayashima from public.sites where code = 'okayama_hayashima';
  select id into v_recruit from public.sources where code = 'recruit';
  select id into v_doda from public.sources where code = 'doda';

  -- 応募者1: 選考中（一次面接）
  insert into public.applicant_persons (id, name, name_kana, phone, email, birth_date)
  values (gen_random_uuid(), '田中 一郎', 'タナカ イチロウ', '090-1111-2222', 'tanaka.ichiro@example.com', '1995-04-12')
  returning id into v_person1;

  insert into public.applications (id, applicant_id, site_id, source_id, desired_site_id, desired_job_type, applied_date, status, assignee_id, memo, created_by, updated_by)
  values (gen_random_uuid(), v_person1, v_kobe, v_recruit, v_kobe, '営業職', current_date - 20, 'interview_1', v_yamada, '初回連絡済み。', v_admin, v_yamada)
  returning id into v_app1;

  insert into public.interviews (application_id, interview_type, scheduled_at, duration_minutes, format, location, status, created_by, updated_by)
  values (v_app1, 'first', (current_date + 1)::timestamp + time '10:00', 60, 'onsite', '神戸オフィス 会議室A', 'not_done', v_yamada, v_yamada);

  -- 応募者2: 内定
  insert into public.applicant_persons (id, name, name_kana, phone, email, birth_date)
  values (gen_random_uuid(), '佐藤 花子', 'サトウ ハナコ', '090-2222-3333', 'sato.hanako@example.com', '1998-08-01')
  returning id into v_person2;

  insert into public.applications (id, applicant_id, site_id, source_id, desired_site_id, desired_job_type, applied_date, status, offer_date, assignee_id, created_by, updated_by)
  values (gen_random_uuid(), v_person2, v_akaiwa, v_doda, v_akaiwa, '事務職', current_date - 35, 'offer', current_date - 3, v_suzuki, v_admin, v_suzuki)
  returning id into v_app2;

  insert into public.interviews (application_id, interview_type, scheduled_at, duration_minutes, format, location, status, evaluation, comment, created_by, updated_by)
  values
    (v_app2, 'first', current_date - 28 + time '13:00', 45, 'onsite', '岡山赤磐オフィス', 'done', 4, '受け答えが良い。', v_suzuki, v_suzuki),
    (v_app2, 'final', current_date - 10 + time '15:00', 60, 'onsite', '岡山赤磐オフィス', 'done', 5, '即戦力として期待。', v_suzuki, v_suzuki);

  -- 応募者3: 入社済み
  insert into public.applicant_persons (id, name, name_kana, phone, email, birth_date)
  values (gen_random_uuid(), '高橋 健太', 'タカハシ ケンタ', '090-3333-4444', 'takahashi.kenta@example.com', '1992-01-20')
  returning id into v_person3;

  insert into public.applications (id, applicant_id, site_id, source_id, desired_site_id, desired_job_type, applied_date, status, offer_date, hire_date, assignee_id, created_by, updated_by)
  values (gen_random_uuid(), v_person3, v_hayashima, v_recruit, v_hayashima, '製造スタッフ', current_date - 60, 'hired', current_date - 30, current_date - 5, v_yamada, v_admin, v_yamada)
  returning id into v_app3;

  -- 応募者4: 書類選考中
  insert into public.applicant_persons (id, name, name_kana, phone, email, birth_date)
  values (gen_random_uuid(), '伊藤 美咲', 'イトウ ミサキ', '090-4444-5555', 'ito.misaki@example.com', '2000-11-05')
  returning id into v_person4;

  insert into public.applications (id, applicant_id, site_id, source_id, desired_site_id, desired_job_type, applied_date, status, assignee_id, created_by, updated_by)
  values (gen_random_uuid(), v_person4, v_kobe, v_doda, v_kobe, '営業職', current_date - 5, 'screening', v_yamada, v_admin, v_yamada)
  returning id into v_app4;

  -- 応募者5: 辞退（過去）→ 再応募で新規（応募履歴の名寄せデモ）
  insert into public.applicant_persons (id, name, name_kana, phone, email, birth_date)
  values (gen_random_uuid(), '渡辺 直樹', 'ワタナベ ナオキ', '090-5555-6666', 'watanabe.naoki@example.com', '1996-06-15')
  returning id into v_person5;

  insert into public.applications (id, applicant_id, site_id, source_id, desired_site_id, desired_job_type, applied_date, status, decline_reason, created_by, updated_by)
  values (gen_random_uuid(), v_person5, v_kobe, v_recruit, v_kobe, '営業職', current_date - 200, 'declined', '他社内定のため辞退', v_admin, v_admin)
  returning id into v_app5;

  insert into public.applications (id, applicant_id, site_id, source_id, desired_site_id, desired_job_type, applied_date, status, assignee_id, memo, created_by, updated_by)
  values (gen_random_uuid(), v_person5, v_kobe, v_doda, v_kobe, '営業職', current_date - 2, 'applied', v_suzuki, '再応募。以前は他社内定のため辞退。', v_admin, v_suzuki)
  returning id into v_app6;

  -- 応募者6: 不採用
  insert into public.applicant_persons (id, name, name_kana, phone, email, birth_date)
  values (gen_random_uuid(), '中村 陽子', 'ナカムラ ヨウコ', '090-6666-7777', 'nakamura.yoko@example.com', '1999-03-22')
  returning id into v_person6;

  insert into public.applications (id, applicant_id, site_id, source_id, desired_site_id, desired_job_type, applied_date, status, rejection_reason, created_by, updated_by)
  values (gen_random_uuid(), v_person6, v_akaiwa, v_recruit, v_akaiwa, '事務職', current_date - 15, 'rejected', '経験要件を満たさないため', v_admin, v_admin)
  returning id into v_app7;

  -- 応募者7: 二次面接（今週の面接デモ用）
  insert into public.applicant_persons (id, name, name_kana, phone, email, birth_date)
  values (gen_random_uuid(), '小林 大輔', 'コバヤシ ダイスケ', '090-7777-8888', 'kobayashi.daisuke@example.com', '1994-09-09')
  returning id into v_person7;

  insert into public.applications (id, applicant_id, site_id, source_id, desired_site_id, desired_job_type, applied_date, status, assignee_id, created_by, updated_by)
  values (gen_random_uuid(), v_person7, v_hayashima, v_doda, v_hayashima, '製造スタッフ', current_date - 12, 'interview_2', v_suzuki, v_admin, v_suzuki)
  returning id into v_app8;

  insert into public.interviews (application_id, interview_type, scheduled_at, duration_minutes, format, location, status, created_by, updated_by)
  values
    (v_app8, 'first', current_date - 4 + time '11:00', 45, 'online', 'Google Meet', 'done', v_suzuki, v_suzuki),
    (v_app8, 'second', current_date::timestamp + time '16:00', 60, 'onsite', '岡山早島オフィス', 'not_done', v_suzuki, v_suzuki);

  insert into public.interview_interviewers (interview_id, profile_id)
  select id, v_yamada from public.interviews where application_id = v_app1
  union all
  select id, v_suzuki from public.interviews where application_id = v_app8;

  -- 重複候補デモ: 電話番号一致
  insert into public.applicant_persons (id, name, name_kana, phone, email, birth_date)
  values (gen_random_uuid(), '田中 一郎', 'タナカ イチロウ', '090-1111-2222', 'tanaka.i.2@example.com', '1995-04-12')
  returning id into v_person1;

  insert into public.applications (id, applicant_id, site_id, source_id, applied_date, status, created_by, updated_by)
  values (gen_random_uuid(), v_person1, v_kobe, v_doda, current_date - 1, 'applied', v_admin, v_admin)
  returning id into v_app1;

  insert into public.duplicate_candidates (application_id, matched_applicant_id, match_reason, status)
  select v_app1, ap.id, 'phone', 'pending'
  from public.applicant_persons ap
  where ap.phone = '090-1111-2222' and ap.id <> v_person1
  limit 1;
end $$;
