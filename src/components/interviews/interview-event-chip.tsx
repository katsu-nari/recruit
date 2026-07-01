"use client";

import { formatTime } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { INTERVIEW_STATUS_COLOR } from "@/types/labels";
import type { Database } from "@/types/database";

type InterviewRow = Database["public"]["Views"]["v_interview_schedule"]["Row"];

export function InterviewEventChip({
  interview,
  onClick,
  compact,
}: {
  interview: InterviewRow;
  onClick: () => void;
  compact?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "block w-full truncate rounded-md border px-1.5 py-1 text-left text-[11px] font-medium hover:opacity-80",
        INTERVIEW_STATUS_COLOR[interview.status],
        "border-transparent",
        compact && "text-[10px]"
      )}
      title={`${formatTime(interview.scheduled_at)} ${interview.applicant_name}`}
    >
      {formatTime(interview.scheduled_at)} {interview.applicant_name}
    </button>
  );
}
