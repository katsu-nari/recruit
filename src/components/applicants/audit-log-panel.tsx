import { ScrollText } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDateTime } from "@/lib/utils/format";
import { APPLICATION_STATUS_LABEL, AUDIT_ACTION_LABEL, AUDIT_FIELD_LABEL } from "@/types/labels";
import type { ApplicationStatus, Database } from "@/types/database";

type AuditLog = Database["public"]["Tables"]["audit_logs"]["Row"];

function displayValue(fieldName: string | null, value: string | null) {
  if (!value) return "(空)";
  if (fieldName === "status") return APPLICATION_STATUS_LABEL[value as ApplicationStatus] ?? value;
  return value;
}

export function AuditLogPanel({ logs }: { logs: AuditLog[] }) {
  if (logs.length === 0) {
    return <EmptyState icon={ScrollText} title="操作履歴はまだありません" />;
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <ul className="divide-y divide-slate-100">
        {logs.map((log) => (
          <li key={log.id} className="px-4 py-3 text-sm">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <span className="text-xs text-slate-400">{formatDateTime(log.created_at)}</span>
              <span className="font-medium text-slate-700">{log.actor_name ?? "システム"}</span>
              <span className="text-xs font-medium text-blue-600">{AUDIT_ACTION_LABEL[log.action] ?? log.action}</span>
            </div>
            <p className="mt-1 text-slate-600">
              {log.target_label && <span className="font-medium">「{log.target_label}」</span>}
              {log.field_name && (
                <>
                  <span className="mx-1 text-slate-400">{AUDIT_FIELD_LABEL[log.field_name] ?? log.field_name}</span>
                  {log.old_value !== null && (
                    <>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
                        {displayValue(log.field_name, log.old_value)}
                      </span>
                      <span className="mx-1 text-slate-400">→</span>
                    </>
                  )}
                  <span className="rounded bg-blue-50 px-1.5 py-0.5 text-xs text-blue-700">
                    {displayValue(log.field_name, log.new_value)}
                  </span>
                </>
              )}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
