"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createSourceAction } from "@/lib/actions/masters";
import type { Database } from "@/types/database";

type Source = Database["public"]["Tables"]["sources"]["Row"];

export function SourcesManager({ sources }: { sources: Source[] }) {
  const router = useRouter();
  const [newName, setNewName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    setSubmitting(true);
    const result = await createSourceAction(newName);
    setSubmitting(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("応募媒体を追加しました");
    setNewName("");
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
        {sources.map((s) => (
          <li key={s.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
            <span className="font-medium text-slate-700">{s.name}</span>
            <span className="text-xs text-slate-400">{s.code}</span>
          </li>
        ))}
      </ul>
      <form onSubmit={handleAdd} className="flex gap-2">
        <Input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="新しい応募媒体名（例: Indeed）"
          className="max-w-xs"
        />
        <Button type="submit" loading={submitting}>
          <Plus className="h-4 w-4" />
          追加
        </Button>
      </form>
    </div>
  );
}
