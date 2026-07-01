import type { Metadata } from "next";
import { addDays } from "date-fns";
import { createClient } from "@/lib/supabase/server";
import { getSelectedSiteId } from "@/lib/site-filter";
import { listActiveApplicantOptions } from "@/lib/services/applicants";
import { listActiveProfiles } from "@/lib/services/masters";
import { listInterviewsInRange } from "@/lib/services/interviews";
import { parseView, parseDate, getRangeForView } from "@/lib/calendar/range";
import { InterviewCalendar } from "@/components/interviews/interview-calendar";
import { UpcomingInterviewsList } from "@/components/dashboard/upcoming-interviews";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "面接カレンダー | 採用管理システム" };

export default async function InterviewsPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; date?: string }>;
}) {
  const params = await searchParams;
  const view = parseView(params.view);
  const date = parseDate(params.date);
  const { from, to } = getRangeForView(view, date);

  const supabase = await createClient();
  const siteId = await getSelectedSiteId();

  const [interviews, upcoming, profiles, applicantOptions] = await Promise.all([
    listInterviewsInRange(supabase, { from: from.toISOString(), to: to.toISOString(), siteId: siteId ?? undefined }),
    listInterviewsInRange(supabase, {
      from: new Date().toISOString(),
      to: addDays(new Date(), 14).toISOString(),
      siteId: siteId ?? undefined,
    }),
    listActiveProfiles(supabase),
    listActiveApplicantOptions(supabase),
  ]);

  const nearUpcoming = upcoming.filter((iv) => iv.status !== "cancelled").slice(0, 8);

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_300px]">
      <div className="space-y-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">面接カレンダー</h1>
          <p className="mt-1 text-sm text-slate-500">月表示・週表示・日表示に対応しています。</p>
        </div>
        <InterviewCalendar view={view} date={date} interviews={interviews} profiles={profiles} applicantOptions={applicantOptions} />
      </div>
      <div>
        <Card>
          <CardHeader>
            <CardTitle>面接日が近い応募者</CardTitle>
          </CardHeader>
          <CardContent>
            <UpcomingInterviewsList interviews={nearUpcoming} title="面接日が近い応募者" />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
