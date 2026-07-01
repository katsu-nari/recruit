import Link from "next/link";
import { History } from "lucide-react";
import { StatusBadge } from "./status-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDate } from "@/lib/utils/format";
import type { Database } from "@/types/database";

type Row = Database["public"]["Views"]["v_application_list"]["Row"];

export function ApplicationHistoryPanel({ history, currentId }: { history: Row[]; currentId: string }) {
  if (history.length <= 1) {
    return <EmptyState icon={History} title="再応募履歴はありません" description="この応募者の応募はこの1件のみです。" />;
  }

  return (
    <ol className="relative space-y-6 border-l border-slate-200 pl-6">
      {history.map((h) => (
        <li key={h.id} className="relative">
          <span
            className={`absolute -left-[29px] top-1 h-3 w-3 rounded-full border-2 border-white ${
              h.id === currentId ? "bg-blue-600" : "bg-slate-300"
            }`}
          />
          <div className={`rounded-xl border p-4 shadow-sm ${h.id === currentId ? "border-blue-200 bg-blue-50/40" : "border-slate-200 bg-white"}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-slate-800">
                {formatDate(h.applied_date)} 応募（{h.source_name}）
                {h.id === currentId && <span className="ml-2 text-xs font-normal text-blue-600">現在表示中</span>}
              </p>
              <StatusBadge status={h.status} />
            </div>
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
              <span>拠点: {h.site_name}</span>
              {h.decline_reason && <span>辞退理由: {h.decline_reason}</span>}
              {h.rejection_reason && <span>不採用理由: {h.rejection_reason}</span>}
              {h.hire_date && <span>入社日: {formatDate(h.hire_date)}</span>}
            </div>
            {h.id !== currentId && (
              <Link href={`/applicants/${h.id}`} className="mt-2 inline-block text-xs font-medium text-blue-600 hover:underline">
                この応募を開く
              </Link>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
