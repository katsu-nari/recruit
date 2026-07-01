"use client";

import { useRouter } from "next/navigation";
import { addDays, addMonths, addWeeks, format } from "date-fns";
import { ja } from "date-fns/locale";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import type { CalendarView } from "@/lib/calendar/range";

export function CalendarToolbar({
  view,
  date,
  onCreateInterview,
}: {
  view: CalendarView;
  date: Date;
  onCreateInterview: () => void;
}) {
  const router = useRouter();

  function navigate(nextView: CalendarView, nextDate: Date) {
    const params = new URLSearchParams();
    params.set("view", nextView);
    params.set("date", format(nextDate, "yyyy-MM-dd"));
    router.push(`/interviews?${params.toString()}`);
  }

  function shift(direction: 1 | -1) {
    if (view === "month") return navigate(view, addMonths(date, direction));
    if (view === "week") return navigate(view, addWeeks(date, direction));
    return navigate(view, addDays(date, direction));
  }

  const title =
    view === "month"
      ? format(date, "yyyy年M月", { locale: ja })
      : view === "week"
        ? `${format(date, "yyyy年M月d日", { locale: ja })}の週`
        : format(date, "yyyy年M月d日(E)", { locale: ja });

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <Button variant="secondary" size="sm" onClick={() => navigate(view, new Date())}>
          今日
        </Button>
        <Button variant="ghost" size="icon" onClick={() => shift(-1)}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" onClick={() => shift(1)}>
          <ChevronRight className="h-4 w-4" />
        </Button>
        <p className="ml-1 text-base font-semibold text-slate-800">{title}</p>
      </div>
      <div className="flex items-center gap-2">
        <div className="flex rounded-lg border border-slate-300 bg-white p-0.5">
          {(["month", "week", "day"] as CalendarView[]).map((v) => (
            <button
              key={v}
              onClick={() => navigate(v, date)}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                view === v ? "bg-blue-600 text-white" : "text-slate-500 hover:bg-slate-100"
              )}
            >
              {v === "month" ? "月" : v === "week" ? "週" : "日"}
            </button>
          ))}
        </div>
        <Button size="sm" onClick={onCreateInterview}>
          <Plus className="h-4 w-4" />
          面接を登録
        </Button>
      </div>
    </div>
  );
}
