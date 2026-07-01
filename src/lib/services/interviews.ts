import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, InterviewFormat, InterviewStatus, InterviewType } from "@/types/database";

type TypedClient = SupabaseClient<Database>;

export interface InterviewRangeFilter {
  from: string; // ISO date/time
  to: string;
  siteId?: string;
}

/** カレンダー・週次一覧表示用に期間内の面接を取得 */
export async function listInterviewsInRange(supabase: TypedClient, filter: InterviewRangeFilter) {
  let query = supabase
    .from("v_interview_schedule")
    .select("*")
    .gte("scheduled_at", filter.from)
    .lte("scheduled_at", filter.to)
    .order("scheduled_at", { ascending: true });

  if (filter.siteId) query = query.eq("site_id", filter.siteId);

  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function listInterviewsByApplication(supabase: TypedClient, applicationId: string) {
  const { data, error } = await supabase
    .from("v_interview_schedule")
    .select("*")
    .eq("application_id", applicationId)
    .order("scheduled_at", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export interface UpsertInterviewInput {
  applicationId: string;
  interviewType: InterviewType;
  scheduledAt: string; // ISO
  durationMinutes: number;
  format: InterviewFormat;
  location?: string | null;
  status: InterviewStatus;
  interviewerIds: string[];
  evaluation?: number | null;
  comment?: string | null;
  actorId: string;
}

export async function createInterview(supabase: TypedClient, input: UpsertInterviewInput) {
  const { data, error } = await supabase
    .from("interviews")
    .insert({
      application_id: input.applicationId,
      interview_type: input.interviewType,
      scheduled_at: input.scheduledAt,
      duration_minutes: input.durationMinutes,
      format: input.format,
      location: input.location || null,
      status: input.status,
      evaluation: input.evaluation ?? null,
      comment: input.comment || null,
      created_by: input.actorId,
      updated_by: input.actorId,
    })
    .select("id")
    .single();
  if (error) throw error;

  if (input.interviewerIds.length > 0) {
    const rows = input.interviewerIds.map((profileId) => ({ interview_id: data.id, profile_id: profileId }));
    const { error: interviewerError } = await supabase.from("interview_interviewers").insert(rows);
    if (interviewerError) throw interviewerError;
  }

  return data.id;
}

export async function updateInterview(
  supabase: TypedClient,
  interviewId: string,
  input: Omit<UpsertInterviewInput, "applicationId">
) {
  const { error } = await supabase
    .from("interviews")
    .update({
      interview_type: input.interviewType,
      scheduled_at: input.scheduledAt,
      duration_minutes: input.durationMinutes,
      format: input.format,
      location: input.location || null,
      status: input.status,
      evaluation: input.evaluation ?? null,
      comment: input.comment || null,
      updated_by: input.actorId,
    })
    .eq("id", interviewId);
  if (error) throw error;

  const { error: deleteError } = await supabase
    .from("interview_interviewers")
    .delete()
    .eq("interview_id", interviewId);
  if (deleteError) throw deleteError;

  if (input.interviewerIds.length > 0) {
    const rows = input.interviewerIds.map((profileId) => ({ interview_id: interviewId, profile_id: profileId }));
    const { error: insertError } = await supabase.from("interview_interviewers").insert(rows);
    if (insertError) throw insertError;
  }
}

/** 面接日時の変更のみを行う簡易API（カレンダーのドラッグ移動などで利用） */
export async function rescheduleInterview(
  supabase: TypedClient,
  interviewId: string,
  scheduledAt: string,
  actorId: string
) {
  const { error } = await supabase
    .from("interviews")
    .update({ scheduled_at: scheduledAt, status: "rescheduled", updated_by: actorId })
    .eq("id", interviewId);
  if (error) throw error;
}

export async function deleteInterview(supabase: TypedClient, interviewId: string) {
  const { error } = await supabase.from("interviews").delete().eq("id", interviewId);
  if (error) throw error;
}
