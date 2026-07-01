import { EmptyState } from "@/components/ui/empty-state";
import { formatDateTime } from "@/lib/utils/format";
import { IMPORT_BATCH_STATUS_LABEL } from "@/types/labels";
import { History } from "lucide-react";
import type { Database } from "@/types/database";

type Batch = Database["public"]["Tables"]["csv_import_batches"]["Row"];
type Source = Database["public"]["Tables"]["sources"]["Row"];

export function ImportBatchList({ batches, sources }: { batches: Batch[]; sources: Source[] }) {
  if (batches.length === 0) {
    return <EmptyState icon={History} title="取込履歴はありません" />;
  }
  const sourceNameById = new Map(sources.map((s) => [s.id, s.name]));

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table className="w-full min-w-[720px] text-left text-xs">
        <thead>
          <tr className="border-b border-slate-100 bg-slate-50/60 text-slate-500">
            <th className="px-3 py-2">日時</th>
            <th className="px-3 py-2">媒体</th>
            <th className="px-3 py-2">ファイル名</th>
            <th className="px-3 py-2">状態</th>
            <th className="px-3 py-2">成功</th>
            <th className="px-3 py-2">重複/スキップ</th>
            <th className="px-3 py-2">エラー</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {batches.map((b) => (
            <tr key={b.id}>
              <td className="px-3 py-2 text-slate-500">{formatDateTime(b.created_at)}</td>
              <td className="px-3 py-2 text-slate-700">{sourceNameById.get(b.source_id) ?? "-"}</td>
              <td className="px-3 py-2 text-slate-700">{b.file_name}</td>
              <td className="px-3 py-2 text-slate-500">{IMPORT_BATCH_STATUS_LABEL[b.status]}</td>
              <td className="px-3 py-2 text-emerald-600">{b.success_rows}</td>
              <td className="px-3 py-2 text-amber-600">{b.duplicate_rows}</td>
              <td className="px-3 py-2 text-rose-600">{b.error_rows}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
