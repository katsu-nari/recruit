"use client";

import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { FileText, Trash2, Download, UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDateTime, formatFileSize } from "@/lib/utils/format";
import { ATTACHMENT_TYPE_LABEL } from "@/types/labels";
import { uploadAttachmentAction, deleteAttachmentAction, getAttachmentDownloadUrlAction } from "@/lib/actions/attachments";
import type { AttachmentType, Database } from "@/types/database";

type Attachment = Database["public"]["Tables"]["attachments"]["Row"];

export function AttachmentsPanel({
  applicationId,
  initialAttachments,
}: {
  applicationId: string;
  initialAttachments: Attachment[];
}) {
  const [attachments, setAttachments] = useState(initialAttachments);
  const [isPending, startTransition] = useTransition();
  const [uploadingType, setUploadingType] = useState<AttachmentType | null>(null);
  const resumeInputRef = useRef<HTMLInputElement>(null);
  const cvInputRef = useRef<HTMLInputElement>(null);

  function handleFileSelect(fileType: AttachmentType, file: File | undefined) {
    if (!file) return;
    if (file.type !== "application/pdf") {
      toast.error("PDFファイルのみアップロード可能です");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("ファイルサイズは10MB以下にしてください");
      return;
    }
    setUploadingType(fileType);
    const formData = new FormData();
    formData.set("applicationId", applicationId);
    formData.set("fileType", fileType);
    formData.set("file", file);

    startTransition(async () => {
      const result = await uploadAttachmentAction(formData);
      setUploadingType(null);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("アップロードしました");
      // Server Action の revalidatePath により再取得されるが、簡易的に楽観更新はせずリロードを促す
      window.location.reload();
    });
  }

  async function handleDownload(filePath: string) {
    const result = await getAttachmentDownloadUrlAction(filePath);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    window.open(result.url, "_blank", "noopener,noreferrer");
  }

  function handleDelete(attachment: Attachment) {
    if (!confirm(`「${attachment.file_name}」を削除しますか？`)) return;
    startTransition(async () => {
      const result = await deleteAttachmentAction(attachment.id, attachment.file_path, applicationId);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setAttachments((prev) => prev.filter((a) => a.id !== attachment.id));
      toast.success("削除しました");
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <input
          ref={resumeInputRef}
          type="file"
          accept="application/pdf"
          className="hidden"
          onChange={(e) => handleFileSelect("resume", e.target.files?.[0])}
        />
        <input
          ref={cvInputRef}
          type="file"
          accept="application/pdf"
          className="hidden"
          onChange={(e) => handleFileSelect("resume_cv", e.target.files?.[0])}
        />
        <Button
          type="button"
          variant="secondary"
          loading={isPending && uploadingType === "resume"}
          onClick={() => resumeInputRef.current?.click()}
        >
          <UploadCloud className="h-4 w-4" />
          履歴書をアップロード
        </Button>
        <Button
          type="button"
          variant="secondary"
          loading={isPending && uploadingType === "resume_cv"}
          onClick={() => cvInputRef.current?.click()}
        >
          <UploadCloud className="h-4 w-4" />
          職務経歴書をアップロード
        </Button>
      </div>
      <p className="text-xs text-slate-400">PDFファイルのみ、10MBまでアップロード可能です。</p>

      {attachments.length === 0 ? (
        <EmptyState icon={FileText} title="添付ファイルはありません" />
      ) : (
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
          {attachments.map((a) => (
            <li key={a.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                  <FileText className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-800">{a.file_name}</p>
                  <p className="text-xs text-slate-400">
                    {ATTACHMENT_TYPE_LABEL[a.file_type]} ・ {formatFileSize(a.file_size)} ・ {formatDateTime(a.created_at)}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 gap-1">
                <Button variant="ghost" size="icon" onClick={() => handleDownload(a.file_path)} title="ダウンロード">
                  <Download className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => handleDelete(a)} title="削除">
                  <Trash2 className="h-4 w-4 text-rose-500" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
