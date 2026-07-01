import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

type TypedClient = SupabaseClient<Database>;

export async function listSites(supabase: TypedClient) {
  const { data, error } = await supabase.from("sites").select("*").order("sort_order");
  if (error) throw error;
  return data ?? [];
}

export async function listSources(supabase: TypedClient) {
  const { data, error } = await supabase.from("sources").select("*").order("sort_order");
  if (error) throw error;
  return data ?? [];
}

export async function createSource(supabase: TypedClient, name: string, code: string) {
  const { error } = await supabase.from("sources").insert({ name, code, sort_order: 999 });
  if (error) throw error;
}

export async function listActiveProfiles(supabase: TypedClient) {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("is_active", true)
    .order("full_name");
  if (error) throw error;
  return data ?? [];
}
