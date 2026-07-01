import type { Metadata } from "next";
import Link from "next/link";
import { Plus, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getSelectedSiteId } from "@/lib/site-filter";
import { listApplications } from "@/lib/services/applicants";
import { listActiveProfiles, listSites, listSources } from "@/lib/services/masters";
import { parseFilters, parsePage, parseSort, DEFAULT_PER_PAGE, type ApplicantsSearchParams } from "@/lib/applicants/query-params";
import { ApplicantFilters } from "@/components/applicants/applicant-filters";
import { ApplicantTable } from "@/components/applicants/applicant-table";
import { ApplicantPagination } from "@/components/applicants/applicant-pagination";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "応募者一覧 | 採用管理システム" };

export default async function ApplicantsPage({
  searchParams,
}: {
  searchParams: Promise<ApplicantsSearchParams>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  const siteId = await getSelectedSiteId();

  const filters = parseFilters(params);
  if (siteId) filters.siteId = siteId;
  const sort = parseSort(params);
  const page = parsePage(params);

  const [{ rows, total }, sites, sources, profiles] = await Promise.all([
    listApplications(supabase, filters, sort, { page, perPage: DEFAULT_PER_PAGE }),
    listSites(supabase),
    listSources(supabase),
    listActiveProfiles(supabase),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / DEFAULT_PER_PAGE));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">応募者一覧</h1>
          <p className="mt-1 text-sm text-slate-500">全 {total} 件</p>
        </div>
        <Link href="/applicants/new">
          <Button>
            <Plus className="h-4 w-4" />
            新規登録
          </Button>
        </Link>
      </div>

      <ApplicantFilters sites={sites} sources={sources} profiles={profiles} />

      {rows.length === 0 ? (
        <EmptyState
          icon={Users}
          title="該当する応募者がいません"
          description="検索条件を変更するか、新規登録してください。"
        />
      ) : (
        <>
          <ApplicantTable rows={rows} />
          <ApplicantPagination page={page} totalPages={totalPages} />
        </>
      )}
    </div>
  );
}
