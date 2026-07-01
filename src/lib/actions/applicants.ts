"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth/current-user";
import {
  createApplication,
  deleteApplication,
  findDuplicateApplicants,
  updateApplication,
  updateApplicationStatus,
  type CreateApplicationInput,
  type DuplicateCheckInput,
  type UpdateApplicationInput,
} from "@/lib/services/applicants";
import type { ApplicationStatus } from "@/types/database";
import type { ActionResult } from "./auth";

export async function checkDuplicatesAction(input: DuplicateCheckInput) {
  await requireUser();
  const supabase = await createClient();
  return findDuplicateApplicants(supabase, input);
}

export type CreateApplicantFormInput = Omit<CreateApplicationInput, "actorId">;

export async function createApplicantAction(
  input: CreateApplicantFormInput
): Promise<ActionResult & { applicationId?: string }> {
  const user = await requireUser();
  const supabase = await createClient();
  try {
    const { applicationId } = await createApplication(supabase, { ...input, actorId: user.id });
    revalidatePath("/applicants");
    revalidatePath("/kanban");
    revalidatePath("/dashboard");
    return { ok: true, applicationId };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "登録に失敗しました" };
  }
}

export async function updateApplicantAction(
  applicationId: string,
  applicantId: string,
  input: Omit<UpdateApplicationInput, "actorId">
): Promise<ActionResult> {
  const user = await requireUser();
  const supabase = await createClient();
  try {
    await updateApplication(supabase, applicationId, applicantId, { ...input, actorId: user.id });
    revalidatePath("/applicants");
    revalidatePath(`/applicants/${applicationId}`);
    revalidatePath("/kanban");
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "更新に失敗しました" };
  }
}

export async function updateApplicationStatusAction(
  applicationId: string,
  status: ApplicationStatus
): Promise<ActionResult> {
  const user = await requireUser();
  const supabase = await createClient();
  try {
    await updateApplicationStatus(supabase, applicationId, status, user.id);
    revalidatePath("/kanban");
    revalidatePath("/applicants");
    revalidatePath(`/applicants/${applicationId}`);
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "ステータス更新に失敗しました" };
  }
}

export async function deleteApplicantAction(applicationId: string): Promise<ActionResult> {
  const user = await requireUser();
  if (user.role !== "admin") {
    return { ok: false, error: "削除には管理者権限が必要です" };
  }
  const supabase = await createClient();
  try {
    await deleteApplication(supabase, applicationId);
    revalidatePath("/applicants");
    revalidatePath("/kanban");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "削除に失敗しました" };
  }
}
