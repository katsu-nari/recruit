"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { format, isSameMonth, isToday } from "date-fns";
import { ja } from "date-fns/locale";
import { Plus } from "lucide-react";
import { CalendarToolbar } from "./calendar-toolbar";
import { InterviewEventChip } from "./interview-event-chip";
import { InterviewFormDialog, type ApplicantOption } from "./interview-form-dialog";
import { cn } from "@/lib/utils/cn";
import { formatDateTime } from "@/lib/utils/format";
import { getDaysInRange, getRangeForView, type CalendarView } from "@/lib/calendar/range";
import { INTERVIEW_FORMAT_LABEL, INTERVIEW_STATUS_COLOR, INTERVIEW_STATUS_LABEL, INTERVIEW_TYPE_LABEL } from "@/types/labels";
import type { Database } from "@/types/database";

type InterviewRow = Database["public"]["Views"]["v_interview_schedule"]["Row"];
type Profile = Database["public"]["Tables"]["profiles"]["Row"];

const WEEKDAY_LABELS = ["月", "火", "水", "木", "金", "土", "日"];

export function InterviewCalendar({
  view,
  date,
  interviews,
  profiles,
  applicantOptions,
}: {
  view: CalendarView;
  date: Date;
  interviews: InterviewRow[];
  profiles: Profile[];
  applicantOptions: ApplicantOption[];
}) {
  const router = useRouter();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<InterviewRow | null>(null);
  const [createDate, setCreateDate] = useState<string | undefined>(undefined);

  const { from, to } = getRangeForView(view, date);
  const days = useMemo(() => getDaysInRange(from, to), [from, to]);

  const interviewsByDay = useMemo(() => {
    const map = new Map<string, InterviewRow[]>();
    for (const iv of interviews) {
      const key = format(new Date(iv.scheduled_at), "yyyy-MM-dd");
      const list = map.get(key) ?? [];
      list.push(iv);
      map.set(key, list);
    }
    for (const list of map.values()) list.sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at));
    return map;
  }, [interviews]);

  function openEdit(iv: InterviewRow) {
    setEditing(iv);
    setCreateDate(undefined);
    setDialogOpen(true);
  }

  function openCreate(forDate?: Date) {
    setEditing(null);
    setCreateDate(forDate ? format(forDate, "yyyy-MM-dd") : undefined);
    setDialogOpen(true);
  }

  return (
    <div className="space-y-4">
      <CalendarToolbar view={view} date={date} onCreateInterview={() => openCreate(date)} />

      {view === "month" && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="grid grid-cols-7 border-b border-slate-100 bg-slate-50/60 text-center text-xs font-medium text-slate-500">
            {WEEKDAY_LABELS.map((w) => (
              <div key={w} className="py-2">
                {w}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {days.map((day) => {
              const key = format(day, "yyyy-MM-dd");
              const dayInterviews = interviewsByDay.get(key) ?? [];
              return (
                <div
                  key={key}
                  className={cn(
                    "min-h-[110px] border-b border-r border-slate-100 p-1.5 last:border-r-0",
                    !isSameMonth(day, date) && "bg-slate-50/50 text-slate-300"
                  )}
                >
                  <div className="mb-1 flex items-center justify-between">
                    <span
                      className={cn(
                        "flex h-5 w-5 items-center justify-center rounded-full text-xs",
                        isToday(day) && "bg-blue-600 font-semibold text-white"
                      )}
                    >
                      {format(day, "d")}
                    </span>
                    <button
                      onClick={() => openCreate(day)}
                      className="rounded p-0.5 text-slate-300 hover:bg-slate-100 hover:text-slate-500"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                  <div className="space-y-1">
                    {dayInterviews.slice(0, 3).map((iv) => (
                      <InterviewEventChip key={iv.id} interview={iv} onClick={() => openEdit(iv)} compact />
                    ))}
                    {dayInterviews.length > 3 && (
                      <p className="px-1 text-[10px] text-slate-400">他 {dayInterviews.length - 3} 件</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {view === "week" && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-7">
          {days.map((day) => {
            const key = format(day, "yyyy-MM-dd");
            const dayInterviews = interviewsByDay.get(key) ?? [];
            return (
              <div key={key} className={cn("rounded-xl border bg-white p-2", isToday(day) ? "border-blue-300" : "border-slate-200")}>
                <div className="mb-2 flex items-center justify-between">
                  <p className={cn("text-xs font-semibold", isToday(day) ? "text-blue-600" : "text-slate-600")}>
                    {format(day, "M/d(E)", { locale: ja })}
                  </p>
                  <button onClick={() => openCreate(day)} className="text-slate-300 hover:text-slate-500">
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="space-y-1">
                  {dayInterviews.length === 0 && <p className="text-[11px] text-slate-300">予定なし</p>}
                  {dayInterviews.map((iv) => (
                    <InterviewEventChip key={iv.id} interview={iv} onClick={() => openEdit(iv)} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {view === "day" && (
        <div className="rounded-xl border border-slate-200 bg-white">
          {(interviewsByDay.get(format(date, "yyyy-MM-dd")) ?? []).length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-400">この日の面接予定はありません</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {(interviewsByDay.get(format(date, "yyyy-MM-dd")) ?? []).map((iv) => (
                <li key={iv.id} className="cursor-pointer p-4 hover:bg-slate-50" onClick={() => openEdit(iv)}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-800">
                      {formatDateTime(iv.scheduled_at)}（{iv.duration_minutes}分） ・ {iv.applicant_name}
                    </p>
                    <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", INTERVIEW_STATUS_COLOR[iv.status])}>
                      {INTERVIEW_STATUS_LABEL[iv.status]}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {INTERVIEW_TYPE_LABEL[iv.interview_type]} ・ {INTERVIEW_FORMAT_LABEL[iv.format]}
                    {iv.location ? ` ・ ${iv.location}` : ""}
                    {iv.interviewer_names.length > 0 ? ` ・ 面接官: ${iv.interviewer_names.join("、")}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <InterviewFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        applicationId={editing?.application_id}
        applicantOptions={applicantOptions}
        profiles={profiles}
        interview={editing}
        defaultDate={createDate}
        onSaved={() => router.refresh()}
      />
    </div>
  );
}
