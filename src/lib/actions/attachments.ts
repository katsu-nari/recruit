"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth/current-user";
import {
  RESUME_BUCKET,
  buildStoragePath,
  createAttachmentRecord,
  deleteAttachment,
  getSignedDownloadUrl,
  validateResumeFile,
} from "@/lib/services/attachments";
import type { AttachmentType } from "@/types/database";
import type { ActionResult } from "./auth";

export async function uploadAttachmentAction(formData: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const supabase = await createClient();

  const applicationId = String(formData.get("applicationId") ?? "");
  const fileType = String(formData.get("fileType") ?? "") as AttachmentType;
  const file = formData.get("file") as File | null;

  if (!applicationId || !fileType || !file) {
    return { ok: false, error: "必要な情報が不足しています" };
  }

  const validationError = validateResumeFile(file);
  if (validationError) {
    return { ok: false, error: validationError };
  }

  const filePath = buildStoragePath(applicationId, fileType, file.name);

  try {
    const { error: uploadError } = await supabase.storage.from(RESUME_BUCKET).upload(filePath, file, {
      contentType: file.type,
      upsert: false,
    });
    if (uploadError) throw uploadError;

    await createAttachmentRecord(supabase, {
      applicationId,
      fileType,
      filePath,
      fileName: file.name,
      fileSize: file.size,
      uploadedBy: user.id,
    });

    revalidatePath(`/applicants/${applicationId}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "アップロードに失敗しました" };
  }
}

export async function deleteAttachmentAction(
  attachmentId: string,
  filePath: string,
  applicationId: string
): Promise<ActionResult> {
  await requireUser();
  const supabase = await createClient();
  try {
    await deleteAttachment(supabase, attachmentId, filePath);
    revalidatePath(`/applicants/${applicationId}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "削除に失敗しました" };
  }
}

export async function getAttachmentDownloadUrlAction(
  filePath: string
): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  await requireUser();
  const supabase = await createClient();
  try {
    const url = await getSignedDownloadUrl(supabase, filePath);
    return { ok: true, url };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "URLの発行に失敗しました" };
  }
}
