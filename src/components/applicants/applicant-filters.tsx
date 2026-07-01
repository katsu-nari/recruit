"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { APPLICATION_STATUS_LABEL, APPLICATION_STATUS_ORDER } from "@/types/labels";
import type { Database } from "@/types/database";

type Site = Database["public"]["Tables"]["sites"]["Row"];
type Source = Database["public"]["Tables"]["sources"]["Row"];
type Profile = Database["public"]["Tables"]["profiles"]["Row"];

export function ApplicantFilters({
  sites,
  sources,
  profiles,
}: {
  sites: Site[];
  sources: Source[];
  profiles: Profile[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [advancedOpen, setAdvancedOpen] = useState(
    Boolean(
      searchParams.get("nameKana") ||
        searchParams.get("interviewFrom") ||
        searchParams.get("interviewTo") ||
        searchParams.get("interviewerId") ||
        searchParams.get("assigneeId") ||
        searchParams.get("desiredSiteId") ||
        searchParams.get("desiredJobType") ||
        searchParams.get("offerFrom") ||
        searchParams.get("offerTo") ||
        searchParams.get("hireFrom") ||
        searchParams.get("hireTo")
    )
  );

  function submit(form: HTMLFormElement) {
    const formData = new FormData(form);
    const params = new URLSearchParams();
    for (const [key, value] of formData.entries()) {
      if (typeof value === "string" && value.trim().length > 0) {
        params.set(key, value.trim());
      }
    }
    // 並び替えは維持
    const sort = searchParams.get("sort");
    const dir = searchParams.get("dir");
    if (sort) params.set("sort", sort);
    if (dir) params.set("dir", dir);
    router.push(`/applicants?${params.toString()}`);
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit(e.currentTarget);
      }}
      className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            name="q"
            defaultValue={searchParams.get("q") ?? ""}
            placeholder="氏名・電話番号・メールアドレスで検索"
            className="pl-9"
          />
        </div>
        <Select name="sourceId" defaultValue={searchParams.get("sourceId") ?? ""} className="sm:w-40">
          <option value="">応募媒体（全て）</option>
          {sources.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </Select>
        <Select name="status" defaultValue={searchParams.get("status") ?? ""} className="sm:w-40">
          <option value="">ステータス（全て）</option>
          {APPLICATION_STATUS_ORDER.map((s) => (
            <option key={s} value={s}>
              {APPLICATION_STATUS_LABEL[s]}
            </option>
          ))}
        </Select>
        <Button type="submit" variant="primary">
          検索
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() => setAdvancedOpen((v) => !v)}
          className="shrink-0"
        >
          <SlidersHorizontal className="h-4 w-4" />
          詳細検索
        </Button>
        {searchParams.toString().length > 0 && (
          <Button type="button" variant="ghost" onClick={() => router.push("/applicants")} className="shrink-0">
            <X className="h-4 w-4" />
            クリア
          </Button>
        )}
      </div>

      {advancedOpen && (
        <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Label htmlFor="nameKana">フリガナ</Label>
            <Input id="nameKana" name="nameKana" defaultValue={searchParams.get("nameKana") ?? ""} />
          </div>
          <div>
            <Label htmlFor="desiredSiteId">希望勤務地</Label>
            <Select id="desiredSiteId" name="desiredSiteId" defaultValue={searchParams.get("desiredSiteId") ?? ""}>
              <option value="">指定なし</option>
              {sites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="desiredJobType">希望職種</Label>
            <Input id="desiredJobType" name="desiredJobType" defaultValue={searchParams.get("desiredJobType") ?? ""} />
          </div>
          <div>
            <Label htmlFor="assigneeId">担当者</Label>
            <Select id="assigneeId" name="assigneeId" defaultValue={searchParams.get("assigneeId") ?? ""}>
              <option value="">指定なし</option>
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.full_name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="interviewerId">面接官</Label>
            <Select id="interviewerId" name="interviewerId" defaultValue={searchParams.get("interviewerId") ?? ""}>
              <option value="">指定なし</option>
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.full_name}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label htmlFor="appliedFrom">応募日（開始）</Label>
              <Input id="appliedFrom" type="date" name="appliedFrom" defaultValue={searchParams.get("appliedFrom") ?? ""} />
            </div>
            <div>
              <Label htmlFor="appliedTo">応募日（終了）</Label>
              <Input id="appliedTo" type="date" name="appliedTo" defaultValue={searchParams.get("appliedTo") ?? ""} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label htmlFor="interviewFrom">面接日（開始）</Label>
              <Input id="interviewFrom" type="date" name="interviewFrom" defaultValue={searchParams.get("interviewFrom") ?? ""} />
            </div>
            <div>
              <Label htmlFor="interviewTo">面接日（終了）</Label>
              <Input id="interviewTo" type="date" name="interviewTo" defaultValue={searchParams.get("interviewTo") ?? ""} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label htmlFor="offerFrom">内定日（開始）</Label>
              <Input id="offerFrom" type="date" name="offerFrom" defaultValue={searchParams.get("offerFrom") ?? ""} />
            </div>
            <div>
              <Label htmlFor="offerTo">内定日（終了）</Label>
              <Input id="offerTo" type="date" name="offerTo" defaultValue={searchParams.get("offerTo") ?? ""} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label htmlFor="hireFrom">入社日（開始）</Label>
              <Input id="hireFrom" type="date" name="hireFrom" defaultValue={searchParams.get("hireFrom") ?? ""} />
            </div>
            <div>
              <Label htmlFor="hireTo">入社日（終了）</Label>
              <Input id="hireTo" type="date" name="hireTo" defaultValue={searchParams.get("hireTo") ?? ""} />
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
