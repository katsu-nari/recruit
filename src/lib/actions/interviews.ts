"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth/current-user";
import {
  createInterview,
  deleteInterview,
  rescheduleInterview,
  updateInterview,
  type UpsertInterviewInput,
} from "@/lib/services/interviews";
import type { ActionResult } from "./auth";

export async function createInterviewAction(
  input: Omit<UpsertInterviewInput, "actorId">
): Promise<ActionResult> {
  const user = await requireUser();
  const supabase = await createClient();
  try {
    await createInterview(supabase, { ...input, actorId: user.id });
    revalidatePath(`/applicants/${input.applicationId}`);
    revalidatePath("/interviews");
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "面接の登録に失敗しました" };
  }
}

export async function updateInterviewAction(
  interviewId: string,
  applicationId: string,
  input: Omit<UpsertInterviewInput, "applicationId" | "actorId">
): Promise<ActionResult> {
  const user = await requireUser();
  const supabase = await createClient();
  try {
    await updateInterview(supabase, interviewId, { ...input, actorId: user.id });
    revalidatePath(`/applicants/${applicationId}`);
    revalidatePath("/interviews");
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "面接の更新に失敗しました" };
  }
}

export async function rescheduleInterviewAction(
  interviewId: string,
  applicationId: string,
  scheduledAt: string
): Promise<ActionResult> {
  const user = await requireUser();
  const supabase = await createClient();
  try {
    await rescheduleInterview(supabase, interviewId, scheduledAt, user.id);
    revalidatePath(`/applicants/${applicationId}`);
    revalidatePath("/interviews");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "日程変更に失敗しました" };
  }
}

export async function deleteInterviewAction(
  interviewId: string,
  applicationId: string
): Promise<ActionResult> {
  await requireUser();
  const supabase = await createClient();
  try {
    await deleteInterview(supabase, interviewId);
    revalidatePath(`/applicants/${applicationId}`);
    revalidatePath("/interviews");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "削除に失敗しました" };
  }
}
