import type { Metadata } from "next";
import Link from "next/link";
import {
  Users,
  FileCheck,
  UserCheck,
  Award,
  UserPlus,
  UserMinus,
  CalendarClock,
  CalendarDays,
  Copy,
  ClipboardX,
  Hourglass,
  TrendingUp,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getSelectedSiteId } from "@/lib/site-filter";
import { getDashboardStats, getThisWeekInterviews, getTodayInterviews } from "@/lib/services/dashboard";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { SourceBreakdownChart, SiteBreakdownChart, MonthlyBreakdownChart } from "@/components/dashboard/charts";
import { UpcomingInterviewsList } from "@/components/dashboard/upcoming-interviews";
import { RateList, CountList } from "@/components/dashboard/rate-list";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { APPLICATION_STATUS_LABEL } from "@/types/labels";

export const metadata: Metadata = { title: "ダッシュボード | 採用管理システム" };

export default async function DashboardPage() {
  const supabase = await createClient();
  const siteId = await getSelectedSiteId();

  const [stats, todayInterviews, weekInterviews] = await Promise.all([
    getDashboardStats(supabase, siteId),
    getTodayInterviews(supabase, siteId),
    getThisWeekInterviews(supabase, siteId),
  ]);

  const statusCounts = stats.status_counts ?? {};

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">ダッシュボード</h1>
        <p className="mt-1 text-sm text-slate-500">採用状況をリアルタイムで確認できます。</p>
      </div>

      {/* 選考ステータス別件数 */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
        <KpiCard label={APPLICATION_STATUS_LABEL.applied} value={statusCounts.applied ?? 0} icon={Users} accent="slate" />
        <KpiCard
          label={APPLICATION_STATUS_LABEL.screening}
          value={statusCounts.screening ?? 0}
          icon={FileCheck}
          accent="blue"
        />
        <KpiCard
          label={APPLICATION_STATUS_LABEL.interview_1}
          value={statusCounts.interview_1 ?? 0}
          icon={UserCheck}
          accent="blue"
        />
        <KpiCard
          label={APPLICATION_STATUS_LABEL.interview_2}
          value={statusCounts.interview_2 ?? 0}
          icon={UserCheck}
          accent="violet"
        />
        <KpiCard
          label={APPLICATION_STATUS_LABEL.interview_final}
          value={statusCounts.interview_final ?? 0}
          icon={UserCheck}
          accent="violet"
        />
        <KpiCard label={APPLICATION_STATUS_LABEL.offer} value={statusCounts.offer ?? 0} icon={Award} accent="amber" />
        <KpiCard label={APPLICATION_STATUS_LABEL.hired} value={statusCounts.hired ?? 0} icon={UserPlus} accent="emerald" />
        <KpiCard label={APPLICATION_STATUS_LABEL.declined} value={statusCounts.declined ?? 0} icon={UserMinus} accent="rose" />
      </div>

      {/* 追加KPI */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-7">
        <KpiCard label="本日の面接件数" value={stats.interviews_today} icon={CalendarClock} accent="blue" />
        <KpiCard label="今週の面接件数" value={stats.interviews_this_week} icon={CalendarDays} accent="blue" />
        <KpiCard label="重複候補件数" value={stats.duplicate_candidates_count} icon={Copy} accent="rose" />
        <KpiCard label="未評価面接件数" value={stats.unevaluated_interviews_count} icon={ClipboardX} accent="amber" />
        <KpiCard label="内定承諾待ち件数" value={stats.offer_pending_count} icon={Hourglass} accent="amber" />
        <KpiCard
          label="応募→内定 平均日数"
          value={stats.avg_days_to_offer ?? "-"}
          suffix={stats.avg_days_to_offer ? "日" : undefined}
          icon={TrendingUp}
          accent="emerald"
        />
        <KpiCard
          label="応募→入社 平均日数"
          value={stats.avg_days_to_hire ?? "-"}
          suffix={stats.avg_days_to_hire ? "日" : undefined}
          icon={TrendingUp}
          accent="emerald"
        />
      </div>

      {/* グラフ */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>媒体別応募数</CardTitle>
          </CardHeader>
          <CardContent>
            <SourceBreakdownChart data={stats.source_breakdown} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>拠点別応募数</CardTitle>
          </CardHeader>
          <CardContent>
            <SiteBreakdownChart data={stats.site_breakdown} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>月別応募数（直近12ヶ月）</CardTitle>
          </CardHeader>
          <CardContent>
            <MonthlyBreakdownChart data={stats.monthly_breakdown} />
          </CardContent>
        </Card>
      </div>

      {/* 面接予定 */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex items-center justify-between">
            <CardTitle>本日の面接予定</CardTitle>
            <Link href="/interviews" className="text-xs font-medium text-blue-600 hover:underline">
              カレンダーを見る
            </Link>
          </CardHeader>
          <CardContent>
            <UpcomingInterviewsList interviews={todayInterviews} title="本日の面接予定" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex items-center justify-between">
            <CardTitle>今週の面接予定</CardTitle>
            <Link href="/interviews" className="text-xs font-medium text-blue-600 hover:underline">
              カレンダーを見る
            </Link>
          </CardHeader>
          <CardContent className="max-h-72 overflow-y-auto">
            <UpcomingInterviewsList interviews={weekInterviews} title="今週の面接予定" />
          </CardContent>
        </Card>
      </div>

      {stats.interviews_tomorrow.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>明日の面接予定</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {stats.interviews_tomorrow.map((iv) => (
              <Link
                key={iv.id}
                href={`/applicants/${iv.application_id}`}
                className="rounded-lg border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100"
              >
                {iv.applicant_name}（{new Date(iv.scheduled_at).toLocaleTimeString("ja-JP", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}）
              </Link>
            ))}
          </CardContent>
        </Card>
      )}

      {/* 採用率・担当者別実績 */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>媒体別採用率</CardTitle>
          </CardHeader>
          <CardContent>
            <RateList data={stats.source_hire_rate} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>拠点別採用率</CardTitle>
          </CardHeader>
          <CardContent>
            <RateList data={stats.site_hire_rate} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>担当者別採用人数</CardTitle>
          </CardHeader>
          <CardContent>
            <CountList data={stats.assignee_hired_counts} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
