import { z } from "zod";

export const interviewFormSchema = z.object({
  interview_type: z.enum(["first", "second", "final"], {
    message: "面接種別を選択してください",
  }),
  scheduled_date: z.string().min(1, "面接日を入力してください"),
  scheduled_time: z.string().min(1, "面接時間を入力してください"),
  duration_minutes: z.coerce.number().int().min(5).max(480),
  format: z.enum(["onsite", "online"]),
  location: z.string().max(200).optional().or(z.literal("")),
  status: z.enum(["not_done", "done", "rescheduled", "cancelled"]),
  interviewer_ids: z.array(z.string().uuid()).min(1, "面接官を1名以上選択してください"),
  evaluation: z.coerce.number().int().min(1).max(5).optional().nullable(),
  comment: z.string().max(2000).optional().or(z.literal("")),
});

export type InterviewFormValues = z.infer<typeof interviewFormSchema>;
