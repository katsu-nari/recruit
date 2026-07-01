"use client";

import { useDroppable } from "@dnd-kit/core";
import { cn } from "@/lib/utils/cn";
import { APPLICATION_STATUS_LABEL } from "@/types/labels";
import { KanbanCard } from "./kanban-card";
import type { ApplicationStatus, Database } from "@/types/database";

type Row = Database["public"]["Views"]["v_application_list"]["Row"];

export function KanbanColumn({ status, rows }: { status: ApplicationStatus; rows: Row[] }) {
  const { setNodeRef, isOver } = useDroppable({ id: status });

  return (
    <div className="flex w-72 shrink-0 flex-col rounded-xl bg-slate-100/70">
      <div className="flex items-center justify-between px-3 py-2.5">
        <p className="text-sm font-semibold text-slate-700">{APPLICATION_STATUS_LABEL[status]}</p>
        <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-slate-500 shadow-sm">
          {rows.length}
        </span>
      </div>
      <div
        ref={setNodeRef}
        className={cn(
          "thin-scrollbar flex-1 space-y-2 overflow-y-auto px-2 pb-3",
          "min-h-[120px] max-h-[calc(100vh-260px)] rounded-lg transition-colors",
          isOver && "bg-blue-100/60 ring-2 ring-inset ring-blue-300"
        )}
      >
        {rows.map((row) => (
          <KanbanCard key={row.id} row={row} />
        ))}
      </div>
    </div>
  );
}
