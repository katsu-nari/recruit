"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth/current-user";
import {
  createUserAccount,
  deleteUserAccount,
  resetUserPassword,
  updateUserProfile,
  type CreateUserInput,
  type UpdateUserProfileInput,
} from "@/lib/services/users";
import type { ActionResult } from "./auth";

export async function createUserAction(input: CreateUserInput): Promise<ActionResult> {
  await requireAdmin();
  try {
    await createUserAccount(input);
    revalidatePath("/users");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "ユーザー作成に失敗しました" };
  }
}

export async function deleteUserAction(userId: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (admin.id === userId) {
    return { ok: false, error: "自分自身は削除できません" };
  }
  try {
    await deleteUserAccount(userId);
    revalidatePath("/users");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "削除に失敗しました" };
  }
}

export async function resetUserPasswordAction(userId: string, newPassword: string): Promise<ActionResult> {
  await requireAdmin();
  try {
    await resetUserPassword(userId, newPassword);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "パスワードリセットに失敗しました" };
  }
}

export async function updateUserAction(
  userId: string,
  input: UpdateUserProfileInput
): Promise<ActionResult> {
  await requireAdmin();
  const supabase = await createClient();
  try {
    await updateUserProfile(supabase, userId, input);
    revalidatePath("/users");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "更新に失敗しました" };
  }
}
