-- ============================================================================
-- Migration 0005: Supabase Storage buckets & policies
--   resumes バケット: 履歴書・職務経歴書PDFを保存する非公開バケット
--   保存パス規約: applications/{application_id}/{file_type}/{uuid}-{filename}
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'resumes',
  'resumes',
  false,
  10485760, -- 10MB
  array['application/pdf']
)
on conflict (id) do nothing;

-- 参照: ログイン済みユーザーは全員閲覧可能（署名付きURL発行はサーバー側で実施）
create policy "resumes_select_authenticated"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'resumes');

-- アップロード: ログイン済みかつ有効な利用者
create policy "resumes_insert_authenticated"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'resumes'
    and public.is_active_user()
  );

-- 更新: アップロード者本人 or 管理者
create policy "resumes_update_owner_or_admin"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'resumes' and (owner = auth.uid() or public.is_admin()))
  with check (bucket_id = 'resumes' and (owner = auth.uid() or public.is_admin()));

-- 削除: アップロード者本人 or 管理者のみ（権限管理）
create policy "resumes_delete_owner_or_admin"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'resumes' and (owner = auth.uid() or public.is_admin()));
