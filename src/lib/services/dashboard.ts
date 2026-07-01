import type { SupabaseClient } from "@supabase/supabase-js";
import type { DashboardStats, Database } from "@/types/database";

type TypedClient = SupabaseClient<Database>;

export async function getDashboardStats(supabase: TypedClient, siteId: string | null): Promise<DashboardStats> {
  const { data, error } = await supabase.rpc("get_dashboard_stats", { p_site_id: siteId });
  if (error) throw error;
  return data as unknown as DashboardStats;
}

export async function getTodayInterviews(supabase: TypedClient, siteId: string | null) {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date();
  todayEnd.setHours(23, 59, 59, 999);

  let query = supabase
    .from("v_interview_schedule")
    .select("*")
    .gte("scheduled_at", todayStart.toISOString())
    .lte("scheduled_at", todayEnd.toISOString())
    .neq("status", "cancelled")
    .order("scheduled_at", { ascending: true });

  if (siteId) query = query.eq("site_id", siteId);

  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function getThisWeekInterviews(supabase: TypedClient, siteId: string | null) {
  const now = new Date();
  const day = now.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() + diffToMonday);
  weekStart.setHours(0, 0, 0, 0);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);
  weekEnd.setHours(23, 59, 59, 999);

  let query = supabase
    .from("v_interview_schedule")
    .select("*")
    .gte("scheduled_at", weekStart.toISOString())
    .lte("scheduled_at", weekEnd.toISOString())
    .neq("status", "cancelled")
    .order("scheduled_at", { ascending: true });

  if (siteId) query = query.eq("site_id", siteId);

  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}
