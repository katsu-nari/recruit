"use client";

import Link from "next/link";
import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { formatDate } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import type { Database } from "@/types/database";

type Row = Database["public"]["Views"]["v_application_list"]["Row"];

export function KanbanCard({ row }: { row: Row }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: row.id,
    data: { status: row.status },
  });

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      style={{ transform: CSS.Translate.toString(transform) }}
      className={cn(
        "cursor-grab touch-none rounded-lg border border-slate-200 bg-white p-3 shadow-sm active:cursor-grabbing",
        isDragging && "kanban-card-dragging opacity-90"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <Link
          href={`/applicants/${row.id}`}
          onClick={(e) => e.stopPropagation()}
          className="text-sm font-semibold text-slate-800 hover:underline"
        >
          {row.name}
        </Link>
      </div>
      <p className="mt-1 text-xs text-slate-400">
        {row.source_name} ・ {row.site_name}
      </p>
      <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
        <span>{formatDate(row.applied_date)}</span>
        {row.assignee_name && (
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-500">{row.assignee_name}</span>
        )}
      </div>
    </div>
  );
}
