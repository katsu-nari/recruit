"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CalendarPlus, Pencil, Trash2, Users, MapPin, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDateTime } from "@/lib/utils/format";
import { INTERVIEW_FORMAT_LABEL, INTERVIEW_STATUS_COLOR, INTERVIEW_STATUS_LABEL, INTERVIEW_TYPE_LABEL } from "@/types/labels";
import { deleteInterviewAction } from "@/lib/actions/interviews";
import { InterviewFormDialog } from "./interview-form-dialog";
import type { Database } from "@/types/database";

type InterviewRow = Database["public"]["Views"]["v_interview_schedule"]["Row"];
type Profile = Database["public"]["Tables"]["profiles"]["Row"];

export function InterviewTimeline({
  applicationId,
  interviews,
  profiles,
}: {
  applicationId: string;
  interviews: InterviewRow[];
  profiles: Profile[];
}) {
  const router = useRouter();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<InterviewRow | null>(null);

  function openCreate() {
    setEditing(null);
    setDialogOpen(true);
  }

  function openEdit(iv: InterviewRow) {
    setEditing(iv);
    setDialogOpen(true);
  }

  async function handleDelete(id: string) {
    if (!confirm("この面接記録を削除しますか？")) return;
    const result = await deleteInterviewAction(id, applicationId);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("削除しました");
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={openCreate} size="sm">
          <CalendarPlus className="h-4 w-4" />
          面接を登録
        </Button>
      </div>

      {interviews.length === 0 ? (
        <EmptyState icon={CalendarPlus} title="面接記録はまだありません" />
      ) : (
        <ol className="relative space-y-6 border-l border-slate-200 pl-6">
          {interviews.map((iv) => (
            <li key={iv.id} className="relative">
              <span className="absolute -left-[29px] top-1 h-3 w-3 rounded-full border-2 border-white bg-blue-500" />
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-slate-800">{INTERVIEW_TYPE_LABEL[iv.interview_type]}</p>
                    <Badge className={INTERVIEW_STATUS_COLOR[iv.status]}>{INTERVIEW_STATUS_LABEL[iv.status]}</Badge>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" onClick={() => openEdit(iv)} title="編集">
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(iv.id)} title="削除">
                      <Trash2 className="h-4 w-4 text-rose-500" />
                    </Button>
                  </div>
                </div>
                <p className="mt-1 text-sm text-slate-500">
                  {formatDateTime(iv.scheduled_at)}（{iv.duration_minutes}分） ・ {INTERVIEW_FORMAT_LABEL[iv.format]}
                </p>
                {iv.location && (
                  <p className="mt-1 flex items-center gap-1 text-xs text-slate-400">
                    <MapPin className="h-3 w-3" />
                    {iv.location}
                  </p>
                )}
                {iv.interviewer_names.length > 0 && (
                  <p className="mt-1 flex items-center gap-1 text-xs text-slate-400">
                    <Users className="h-3 w-3" />
                    面接官: {iv.interviewer_names.join("、")}
                  </p>
                )}
                {iv.evaluation && (
                  <p className="mt-1 flex items-center gap-0.5 text-amber-500">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className="h-3.5 w-3.5" fill={i < iv.evaluation! ? "currentColor" : "none"} />
                    ))}
                  </p>
                )}
                {iv.comment && <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{iv.comment}</p>}
              </div>
            </li>
          ))}
        </ol>
      )}

      <InterviewFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        applicationId={applicationId}
        profiles={profiles}
        interview={editing}
        onSaved={() => router.refresh()}
      />
    </div>
  );
}
