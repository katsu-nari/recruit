-- ============================================================================
-- Migration 0006: マスタデータ投入（拠点・応募媒体・CSV初期マッピング）
--   本番運用に必須のマスタデータのため、seed.sql ではなく migration として投入する。
-- ============================================================================

insert into public.sites (code, name, sort_order) values
  ('kobe', '神戸', 1),
  ('okayama_akaiwa', '岡山赤磐', 2),
  ('okayama_hayashima', '岡山早島', 3)
on conflict (code) do nothing;

insert into public.sources (code, name, sort_order) values
  ('recruit', 'リクルート', 1),
  ('doda', 'doda', 2)
on conflict (code) do nothing;

-- CSV取込 初期マッピング（リクルート・doda 共通のシステム項目名を初期値として設定）
-- 実際の列名は「設定」画面から媒体ごとに変更可能。
insert into public.csv_import_mappings (source_id, field_key, csv_column_name, is_required)
select s.id, m.field_key, m.csv_column_name, m.is_required
from public.sources s
cross join (values
  ('name',             '氏名',       true),
  ('name_kana',        'フリガナ',    false),
  ('phone',            '電話番号',    false),
  ('email',            'メールアドレス', false),
  ('birth_date',       '生年月日',    false),
  ('applied_date',     '応募日',     true),
  ('desired_job_type', '希望職種',    false),
  ('desired_site',     '希望勤務地',  false),
  ('memo',             '備考',       false)
) as m(field_key, csv_column_name, is_required)
where s.code in ('recruit', 'doda')
on conflict (source_id, field_key) do nothing;
