"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth/current-user";
import { createSource } from "@/lib/services/masters";
import type { ActionResult } from "./auth";

/** 応募媒体マスタへの新規追加（将来、リクルート・doda以外の媒体が増えた場合に利用） */
export async function createSourceAction(name: string): Promise<ActionResult> {
  await requireAdmin();
  const supabase = await createClient();
  const code = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9ぁ-んァ-ヶ一-龠]/g, "_")
    .slice(0, 50);
  try {
    await createSource(supabase, name.trim(), code || crypto.randomUUID().slice(0, 8));
    revalidatePath("/settings");
    revalidatePath("/applicants/new");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "追加に失敗しました" };
  }
}
