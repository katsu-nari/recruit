import { z } from "zod";

// 電話番号: 数字・ハイフンのみ、9〜13桁程度を許容
const phoneRegex = /^[0-9-]{9,15}$/;

export const applicantFormSchema = z
  .object({
    name: z.string().trim().min(1, "氏名を入力してください").max(100),
    name_kana: z
      .string()
      .trim()
      .max(100)
      .optional()
      .or(z.literal(""))
      .refine((v) => !v || /^[ァ-ヶーｦ-ﾟA-Za-z\s　]*$/.test(v), {
        message: "フリガナはカタカナで入力してください",
      }),
    phone: z
      .string()
      .trim()
      .optional()
      .or(z.literal(""))
      .refine((v) => !v || phoneRegex.test(v), { message: "電話番号の形式が正しくありません" }),
    email: z.string().trim().email("メールアドレスの形式が正しくありません").optional().or(z.literal("")),
    birth_date: z.string().optional().or(z.literal("")),
    source_id: z.string().uuid("応募媒体を選択してください"),
    site_id: z.string().uuid("拠点を選択してください"),
    desired_site_id: z.string().uuid().optional().or(z.literal("")),
    desired_job_type: z.string().trim().max(100).optional().or(z.literal("")),
    applied_date: z.string().min(1, "応募日を入力してください"),
    assignee_id: z.string().uuid().optional().or(z.literal("")),
    memo: z.string().max(2000).optional().or(z.literal("")),
  })
  .refine((data) => data.phone || data.email, {
    message: "電話番号またはメールアドレスのいずれかを入力してください",
    path: ["phone"],
  });

export type ApplicantFormValues = z.infer<typeof applicantFormSchema>;

export const applicantEditSchema = applicantFormSchema.and(
  z.object({
    status: z.enum([
      "applied",
      "screening",
      "interview_1",
      "interview_2",
      "interview_final",
      "offer",
      "hired",
      "declined",
      "rejected",
    ]),
    decline_reason: z.string().max(500).optional().or(z.literal("")),
    rejection_reason: z.string().max(500).optional().or(z.literal("")),
    offer_date: z.string().optional().or(z.literal("")),
    hire_date: z.string().optional().or(z.literal("")),
  })
);

export type ApplicantEditValues = z.infer<typeof applicantEditSchema>;
