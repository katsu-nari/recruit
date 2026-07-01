"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { StatusBadge } from "./status-badge";
import { formatDate } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import type { Database } from "@/types/database";

type Row = Database["public"]["Views"]["v_application_list"]["Row"];

const COLUMNS: { key: "name" | "applied_date" | "updated_at" | null; label: string }[] = [
  { key: "name", label: "氏名" },
  { key: null, label: "応募媒体" },
  { key: null, label: "勤務地" },
  { key: "applied_date", label: "応募日" },
  { key: null, label: "現在ステータス" },
  { key: null, label: "担当者" },
  { key: "updated_at", label: "更新日" },
];

export function ApplicantTable({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentSort = searchParams.get("sort") ?? "applied_date";
  const currentDir = searchParams.get("dir") ?? "desc";

  function toggleSort(column: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (currentSort === column) {
      params.set("dir", currentDir === "asc" ? "desc" : "asc");
    } else {
      params.set("sort", column);
      params.set("dir", "desc");
    }
    router.push(`/applicants?${params.toString()}`);
  }

  return (
    <div className="overflow-x-auto thin-scrollbar rounded-xl border border-slate-200 bg-white shadow-sm">
      <table className="w-full min-w-[880px] text-left text-sm">
        <thead>
          <tr className="border-b border-slate-100 bg-slate-50/60 text-xs text-slate-500">
            {COLUMNS.map((col) => (
              <th key={col.label} className="whitespace-nowrap px-4 py-3 font-medium">
                {col.key ? (
                  <button
                    type="button"
                    onClick={() => toggleSort(col.key!)}
                    className="flex items-center gap-1 hover:text-slate-800"
                  >
                    {col.label}
                    {currentSort === col.key ? (
                      currentDir === "asc" ? (
                        <ArrowUp className="h-3 w-3" />
                      ) : (
                        <ArrowDown className="h-3 w-3" />
                      )
                    ) : (
                      <ArrowUpDown className="h-3 w-3 text-slate-300" />
                    )}
                  </button>
                ) : (
                  col.label
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row) => (
            <tr
              key={row.id}
              onClick={() => router.push(`/applicants/${row.id}`)}
              className={cn("cursor-pointer hover:bg-slate-50")}
            >
              <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-800">
                <Link href={`/applicants/${row.id}`} onClick={(e) => e.stopPropagation()} className="hover:underline">
                  {row.name}
                </Link>
                {row.name_kana && <p className="text-xs font-normal text-slate-400">{row.name_kana}</p>}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-slate-600">{row.source_name}</td>
              <td className="whitespace-nowrap px-4 py-3 text-slate-600">{row.site_name}</td>
              <td className="whitespace-nowrap px-4 py-3 text-slate-600">{formatDate(row.applied_date)}</td>
              <td className="whitespace-nowrap px-4 py-3">
                <StatusBadge status={row.status} />
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-slate-600">{row.assignee_name ?? "-"}</td>
              <td className="whitespace-nowrap px-4 py-3 text-slate-400">{formatDate(row.updated_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
