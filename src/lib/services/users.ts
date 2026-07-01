import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Database, UserRole } from "@/types/database";

type TypedClient = SupabaseClient<Database>;

export async function listUsers(supabase: TypedClient) {
  const { data, error } = await supabase.from("profiles").select("*").order("created_at", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export interface CreateUserInput {
  email: string;
  fullName: string;
  role: UserRole;
  password: string;
}

/** Supabase Auth Admin API でユーザーを作成する（管理者専用・サーバー側のみ） */
export async function createUserAccount(input: CreateUserInput) {
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({
    email: input.email,
    password: input.password,
    email_confirm: true,
    user_metadata: { full_name: input.fullName, role: input.role },
  });
  if (error) throw error;
  return data.user;
}

export async function deleteUserAccount(userId: string) {
  const admin = createAdminClient();
  const { error } = await admin.auth.admin.deleteUser(userId);
  if (error) throw error;
}

export async function resetUserPassword(userId: string, newPassword: string) {
  const admin = createAdminClient();
  const { error } = await admin.auth.admin.updateUserById(userId, { password: newPassword });
  if (error) throw error;
}

export async function sendPasswordResetEmail(email: string, redirectTo: string) {
  const admin = createAdminClient();
  const { error } = await admin.auth.resetPasswordForEmail(email, { redirectTo });
  if (error) throw error;
}

export interface UpdateUserProfileInput {
  fullName: string;
  role: UserRole;
  isActive: boolean;
}

export async function updateUserProfile(supabase: TypedClient, userId: string, input: UpdateUserProfileInput) {
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: input.fullName, role: input.role, is_active: input.isActive })
    .eq("id", userId);
  if (error) throw error;
}
