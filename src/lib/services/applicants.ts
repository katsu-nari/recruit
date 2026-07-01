import type { SupabaseClient } from "@supabase/supabase-js";
import type { ApplicationStatus, Database } from "@/types/database";

type TypedClient = SupabaseClient<Database>;

export interface ApplicantListFilters {
  keyword?: string; // 氏名・電話番号・メールで検索
  nameKana?: string;
  sourceId?: string;
  siteId?: string;
  status?: ApplicationStatus;
  desiredSiteId?: string;
  desiredJobType?: string;
  assigneeId?: string;
  appliedDateFrom?: string;
  appliedDateTo?: string;
  interviewDateFrom?: string;
  interviewDateTo?: string;
  interviewerId?: string;
  offerDateFrom?: string;
  offerDateTo?: string;
  hireDateFrom?: string;
  hireDateTo?: string;
}

export interface ApplicantListSort {
  column: "applied_date" | "name" | "updated_at";
  direction: "asc" | "desc";
}

export interface ApplicantListPagination {
  page: number;
  perPage: number;
}

/**
 * 応募者一覧の検索・フィルタ・並び替え・ページネーション
 * v_application_list ビューを利用（RLSは呼び出し元セッションで評価）
 */
export async function listApplications(
  supabase: TypedClient,
  filters: ApplicantListFilters,
  sort: ApplicantListSort,
  pagination: ApplicantListPagination
) {
  let applicationIdsFromInterviews: string[] | null = null;

  // 面接日・面接官条件がある場合は先に interviews から対象の application_id を絞り込む
  if (filters.interviewDateFrom || filters.interviewDateTo || filters.interviewerId) {
    let q = supabase.from("v_interview_schedule").select("application_id");
    if (filters.interviewDateFrom) q = q.gte("scheduled_at", filters.interviewDateFrom);
    if (filters.interviewDateTo) q = q.lte("scheduled_at", filters.interviewDateTo);
    if (filters.interviewerId) q = q.contains("interviewer_ids", [filters.interviewerId]);
    const { data, error } = await q;
    if (error) throw error;
    applicationIdsFromInterviews = [...new Set((data ?? []).map((r) => r.application_id))];
    if (applicationIdsFromInterviews.length === 0) {
      return { rows: [], total: 0 };
    }
  }

  let query = supabase.from("v_application_list").select("*", { count: "exact" });

  if (filters.keyword) {
    const kw = filters.keyword.trim();
    query = query.or(`name.ilike.%${kw}%,phone.ilike.%${kw}%,email.ilike.%${kw}%`);
  }
  if (filters.nameKana) query = query.ilike("name_kana", `%${filters.nameKana}%`);
  if (filters.sourceId) query = query.eq("source_id", filters.sourceId);
  if (filters.siteId) query = query.eq("site_id", filters.siteId);
  if (filters.status) query = query.eq("status", filters.status);
  if (filters.desiredSiteId) query = query.eq("desired_site_id", filters.desiredSiteId);
  if (filters.desiredJobType) query = query.ilike("desired_job_type", `%${filters.desiredJobType}%`);
  if (filters.assigneeId) query = query.eq("assignee_id", filters.assigneeId);
  if (filters.appliedDateFrom) query = query.gte("applied_date", filters.appliedDateFrom);
  if (filters.appliedDateTo) query = query.lte("applied_date", filters.appliedDateTo);
  if (filters.offerDateFrom) query = query.gte("offer_date", filters.offerDateFrom);
  if (filters.offerDateTo) query = query.lte("offer_date", filters.offerDateTo);
  if (filters.hireDateFrom) query = query.gte("hire_date", filters.hireDateFrom);
  if (filters.hireDateTo) query = query.lte("hire_date", filters.hireDateTo);
  if (applicationIdsFromInterviews) query = query.in("id", applicationIdsFromInterviews);

  const sortColumn = sort.column === "name" ? "name" : sort.column;
  query = query.order(sortColumn, { ascending: sort.direction === "asc" });

  const from = (pagination.page - 1) * pagination.perPage;
  const to = from + pagination.perPage - 1;
  query = query.range(from, to);

  const { data, error, count } = await query;
  if (error) throw error;

  return { rows: data ?? [], total: count ?? 0 };
}

