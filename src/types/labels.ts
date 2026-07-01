// ============================================================================
// 画面表示用の日本語ラベル定義（マスタ的な定数）
// ============================================================================
import type {
  ApplicationStatus,
  AttachmentType,
  DuplicateCandidateStatus,
  ImportBatchStatus,
  ImportRowStatus,
  InterviewFormat,
  InterviewStatus,
  InterviewType,
  UserRole,
} from "./database";

// カンバンの表示順 = 採用フローの順序
export const APPLICATION_STATUS_ORDER: ApplicationStatus[] = [
  "applied",
  "screening",
  "interview_1",
  "interview_2",
  "interview_final",
  "offer",
  "hired",
  "declined",
  "rejected",
];

export const APPLICATION_STATUS_LABEL: Record<ApplicationStatus, string> = {
  applied: "応募",
  screening: "書類選考",
  interview_1: "一次面接",
  interview_2: "二次面接",
  interview_final: "最終面接",
  offer: "内定",
  hired: "入社",
  declined: "辞退",
  rejected: "不採用",
};

// カンバンカラムの配色（Tailwindクラス）
export const APPLICATION_STATUS_COLOR: Record<ApplicationStatus, string> = {
  applied: "bg-slate-100 text-slate-700 border-slate-300",
  screening: "bg-sky-100 text-sky-700 border-sky-300",
  interview_1: "bg-blue-100 text-blue-700 border-blue-300",
  interview_2: "bg-indigo-100 text-indigo-700 border-indigo-300",
  interview_final: "bg-violet-100 text-violet-700 border-violet-300",
  offer: "bg-amber-100 text-amber-700 border-amber-300",
  hired: "bg-emerald-100 text-emerald-700 border-emerald-300",
  declined: "bg-neutral-200 text-neutral-600 border-neutral-300",
  rejected: "bg-rose-100 text-rose-700 border-rose-300",
};

export const USER_ROLE_LABEL: Record<UserRole, string> = {
  admin: "システム管理者",
  user: "一般ユーザー",
};

export const INTERVIEW_TYPE_LABEL: Record<InterviewType, string> = {
  first: "一次面接",
  second: "二次面接",
  final: "最終面接",
};

export const INTERVIEW_FORMAT_LABEL: Record<InterviewFormat, string> = {
  onsite: "対面",
  online: "Web",
};

export const INTERVIEW_STATUS_LABEL: Record<InterviewStatus, string> = {
  not_done: "未実施",
  done: "実施済",
  rescheduled: "日程変更",
  cancelled: "キャンセル",
};

export const INTERVIEW_STATUS_COLOR: Record<InterviewStatus, string> = {
  not_done: "bg-slate-100 text-slate-700",
  done: "bg-emerald-100 text-emerald-700",
  rescheduled: "bg-amber-100 text-amber-700",
  cancelled: "bg-rose-100 text-rose-700",
};

export const ATTACHMENT_TYPE_LABEL: Record<AttachmentType, string> = {
  resume: "履歴書",
  resume_cv: "職務経歴書",
};

export const DUPLICATE_MATCH_REASON_LABEL: Record<string, string> = {
  email: "メールアドレス一致",
  phone: "電話番号一致",
  name_birth_date: "氏名+生年月日一致",
  name_phone: "氏名+電話番号一致",
};

export const DUPLICATE_STATUS_LABEL: Record<DuplicateCandidateStatus, string> = {
  pending: "未確認",
  confirmed_duplicate: "重複確定",
  confirmed_different: "別人と確認済み",
};

export const IMPORT_ROW_STATUS_LABEL: Record<ImportRowStatus, string> = {
  success: "成功",
  duplicate: "重複",
  error: "エラー",
};

export const IMPORT_BATCH_STATUS_LABEL: Record<ImportBatchStatus, string> = {
  pending: "待機中",
  processing: "処理中",
  completed: "完了",
  failed: "エラー",
};

export const AUDIT_ACTION_LABEL: Record<string, string> = {
  create: "登録",
  update: "更新",
  status_change: "ステータス変更",
  role_change: "権限変更",
  reschedule: "日程変更",
  delete: "削除",
};

export const AUDIT_FIELD_LABEL: Record<string, string> = {
  status: "ステータス",
  assignee_id: "担当者",
  memo: "メモ",
  desired_job_type: "希望職種",
  desired_site_id: "希望勤務地",
  decline_reason: "辞退理由",
  rejection_reason: "不採用理由",
  offer_date: "内定日",
  hire_date: "入社日",
  scheduled_at: "面接日時",
  evaluation: "評価",
  phone: "電話番号",
  email: "メールアドレス",
  name: "氏名",
  role: "権限",
  is_active: "有効/無効",
};
