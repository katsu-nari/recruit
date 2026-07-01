// サーバーコンポーネント / Server Action / Route Handler 用 Supabase クライアント
// Cookie を介してログインセッションを引き継ぐ（RLS はこのセッションのユーザーで評価される）
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "@/types/database";

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Server Component から呼び出された場合は Cookie を書き込めない。
            // proxy.ts でセッションのリフレッシュを行っているため無視して問題ない。
          }
        },
      },
    }
  );
}
