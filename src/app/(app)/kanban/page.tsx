import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getSelectedSiteId } from "@/lib/site-filter";
import { listApplicationsForKanban } from "@/lib/services/applicants";
import { KanbanBoard } from "@/components/kanban/kanban-board";

export const metadata: Metadata = { title: "カンバン | 採用管理システム" };

export default async function KanbanPage() {
  const supabase = await createClient();
  const siteId = await getSelectedSiteId();
  const rows = await listApplicationsForKanban(supabase, siteId);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-slate-900">カンバン</h1>
        <p className="mt-1 text-sm text-slate-500">
          カードをドラッグ＆ドロップして選考ステータスを更新できます。
        </p>
      </div>
      <KanbanBoard rows={rows} />
    </div>
  );
}
