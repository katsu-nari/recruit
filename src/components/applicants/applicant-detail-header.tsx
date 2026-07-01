"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { StatusBadge } from "./status-badge";
import { updateApplicationStatusAction, deleteApplicantAction } from "@/lib/actions/applicants";
import { APPLICATION_STATUS_LABEL, APPLICATION_STATUS_ORDER } from "@/types/labels";
import type { ApplicationStatus } from "@/types/database";

export function ApplicantDetailHeader({
  applicationId,
  name,
  status,
  isAdmin,
}: {
  applicationId: string;
  name: string;
  status: ApplicationStatus;
  isAdmin: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [currentStatus, setCurrentStatus] = useState(status);

  function handleStatusChange(next: ApplicationStatus) {
    setCurrentStatus(next);
    startTransition(async () => {
      const result = await updateApplicationStatusAction(applicationId, next);
      if (!result.ok) {
        toast.error(result.error);
        setCurrentStatus(status);
        return;
      }
      toast.success("ステータスを更新しました");
      router.refresh();
    });
  }

  async function handleDelete() {
    if (!confirm(`「${name}」の応募情報を削除しますか？この操作は取り消せません。`)) return;
    const result = await deleteApplicantAction(applicationId);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("削除しました");
    router.push("/applicants");
  }

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <h1 className="text-xl font-bold text-slate-900">{name}</h1>
        <StatusBadge status={currentStatus} />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={currentStatus}
          disabled={isPending}
          onChange={(e) => handleStatusChange(e.target.value as ApplicationStatus)}
          className="w-40"
        >
          {APPLICATION_STATUS_ORDER.map((s) => (
            <option key={s} value={s}>
              {APPLICATION_STATUS_LABEL[s]}
            </option>
          ))}
        </Select>
        <Link href={`/applicants/${applicationId}/edit`}>
          <Button variant="secondary">
            <Pencil className="h-4 w-4" />
            編集
          </Button>
        </Link>
        {isAdmin && (
          <Button variant="danger" onClick={handleDelete}>
            <Trash2 className="h-4 w-4" />
            削除
          </Button>
        )}
      </div>
    </div>
  );
}
