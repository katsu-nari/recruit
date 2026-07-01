import { formatDate, formatDateTime } from "@/lib/utils/format";
import type { Database } from "@/types/database";

type Row = Database["public"]["Views"]["v_application_list"]["Row"];

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs text-slate-400">{label}</p>
      <p className="mt-0.5 text-sm text-slate-800">{value || "-"}</p>
    </div>
  );
}

export function ApplicantInfoPanel({ application }: { application: Row }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <Field label="氏名" value={application.name} />
      <Field label="フリガナ" value={application.name_kana} />
      <Field label="生年月日" value={application.birth_date ? formatDate(application.birth_date) : null} />
      <Field label="電話番号" value={application.phone} />
      <Field label="メールアドレス" value={application.email} />
      <Field label="応募媒体" value={application.source_name} />
      <Field label="応募日" value={formatDate(application.applied_date)} />
      <Field label="拠点（募集拠点）" value={application.site_name} />
      <Field label="希望勤務地" value={application.desired_site_name} />
      <Field label="希望職種" value={application.desired_job_type} />
      <Field label="担当者" value={application.assignee_name} />
      <Field label="内定日" value={application.offer_date ? formatDate(application.offer_date) : null} />
      <Field label="入社日" value={application.hire_date ? formatDate(application.hire_date) : null} />
      <Field label="辞退理由" value={application.decline_reason} />
      <Field label="不採用理由" value={application.rejection_reason} />
      <Field label="作成日時" value={formatDateTime(application.created_at)} />
      <Field label="更新日時" value={formatDateTime(application.updated_at)} />
      {application.memo && (
        <div className="sm:col-span-2 lg:col-span-3">
          <p className="text-xs text-slate-400">メモ</p>
          <p className="mt-0.5 whitespace-pre-wrap text-sm text-slate-800">{application.memo}</p>
        </div>
      )}
    </div>
  );
}
