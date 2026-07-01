import { startOfMonth, endOfMonth, startOfWeek, endOfWeek, startOfDay, endOfDay, eachDayOfInterval } from "date-fns";

export type CalendarView = "month" | "week" | "day";

export function parseView(value: string | undefined): CalendarView {
  return value === "week" || value === "day" ? value : "month";
}

export function parseDate(value: string | undefined): Date {
  if (value) {
    const d = new Date(`${value}T00:00:00`);
    if (!Number.isNaN(d.getTime())) return d;
  }
  return startOfDay(new Date());
}

/** 月表示は月をまたぐ週も含む（カレンダーグリッド全体）の範囲を返す */
export function getRangeForView(view: CalendarView, date: Date) {
  if (view === "day") {
    return { from: startOfDay(date), to: endOfDay(date) };
  }
  if (view === "week") {
    return { from: startOfWeek(date, { weekStartsOn: 1 }), to: endOfWeek(date, { weekStartsOn: 1 }) };
  }
  const monthStart = startOfMonth(date);
  const monthEnd = endOfMonth(date);
  return {
    from: startOfWeek(monthStart, { weekStartsOn: 1 }),
    to: endOfWeek(monthEnd, { weekStartsOn: 1 }),
  };
}

export function getDaysInRange(from: Date, to: Date) {
  return eachDayOfInterval({ start: from, end: to });
}
