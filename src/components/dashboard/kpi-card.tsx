import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export function KpiCard({
  label,
  value,
  suffix,
  icon: Icon,
  accent = "blue",
}: {
  label: string;
  value: string | number;
  suffix?: string;
  icon?: LucideIcon;
  accent?: "blue" | "emerald" | "amber" | "rose" | "slate" | "violet";
}) {
  const accentClasses: Record<string, string> = {
    blue: "bg-blue-50 text-blue-600",
    emerald: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    rose: "bg-rose-50 text-rose-600",
    slate: "bg-slate-100 text-slate-600",
    violet: "bg-violet-50 text-violet-600",
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        {Icon && (
          <div className={cn("flex h-7 w-7 items-center justify-center rounded-md", accentClasses[accent])}>
            <Icon className="h-3.5 w-3.5" />
          </div>
        )}
      </div>
      <p className="mt-2 text-2xl font-bold text-slate-900">
        {value}
        {suffix && <span className="ml-1 text-sm font-medium text-slate-400">{suffix}</span>}
      </p>
    </div>
  );
}
