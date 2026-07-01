// ============================================================================
// Supabase データベース型定義
// supabase/migrations 配下のスキーマと対応する。
// 本来は `supabase gen types typescript` で自動生成するが、本プロジェクトでは
// リモートプロジェクト未接続のため手動定義している。スキーマ変更時は
// このファイルも合わせて更新すること。
// ============================================================================

export type UserRole = "admin" | "user";

export type ApplicationStatus =
  | "applied"
  | "screening"
  | "interview_1"
  | "interview_2"
  | "interview_final"
  | "offer"
  | "hired"
  | "declined"
  | "rejected";

export type InterviewType = "first" | "second" | "final";
export type InterviewFormat = "onsite" | "online";
export type InterviewStatus = "not_done" | "done" | "rescheduled" | "cancelled";
export type AttachmentType = "resume" | "resume_cv";
export type DuplicateCandidateStatus = "pending" | "confirmed_duplicate" | "confirmed_different";
export type ImportRowStatus = "success" | "duplicate" | "error";
export type ImportBatchStatus = "pending" | "processing" | "completed" | "failed";
export type NotificationChannel = "email" | "teams";
export type NotificationStatus = "pending" | "sent" | "failed";

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string;
          role: UserRole;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name: string;
          role?: UserRole;
          is_active?: boolean;
        };
        Update: Partial<{
          email: string;
          full_name: string;
          role: UserRole;
          is_active: boolean;
        }>;
        Relationships: [];
      };
      sites: {
        Row: {
          id: string;
          code: string;
          name: string;
          sort_order: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["sites"]["Row"]> & { code: string; name: string };
        Update: Partial<Database["public"]["Tables"]["sites"]["Row"]>;
        Relationships: [];
      };
      sources: {
        Row: {
          id: string;
          code: string;
          name: string;
          is_active: boolean;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["sources"]["Row"]> & { code: string; name: string };
        Update: Partial<Database["public"]["Tables"]["sources"]["Row"]>;
        Relationships: [];
      };
      applicant_persons: {
        Row: {
          id: string;
          name: string;
          name_kana: string | null;
          phone: string | null;
          email: string | null;
          birth_date: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["applicant_persons"]["Row"]> & { name: string };
        Update: Partial<Database["public"]["Tables"]["applicant_persons"]["Row"]>;
        Relationships: [];
      };
      applications: {
        Row: {
          id: string;
          applicant_id: string;
          site_id: string;
          source_id: string;
          desired_site_id: string | null;
          desired_job_type: string | null;
          applied_date: string;
          status: ApplicationStatus;
          decline_reason: string | null;
          rejection_reason: string | null;
          offer_date: string | null;
          hire_date: string | null;
          assignee_id: string | null;
          memo: string | null;
          created_by: string | null;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["applications"]["Row"]> & {
          applicant_id: string;
          site_id: string;
          source_id: string;
        };
        Update: Partial<Database["public"]["Tables"]["applications"]["Row"]>;
        Relationships: [];
      };
      attachments: {
        Row: {
          id: string;
          application_id: string;
          file_type: AttachmentType;
          file_path: string;
          file_name: string;
          file_size: number | null;
          uploaded_by: string | null;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["attachments"]["Row"]> & {
          application_id: string;
          file_type: AttachmentType;
          file_path: string;
          file_name: string;
        };
        Update: Partial<Database["public"]["Tables"]["attachments"]["Row"]>;
        Relationships: [];
      };
      interviews: {
        Row: {
          id: string;
          application_id: string;
          interview_type: InterviewType;
          scheduled_at: string;
          duration_minutes: number;
          format: InterviewFormat;
          location: string | null;
          status: InterviewStatus;
          evaluation: number | null;
          comment: string | null;
          created_by: string | null;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["interviews"]["Row"]> & {
          application_id: string;
          interview_type: InterviewType;
          scheduled_at: string;
        };
        Update: Partial<Database["public"]["Tables"]["interviews"]["Row"]>;
        Relationships: [];
      };
      interview_interviewers: {
        Row: { interview_id: string; profile_id: string };
        Insert: { interview_id: string; profile_id: string };
        Update: Partial<{ interview_id: string; profile_id: string }>;
        Relationships: [];
      };
      duplicate_candidates: {
        Row: {
          id: string;
          application_id: string;
          matched_applicant_id: string;
          matched_application_id: string | null;
          match_reason: string;
          status: DuplicateCandidateStatus;
          created_at: string;
          resolved_at: string | null;
          resolved_by: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["duplicate_candidates"]["Row"]> & {
          application_id: string;
          matched_applicant_id: string;
          match_reason: string;
        };
        Update: Partial<Database["public"]["Tables"]["duplicate_candidates"]["Row"]>;
        Relationships: [];
      };
      audit_logs: {
        Row: {
          id: string;
          actor_id: string | null;
          actor_name: string | null;
          action: string;
          target_table: string;
          target_id: string | null;
          target_label: string | null;
          field_name: string | null;
          old_value: string | null;
          new_value: string | null;
          created_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      csv_import_mappings: {
        Row: {
          id: string;
          source_id: string;
          field_key: string;
          csv_column_name: string;
          is_required: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["csv_import_mappings"]["Row"]> & {
          source_id: string;
          field_key: string;
          csv_column_name: string;
        };
        Update: Partial<Database["public"]["Tables"]["csv_import_mappings"]["Row"]>;
        Relationships: [];
      };
      csv_import_batches: {
        Row: {
          id: string;
          source_id: string;
          file_name: string;
          imported_by: string | null;
          status: ImportBatchStatus;
          total_rows: number;
          success_rows: number;
          duplicate_rows: number;
          error_rows: number;
          created_at: string;
          completed_at: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["csv_import_batches"]["Row"]> & {
          source_id: string;
          file_name: string;
        };
        Update: Partial<Database["public"]["Tables"]["csv_import_batches"]["Row"]>;
        Relationships: [];
      };
      csv_import_rows: {
        Row: {
          id: string;
          batch_id: string;
          row_number: number;
          raw_data: Record<string, unknown>;
          status: ImportRowStatus;
          error_message: string | null;
          applicant_id: string | null;
          application_id: string | null;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["csv_import_rows"]["Row"]> & {
          batch_id: string;
          row_number: number;
          raw_data: Record<string, unknown>;
          status: ImportRowStatus;
        };
        Update: Partial<Database["public"]["Tables"]["csv_import_rows"]["Row"]>;
        Relationships: [];
      };
      notifications: {
        Row: {
          id: string;
          type: string;
          channel: NotificationChannel;
          recipient_id: string | null;
          subject: string | null;
          body: string | null;
          payload: Record<string, unknown> | null;
          status: NotificationStatus;
          related_table: string | null;
          related_id: string | null;
          created_at: string;
          sent_at: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["notifications"]["Row"]> & { type: string };
        Update: Partial<Database["public"]["Tables"]["notifications"]["Row"]>;
        Relationships: [];
      };
    };
    Views: {
      v_application_list: {
        Row: {
          id: string;
          applicant_id: string;
          name: string;
          name_kana: string | null;
          phone: string | null;
          email: string | null;
          birth_date: string | null;
          site_id: string;
          site_name: string;
          source_id: string;
          source_name: string;
          desired_site_id: string | null;
          desired_site_name: string | null;
          desired_job_type: string | null;
          applied_date: string;
          status: ApplicationStatus;
          decline_reason: string | null;
          rejection_reason: string | null;
          offer_date: string | null;
          hire_date: string | null;
          assignee_id: string | null;
          assignee_name: string | null;
          memo: string | null;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
        };
        Relationships: [];
      };
      v_interview_schedule: {
        Row: {
          id: string;
          application_id: string;
          applicant_name: string;
          site_id: string;
          site_name: string;
          application_status: ApplicationStatus;
          interview_type: InterviewType;
          scheduled_at: string;
          duration_minutes: number;
          format: InterviewFormat;
          location: string | null;
          status: InterviewStatus;
          evaluation: number | null;
          comment: string | null;
          interviewer_names: string[];
          interviewer_ids: string[];
          created_at: string;
          updated_at: string;
        };
        Relationships: [];
      };
    };
    Functions: {
      get_dashboard_stats: {
        Args: { p_site_id: string | null };
        Returns: DashboardStats;
      };
      find_duplicate_applicants: {
        Args: {
          p_name: string;
          p_phone?: string | null;
          p_email?: string | null;
          p_birth_date?: string | null;
        };
        Returns: { applicant_id: string; match_reason: string; match_priority: number }[];
      };
      is_admin: { Args: Record<string, never>; Returns: boolean };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

export interface DashboardStats {
  status_counts: Partial<Record<ApplicationStatus, number>>;
  source_breakdown: { name: string; count: number }[];
  site_breakdown: { name: string; count: number }[];
  monthly_breakdown: { month: string; count: number }[];
  interviews_today: number;
  interviews_this_week: number;
  interviews_tomorrow: {
    id: string;
    applicant_name: string;
    scheduled_at: string;
    interview_type: InterviewType;
    application_id: string;
  }[];
  duplicate_candidates_count: number;
  unevaluated_interviews_count: number;
  offer_pending_count: number;
  source_hire_rate: { name: string; total: number; hired: number; rate: number }[];
  site_hire_rate: { name: string; total: number; hired: number; rate: number }[];
  assignee_hired_counts: { name: string; count: number }[];
  avg_days_to_offer: number | null;
  avg_days_to_hire: number | null;
}
