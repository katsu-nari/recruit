import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getApplicantHistory, getApplicationDetail } from "@/lib/services/applicants";
import { listAttachments } from "@/lib/services/attachments";
import { listInterviewsByApplication } from "@/lib/services/interviews";
import { listAuditLogsForTarget } from "@/lib/services/auditLogs";
import { listActiveProfiles } from "@/lib/services/masters";
import { ApplicantDetailHeader } from "@/components/applicants/applicant-detail-header";
import { ApplicantInfoPanel } from "@/components/applicants/applicant-info-panel";
import { AttachmentsPanel } from "@/components/applicants/attachments-panel";
import { InterviewTimeline } from "@/components/interviews/interview-timeline";
import { ApplicationHistoryPanel } from "@/components/applicants/application-history-panel";
import { AuditLogPanel } from "@/components/applicants/audit-log-panel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const metadata: Metadata = { title: "応募者詳細 | 採用管理システム" };

export default async function ApplicantDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const user = await getCurrentUser();

  let application;
  try {
    application = await getApplicationDetail(supabase, id);
  } catch {
    notFound();
  }
  if (!application) notFound();

  const [history, attachments, interviews, auditLogs, profiles] = await Promise.all([
    getApplicantHistory(supabase, application.applicant_id),
    listAttachments(supabase, id),
    listInterviewsByApplication(supabase, id),
    listAuditLogsForTarget(supabase, "applications", id),
    listActiveProfiles(supabase),
  ]);

  return (
    <div className="space-y-6">
      <ApplicantDetailHeader
        applicationId={id}
        name={application.name}
        status={application.status}
        isAdmin={user?.role === "admin"}
      />

      <Tabs defaultValue="info">
        <TabsList>
          <TabsTrigger value="info">基本情報</TabsTrigger>
          <TabsTrigger value="attachments">添付ファイル</TabsTrigger>
          <TabsTrigger value="interviews">面接履歴</TabsTrigger>
          <TabsTrigger value="history">応募履歴</TabsTrigger>
          <TabsTrigger value="audit">操作履歴</TabsTrigger>
        </TabsList>

        <TabsContent value="info">
          <ApplicantInfoPanel application={application} />
        </TabsContent>
        <TabsContent value="attachments">
          <AttachmentsPanel applicationId={id} initialAttachments={attachments} />
        </TabsContent>
        <TabsContent value="interviews">
          <InterviewTimeline applicationId={id} interviews={interviews} profiles={profiles} />
        </TabsContent>
        <TabsContent value="history">
          <ApplicationHistoryPanel history={history} currentId={id} />
        </TabsContent>
        <TabsContent value="audit">
          <AuditLogPanel logs={auditLogs} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
