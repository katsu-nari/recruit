import "server-only";

// Supabase Admin クライアント（service_role キー使用）
// ユーザー管理（作成・削除・パスワードリセット）など、Supabase Auth Admin API
// を利用する処理専用。RLS を全てバイパスするため、必ずサーバー専用コード
// （Server Action / Route Handler）からのみ呼び出し、クライアントに露出しないこと。
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY が設定されていません。ユーザー管理機能を利用するには環境変数を設定してください。"
    );
  }

  return createSupabaseClient<Database>(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
