import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { listActiveProfiles, listSites, listSources } from "@/lib/services/masters";
import { ApplicantCreateForm } from "@/components/applicants/applicant-create-form";

export const metadata: Metadata = { title: "応募者新規登録 | 採用管理システム" };

export default async function NewApplicantPage() {
  const supabase = await createClient();
  const [sites, sources, profiles] = await Promise.all([
    listSites(supabase),
    listSources(supabase),
    listActiveProfiles(supabase),
  ]);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div>
        <h1 className="text-xl font-bold text-slate-900">応募者新規登録</h1>
        <p className="mt-1 text-sm text-slate-500">応募者情報を入力してください。登録前に重複チェックを行います。</p>
      </div>
      <ApplicantCreateForm sites={sites} sources={sources} profiles={profiles} />
    </div>
  );
}
