"use client";

import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Label, FieldError } from "@/components/ui/label";
import { interviewFormSchema, type InterviewFormValues } from "@/lib/validation/interview";
import { createInterviewAction, updateInterviewAction } from "@/lib/actions/interviews";
import { INTERVIEW_FORMAT_LABEL, INTERVIEW_STATUS_LABEL, INTERVIEW_TYPE_LABEL } from "@/types/labels";
import type { Database } from "@/types/database";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];
type InterviewRow = Database["public"]["Views"]["v_interview_schedule"]["Row"];
export interface ApplicantOption {
  id: string;
  label: string;
}

export function InterviewFormDialog({
  open,
  onOpenChange,
  applicationId,
  applicantOptions,
  profiles,
  interview,
  onSaved,
  defaultDate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** 応募者詳細画面から開く場合に固定の application_id を渡す */
  applicationId?: string;
  /** カレンダー等、応募者を選択させたい場合に候補一覧を渡す */
  applicantOptions?: ApplicantOption[];
  profiles: Profile[];
  interview?: InterviewRow | null;
  onSaved?: () => void;
  defaultDate?: string;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [selectedApplicationId, setSelectedApplicationId] = useState(applicationId ?? "");
  const isEdit = Boolean(interview);

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<InterviewFormValues>({
    resolver: zodResolver(interviewFormSchema),
    defaultValues: buildDefaults(interview, defaultDate),
  });

  // ダイアログが「閉→開」に切り替わったタイミングでフォーム状態を初期化する。
  // (レンダー中の状態調整。React公式に推奨される、useEffectを使わない同期パターン)
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setSelectedApplicationId(applicationId ?? "");
      reset(buildDefaults(interview, defaultDate));
    }
  }

  async function onSubmit(values: InterviewFormValues) {
    if (!selectedApplicationId) {
      toast.error("応募者を選択してください");
      return;
    }
    setSubmitting(true);
    const scheduledAt = new Date(`${values.scheduled_date}T${values.scheduled_time}:00`).toISOString();
    const payload = {
      interviewType: values.interview_type,
      scheduledAt,
      durationMinutes: Number(values.duration_minutes),
      format: values.format,
      location: values.location || null,
      status: values.status,
      interviewerIds: values.interviewer_ids,
      evaluation: values.evaluation ? Number(values.evaluation) : null,
      comment: values.comment || null,
    };

    const result =
      isEdit && interview
        ? await updateInterviewAction(interview.id, selectedApplicationId, payload)
        : await createInterviewAction({ applicationId: selectedApplicationId, ...payload });

    setSubmitting(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(isEdit ? "面接情報を更新しました" : "面接を登録しました");
    onOpenChange(false);
    onSaved?.();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={isEdit ? "面接情報の編集" : "面接の登録"} className="max-w-xl">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {!applicationId && !isEdit && applicantOptions && (
            <div>
              <Label htmlFor="applicant_select">対象応募者 *</Label>
              <Select
                id="applicant_select"
                value={selectedApplicationId}
                onChange={(e) => setSelectedApplicationId(e.target.value)}
              >
                <option value="">選択してください</option>
                {applicantOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </Select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="interview_type">面接種別 *</Label>
              <Select id="interview_type" {...register("interview_type")}>
                {Object.entries(INTERVIEW_TYPE_LABEL).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
              <FieldError>{errors.interview_type?.message}</FieldError>
            </div>
            <div>
              <Label htmlFor="status">面接ステータス *</Label>
              <Select id="status" {...register("status")}>
                {Object.entries(INTERVIEW_STATUS_LABEL).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="scheduled_date">面接日 *</Label>
              <Input id="scheduled_date" type="date" {...register("scheduled_date")} />
              <FieldError>{errors.scheduled_date?.message}</FieldError>
            </div>
            <div>
              <Label htmlFor="scheduled_time">面接時間 *</Label>
              <Input id="scheduled_time" type="time" {...register("scheduled_time")} />
              <FieldError>{errors.scheduled_time?.message}</FieldError>
            </div>
            <div>
              <Label htmlFor="duration_minutes">所要時間（分）</Label>
              <Input id="duration_minutes" type="number" step={5} {...register("duration_minutes")} />
            </div>
            <div>
              <Label htmlFor="format">面接形式 *</Label>
              <Select id="format" {...register("format")}>
                {Object.entries(INTERVIEW_FORMAT_LABEL).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </div>
            <div className="col-span-2">
              <Label htmlFor="location">面接場所</Label>
              <Input id="location" {...register("location")} placeholder="神戸オフィス 会議室A / Google Meet 等" />
            </div>
          </div>

          <div>
            <Label>面接官（複数選択可） *</Label>
            <Controller
              control={control}
              name="interviewer_ids"
              render={({ field }) => (
                <div className="grid max-h-32 grid-cols-2 gap-1.5 overflow-y-auto rounded-lg border border-slate-200 p-2 sm:grid-cols-3">
                  {profiles.map((p) => (
                    <label key={p.id} className="flex items-center gap-1.5 text-sm text-slate-600">
                      <input
                        type="checkbox"
                        checked={field.value?.includes(p.id)}
                        onChange={(e) => {
                          if (e.target.checked) field.onChange([...(field.value ?? []), p.id]);
                          else field.onChange((field.value ?? []).filter((id) => id !== p.id));
                        }}
                      />
                      {p.full_name}
                    </label>
                  ))}
                </div>
              )}
            />
            <FieldError>{errors.interviewer_ids?.message}</FieldError>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="evaluation">評価（5段階）</Label>
              <Select id="evaluation" {...register("evaluation")}>
                <option value="">未評価</option>
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div>
            <Label htmlFor="comment">コメント</Label>
            <Textarea id="comment" rows={3} {...register("comment")} />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
              キャンセル
            </Button>
            <Button type="submit" loading={submitting}>
              {isEdit ? "更新する" : "登録する"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function buildDefaults(interview?: InterviewRow | null, defaultDate?: string): InterviewFormValues {
  if (interview) {
    const d = new Date(interview.scheduled_at);
    return {
      interview_type: interview.interview_type,
      scheduled_date: d.toISOString().slice(0, 10),
      scheduled_time: d.toTimeString().slice(0, 5),
      duration_minutes: String(interview.duration_minutes),
      format: interview.format,
      location: interview.location ?? "",
      status: interview.status,
      interviewer_ids: interview.interviewer_ids,
      evaluation: interview.evaluation ? String(interview.evaluation) : "",
      comment: interview.comment ?? "",
    };
  }
  return {
    interview_type: "first",
    scheduled_date: defaultDate ?? new Date().toISOString().slice(0, 10),
    scheduled_time: "10:00",
    duration_minutes: "60",
    format: "onsite",
    location: "",
    status: "not_done",
    interviewer_ids: [],
    evaluation: "",
    comment: "",
  };
}
