"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Building2 } from "lucide-react";
import { SITE_COOKIE_NAME } from "@/lib/site-filter-constants";
import type { Database } from "@/types/database";

export function SiteSelector({
  sites,
  selectedSiteId,
}: {
  sites: Database["public"]["Tables"]["sites"]["Row"][];
  selectedSiteId: string | null;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleChange(value: string) {
    document.cookie = `${SITE_COOKIE_NAME}=${value}; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`;
    startTransition(() => {
      router.refresh();
    });
  }

  return (
    <div className="relative flex items-center">
      <Building2 className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
      <select
        aria-label="拠点選択"
        value={selectedSiteId ?? "all"}
        onChange={(e) => handleChange(e.target.value)}
        disabled={isPending}
        className="h-9 w-40 appearance-none rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm font-medium text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60 sm:w-48"
      >
        <option value="all">全拠点</option>
        {sites.map((site) => (
          <option key={site.id} value={site.id}>
            {site.name}
          </option>
        ))}
      </select>
    </div>
  );
}
