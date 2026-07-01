import type { SupabaseClient } from "@supabase/supabase-js";
import type { AttachmentType, Database } from "@/types/database";

type TypedClient = SupabaseClient<Database>;

export const RESUME_BUCKET = "resumes";
export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB
export const ALLOWED_MIME_TYPES = ["application/pdf"];

export function buildStoragePath(applicationId: string, fileType: AttachmentType, fileName: string) {
  const safeName = fileName.replace(/[^\w.\-ぁ-んァ-ヶ一-龠A-Za-z0-9]/g, "_");
  return `applications/${applicationId}/${fileType}/${crypto.randomUUID()}-${safeName}`;
}

export function validateResumeFile(file: { size: number; type: string }) {
  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    return "PDFファイルのみアップロード可能です";
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return "ファイルサイズは10MB以下にしてください";
  }
  return null;
}

export async function listAttachments(supabase: TypedClient, applicationId: string) {
  const { data, error } = await supabase
    .from("attachments")
    .select("*")
    .eq("application_id", applicationId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function createAttachmentRecord(
  supabase: TypedClient,
  input: {
    applicationId: string;
    fileType: AttachmentType;
    filePath: string;
    fileName: string;
    fileSize: number;
    uploadedBy: string;
  }
) {
  const { error } = await supabase.from("attachments").insert({
    application_id: input.applicationId,
    file_type: input.fileType,
    file_path: input.filePath,
    file_name: input.fileName,
    file_size: input.fileSize,
    uploaded_by: input.uploadedBy,
  });
  if (error) throw error;
}

export async function deleteAttachment(supabase: TypedClient, attachmentId: string, filePath: string) {
  const { error: storageError } = await supabase.storage.from(RESUME_BUCKET).remove([filePath]);
  if (storageError) throw storageError;

  const { error } = await supabase.from("attachments").delete().eq("id", attachmentId);
  if (error) throw error;
}

export async function getSignedDownloadUrl(supabase: TypedClient, filePath: string) {
  const { data, error } = await supabase.storage.from(RESUME_BUCKET).createSignedUrl(filePath, 60 * 5);
  if (error) throw error;
  return data.signedUrl;
}
