import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getApplicationDetail } from "@/lib/services/applicants";
import { listActiveProfiles, listSites, listSources } from "@/lib/services/masters";
import { ApplicantEditForm } from "@/components/applicants/applicant-edit-form";

export const metadata: Metadata = { title: "応募者編集 | 採用管理システム" };

export default async function EditApplicantPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  let application;
  try {
    application = await getApplicationDetail(supabase, id);
  } catch {
    notFound();
  }
  if (!application) notFound();

  const [sites, sources, profiles] = await Promise.all([
    listSites(supabase),
    listSources(supabase),
    listActiveProfiles(supabase),
  ]);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div>
        <h1 className="text-xl font-bold text-slate-900">応募者編集</h1>
        <p className="mt-1 text-sm text-slate-500">{application.name} さんの情報を編集します。</p>
      </div>
      <ApplicantEditForm application={application} sites={sites} sources={sources} profiles={profiles} />
    </div>
  );
}
