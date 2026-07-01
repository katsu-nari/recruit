import Link from "next/link";
import { CalendarClock } from "lucide-react";
import { formatDateTime } from "@/lib/utils/format";
import { INTERVIEW_TYPE_LABEL, INTERVIEW_STATUS_COLOR, INTERVIEW_STATUS_LABEL } from "@/types/labels";
import type { Database } from "@/types/database";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";

type InterviewRow = Database["public"]["Views"]["v_interview_schedule"]["Row"];

export function UpcomingInterviewsList({ interviews, title }: { interviews: InterviewRow[]; title: string }) {
  if (interviews.length === 0) {
    return <EmptyState icon={CalendarClock} title="予定されている面接はありません" />;
  }

  return (
    <div className="divide-y divide-slate-100" aria-label={title}>
      {interviews.map((interview) => (
        <Link
          key={interview.id}
          href={`/applicants/${interview.application_id}`}
          className="flex items-center justify-between gap-3 py-3 hover:bg-slate-50"
        >
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-slate-800">{interview.applicant_name}</p>
            <p className="text-xs text-slate-400">
              {formatDateTime(interview.scheduled_at)} ・ {interview.site_name} ・{" "}
              {INTERVIEW_TYPE_LABEL[interview.interview_type]}
            </p>
          </div>
          <Badge className={INTERVIEW_STATUS_COLOR[interview.status]}>{INTERVIEW_STATUS_LABEL[interview.status]}</Badge>
        </Link>
      ))}
    </div>
  );
}
