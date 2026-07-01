import { z } from "zod";

// duration_minutes / evaluation はフォーム上では文字列として扱い、送信時に数値へ変換する
// （<select>要素は valueAsNumber を持たないため、z.coerce ではなく明示変換で扱う）
export const interviewFormSchema = z.object({
  interview_type: z.enum(["first", "second", "final"], {
    message: "面接種別を選択してください",
  }),
  scheduled_date: z.string().min(1, "面接日を入力してください"),
  scheduled_time: z.string().min(1, "面接時間を入力してください"),
  duration_minutes: z
    .string()
    .min(1, "所要時間を入力してください")
    .refine((v) => {
      const n = Number(v);
      return Number.isInteger(n) && n >= 5 && n <= 480;
    }, "所要時間は5〜480分で入力してください"),
  format: z.enum(["onsite", "online"]),
  location: z.string().max(200).optional().or(z.literal("")),
  status: z.enum(["not_done", "done", "rescheduled", "cancelled"]),
  interviewer_ids: z.array(z.string().uuid()).min(1, "面接官を1名以上選択してください"),
  evaluation: z.string().optional().or(z.literal("")),
  comment: z.string().max(2000).optional().or(z.literal("")),
});

export type InterviewFormValues = z.infer<typeof interviewFormSchema>;
