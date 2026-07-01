"use client";

import { useMemo, useState } from "react";
import { DndContext, DragOverlay, PointerSensor, useSensor, useSensors, type DragEndEvent, type DragStartEvent } from "@dnd-kit/core";
import { toast } from "sonner";
import { KanbanColumn } from "./kanban-column";
import { KanbanCard } from "./kanban-card";
import { updateApplicationStatusAction } from "@/lib/actions/applicants";
import { APPLICATION_STATUS_ORDER } from "@/types/labels";
import type { ApplicationStatus, Database } from "@/types/database";

type Row = Database["public"]["Views"]["v_application_list"]["Row"];

function groupByStatus(rows: Row[]): Record<ApplicationStatus, Row[]> {
  const grouped = Object.fromEntries(APPLICATION_STATUS_ORDER.map((s) => [s, [] as Row[]])) as Record<
    ApplicationStatus,
    Row[]
  >;
  for (const row of rows) {
    grouped[row.status]?.push(row);
  }
  return grouped;
}

export function KanbanBoard({ rows }: { rows: Row[] }) {
  const [columns, setColumns] = useState<Record<ApplicationStatus, Row[]>>(() => groupByStatus(rows));
  const [activeRow, setActiveRow] = useState<Row | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const allRowsById = useMemo(() => {
    const map = new Map<string, Row>();
    for (const status of APPLICATION_STATUS_ORDER) {
      for (const row of columns[status]) map.set(row.id, row);
    }
    return map;
  }, [columns]);

  function handleDragStart(event: DragStartEvent) {
    const row = allRowsById.get(String(event.active.id));
    setActiveRow(row ?? null);
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveRow(null);
    const { active, over } = event;
    if (!over) return;

    const activeId = String(active.id);
    const sourceStatus = active.data.current?.status as ApplicationStatus | undefined;
    // ドロップ先はカラム自体、またはカラム内の別カードのどちらか
    const overId = String(over.id);
    const targetStatus = (APPLICATION_STATUS_ORDER as string[]).includes(overId)
      ? (overId as ApplicationStatus)
      : (over.data.current?.status as ApplicationStatus | undefined);

    if (!sourceStatus || !targetStatus || sourceStatus === targetStatus) return;

    const movedRow = columns[sourceStatus].find((r) => r.id === activeId);
    if (!movedRow) return;

    // 楽観的更新
    setColumns((prev) => ({
      ...prev,
      [sourceStatus]: prev[sourceStatus].filter((r) => r.id !== activeId),
      [targetStatus]: [{ ...movedRow, status: targetStatus }, ...prev[targetStatus]],
    }));

    updateApplicationStatusAction(activeId, targetStatus).then((result) => {
      if (!result.ok) {
        toast.error(result.error);
        // ロールバック
        setColumns((prev) => ({
          ...prev,
          [targetStatus]: prev[targetStatus].filter((r) => r.id !== activeId),
          [sourceStatus]: [movedRow, ...prev[sourceStatus]],
        }));
      } else {
        toast.success(`「${movedRow.name}」のステータスを更新しました`);
      }
    });
  }

  return (
    <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="flex gap-4 overflow-x-auto thin-scrollbar pb-4">
        {APPLICATION_STATUS_ORDER.map((status) => (
          <KanbanColumn key={status} status={status} rows={columns[status]} />
        ))}
      </div>
      <DragOverlay>{activeRow && <KanbanCard row={activeRow} />}</DragOverlay>
    </DndContext>
  );
}