/** カンバン表示用: 除外ステータス(退職者アーカイブ等)なしで全件取得し、呼び出し側でステータス別にグルーピングする */
export async function listApplicationsForKanban(supabase: TypedClient, siteId: string | null) {
  let query = supabase.from("v_application_list").select("*").order("applied_date", { ascending: false });
  if (siteId) query = query.eq("site_id", siteId);
  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

/** 面接登録ダイアログの応募者選択肢（選考中のもののみ） */
export async function listActiveApplicantOptions(supabase: TypedClient) {
  const { data, error } = await supabase
    .from("v_application_list")
    .select("id, name, source_name, applied_date")
    .not("status", "in", "(hired,declined,rejected)")
    .order("applied_date", { ascending: false });
  if (error) throw error;
  return (data ?? []).map((row) => ({
    id: row.id,
    label: `${row.name}（${row.source_name} / ${row.applied_date}）`,
  }));
}

export async function getApplicationDetail(supabase: TypedClient, applicationId: string) {
  const { data, error } = await supabase
    .from("v_application_list")
    .select("*")
    .eq("id", applicationId)
    .single();
  if (error) throw error;
  return data;
}

/** 同一応募者(applicant_persons)の応募履歴（再応募含む）を時系列で取得 */
export async function getApplicantHistory(supabase: TypedClient, applicantPersonId: string) {
  const { data, error } = await supabase
    .from("v_application_list")
    .select("*")
    .eq("applicant_id", applicantPersonId)
    .order("applied_date", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export interface DuplicateCheckInput {
  name: string;
  phone?: string | null;
  email?: string | null;
  birthDate?: string | null;
}

export interface DuplicateCandidateResult {
  applicantId: string;
  matchReason: string;
  matchPriority: number;
  name: string;
  latestApplication: {
    id: string;
    sourceName: string;
    siteName: string;
    appliedDate: string;
    status: ApplicationStatus;
    desiredSiteName: string | null;
    assigneeName: string | null;
  } | null;
}

/** 重複チェック: メール > 電話番号 > 氏名+生年月日 > 氏名+電話番号 の優先順位で判定 */
export async function findDuplicateApplicants(
  supabase: TypedClient,
  input: DuplicateCheckInput
): Promise<DuplicateCandidateResult[]> {
  const { data, error } = await supabase.rpc("find_duplicate_applicants", {
    p_name: input.name,
    p_phone: input.phone || null,
    p_email: input.email || null,
    p_birth_date: input.birthDate || null,
  });
  if (error) throw error;
  if (!data || data.length === 0) return [];

  const applicantIds = data.map((d) => d.applicant_id);
  const { data: apps, error: appsError } = await supabase
    .from("v_application_list")
    .select("*")
    .in("applicant_id", applicantIds)
    .order("applied_date", { ascending: false });
  if (appsError) throw appsError;

  return data.map((d) => {
    const latest = apps?.find((a) => a.applicant_id === d.applicant_id) ?? null;
    return {
      applicantId: d.applicant_id,
      matchReason: d.match_reason,
      matchPriority: d.match_priority,
      name: latest?.name ?? "",
      latestApplication: latest
        ? {
            id: latest.id,
            sourceName: latest.source_name,
            siteName: latest.site_name,
            appliedDate: latest.applied_date,
            status: latest.status,
            desiredSiteName: latest.desired_site_name,
            assigneeName: latest.assignee_name,
          }
        : null,
    };
  });
}

export interface CreateApplicationInput {
  name: string;
  nameKana?: string | null;
  phone?: string | null;
  email?: string | null;
  birthDate?: string | null;
  sourceId: string;
  siteId: string;
  desiredSiteId?: string | null;
  desiredJobType?: string | null;
  appliedDate: string;
  assigneeId?: string | null;
  memo?: string | null;
  actorId: string;
  /** 既存の応募者(名寄せ対象)を明示的に指定する場合（重複ダイアログで「既存応募者として登録」を選んだ場合） */
  existingApplicantId?: string | null;
  /** 重複警告を確認済みで、あえて重複候補として記録しておきたい場合 */
  acknowledgedDuplicates?: { applicantId: string; matchReason: string }[];
}

export async function createApplication(supabase: TypedClient, input: CreateApplicationInput) {
  let applicantId = input.existingApplicantId ?? null;

  if (!applicantId) {
    const { data: person, error: personError } = await supabase
      .from("applicant_persons")
      .insert({
        name: input.name,
        name_kana: input.nameKana || null,
        phone: input.phone || null,
        email: input.email || null,
        birth_date: input.birthDate || null,
      })
      .select("id")
      .single();
    if (personError) throw personError;
    applicantId = person.id;
  }

  const { data: application, error: appError } = await supabase
    .from("applications")
    .insert({
      applicant_id: applicantId,
      site_id: input.siteId,
      source_id: input.sourceId,
      desired_site_id: input.desiredSiteId || null,
      desired_job_type: input.desiredJobType || null,
      applied_date: input.appliedDate,
      assignee_id: input.assigneeId || null,
      memo: input.memo || null,
      created_by: input.actorId,
      updated_by: input.actorId,
    })
    .select("id")
    .single();
  if (appError) throw appError;

  if (input.acknowledgedDuplicates && input.acknowledgedDuplicates.length > 0) {
    const rows = input.acknowledgedDuplicates.map((d) => ({
      application_id: application.id,
      matched_applicant_id: d.applicantId,
      match_reason: d.matchReason,
      status: "pending" as const,
    }));
    const { error: dupError } = await supabase.from("duplicate_candidates").insert(rows);
    if (dupError) throw dupError;
  }

  return { applicationId: application.id, applicantId };
}

export interface UpdateApplicationInput {
  name?: string;
  nameKana?: string | null;
  phone?: string | null;
  email?: string | null;
  birthDate?: string | null;
  sourceId?: string;
  siteId?: string;
  desiredSiteId?: string | null;
  desiredJobType?: string | null;
  appliedDate?: string;
  assigneeId?: string | null;
  memo?: string | null;
  status?: ApplicationStatus;
  declineReason?: string | null;
  rejectionReason?: string | null;
  offerDate?: string | null;
  hireDate?: string | null;
  actorId: string;
}

export async function updateApplication(
  supabase: TypedClient,
  applicationId: string,
  applicantId: string,
  input: UpdateApplicationInput
) {
  const personPatch: Database["public"]["Tables"]["applicant_persons"]["Update"] = {};
  if (input.name !== undefined) personPatch.name = input.name;
  if (input.nameKana !== undefined) personPatch.name_kana = input.nameKana || null;
  if (input.phone !== undefined) personPatch.phone = input.phone || null;
  if (input.email !== undefined) personPatch.email = input.email || null;
  if (input.birthDate !== undefined) personPatch.birth_date = input.birthDate || null;

  if (Object.keys(personPatch).length > 0) {
    const { error } = await supabase.from("applicant_persons").update(personPatch).eq("id", applicantId);
    if (error) throw error;
  }

  const appPatch: Database["public"]["Tables"]["applications"]["Update"] = { updated_by: input.actorId };
  if (input.sourceId !== undefined) appPatch.source_id = input.sourceId;
  if (input.siteId !== undefined) appPatch.site_id = input.siteId;
  if (input.desiredSiteId !== undefined) appPatch.desired_site_id = input.desiredSiteId || null;
  if (input.desiredJobType !== undefined) appPatch.desired_job_type = input.desiredJobType || null;
  if (input.appliedDate !== undefined) appPatch.applied_date = input.appliedDate;
  if (input.assigneeId !== undefined) appPatch.assignee_id = input.assigneeId || null;
  if (input.memo !== undefined) appPatch.memo = input.memo || null;
  if (input.status !== undefined) appPatch.status = input.status;
  if (input.declineReason !== undefined) appPatch.decline_reason = input.declineReason || null;
  if (input.rejectionReason !== undefined) appPatch.rejection_reason = input.rejectionReason || null;
  if (input.offerDate !== undefined) appPatch.offer_date = input.offerDate || null;
  if (input.hireDate !== undefined) appPatch.hire_date = input.hireDate || null;

  const { error } = await supabase.from("applications").update(appPatch).eq("id", applicationId);
  if (error) throw error;
}

export async function updateApplicationStatus(
  supabase: TypedClient,
  applicationId: string,
  status: ApplicationStatus,
  actorId: string
) {
  const patch: Database["public"]["Tables"]["applications"]["Update"] = {
    status,
    updated_by: actorId,
  };
  // ステータスに応じて日付項目を自動セット（未設定の場合のみ）
  if (status === "offer") {
    const { data } = await supabase.from("applications").select("offer_date").eq("id", applicationId).single();
    if (data && !data.offer_date) patch.offer_date = new Date().toISOString().slice(0, 10);
  }
  if (status === "hired") {
    const { data } = await supabase.from("applications").select("hire_date").eq("id", applicationId).single();
    if (data && !data.hire_date) patch.hire_date = new Date().toISOString().slice(0, 10);
  }

  const { error } = await supabase.from("applications").update(patch).eq("id", applicationId);
  if (error) throw error;
}

export async function deleteApplication(supabase: TypedClient, applicationId: string) {
  const { error } = await supabase.from("applications").delete().eq("id", applicationId);
  if (error) throw error;
}
