import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

export interface CurrentUser {
  id: string;
  email: string;
  fullName: string;
  role: Database["public"]["Tables"]["profiles"]["Row"]["role"];
  isActive: boolean;
}

/** ログイン中ユーザーの profiles 情報を取得する。未ログインの場合は null。 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  if (!profile) return null;

  return {
    id: profile.id,
    email: profile.email,
    fullName: profile.full_name,
    role: profile.role,
    isActive: profile.is_active,
  };
}

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) throw new Error("認証が必要です");
  return user;
}

export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser();
  if (user.role !== "admin") throw new Error("この操作にはシステム管理者権限が必要です");
  return user;
}
