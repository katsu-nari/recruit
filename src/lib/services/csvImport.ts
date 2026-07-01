import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { findDuplicateApplicants } from "./applicants";

type TypedClient = SupabaseClient<Database>;

// システム側で受け付けるCSV取込項目。媒体ごとに列名をマッピングできる。
export const CSV_FIELD_KEYS = [
  "name",
  "name_kana",
  "phone",
  "email",
  "birth_date",
  "applied_date",
  "desired_job_type",
  "desired_site",
  "memo",
] as const;
export type CsvFieldKey = (typeof CSV_FIELD_KEYS)[number];

export const CSV_FIELD_LABEL: Record<CsvFieldKey, string> = {
  name: "氏名",
  name_kana: "フリガナ",
  phone: "電話番号",
  email: "メールアドレス",
  birth_date: "生年月日",
  applied_date: "応募日",
  desired_job_type: "希望職種",
  desired_site: "希望勤務地",
  memo: "備考",
};

export async function getImportMappings(supabase: TypedClient, sourceId: string) {
  const { data, error } = await supabase
    .from("csv_import_mappings")
    .select("*")
    .eq("source_id", sourceId)
    .order("field_key");
  if (error) throw error;
  return data ?? [];
}

export async function saveImportMappings(
  supabase: TypedClient,
  sourceId: string,
  mappings: { fieldKey: CsvFieldKey; csvColumnName: string; isRequired: boolean }[]
) {
  const rows = mappings
    .filter((m) => m.csvColumnName.trim().length > 0)
    .map((m) => ({
      source_id: sourceId,
      field_key: m.fieldKey,
      csv_column_name: m.csvColumnName.trim(),
      is_required: m.isRequired,
    }));
  const { error } = await supabase
    .from("csv_import_mappings")
    .upsert(rows, { onConflict: "source_id,field_key" });
  if (error) throw error;
}

export interface MappedImportRow {
  rowNumber: number;
  raw: Record<string, string>;
  mapped: Partial<Record<CsvFieldKey, string>>;
  duplicates: { applicantId: string; matchReason: string; name: string }[];
}

/** CSVの生データ（オブジェクト配列）を、現在のマッピング設定でシステム項目にマッピングし、重複チェックを行う */
export async function buildImportPreview(
  supabase: TypedClient,
  sourceId: string,
  csvRows: Record<string, string>[]
): Promise<MappedImportRow[]> {
  const mappings = await getImportMappings(supabase, sourceId);
  const columnByField = new Map(mappings.map((m) => [m.field_key as CsvFieldKey, m.csv_column_name]));

  const results: MappedImportRow[] = [];
  for (let i = 0; i < csvRows.length; i++) {
    const raw = csvRows[i];
    const mapped: Partial<Record<CsvFieldKey, string>> = {};
    for (const key of CSV_FIELD_KEYS) {
      const column = columnByField.get(key);
      if (column && raw[column] !== undefined) {
        mapped[key] = String(raw[column]).trim();
      }
    }

    let duplicates: MappedImportRow["duplicates"] = [];
    if (mapped.name) {
      const found = await findDuplicateApplicants(supabase, {
        name: mapped.name,
        phone: mapped.phone,
        email: mapped.email,
        birthDate: mapped.birth_date,
      });
      duplicates = found.map((f) => ({ applicantId: f.applicantId, matchReason: f.matchReason, name: f.name }));
    }

    results.push({ rowNumber: i + 1, raw, mapped, duplicates });
  }
  return results;
}

export type RowDecision = "create" | "skip" | "link_existing";

export interface RunImportInput {
  sourceId: string;
  siteId: string;
  fileName: string;
  actorId: string;
  rows: {
    rowNumber: number;
    raw: Record<string, string>;
    mapped: Partial<Record<CsvFieldKey, string>>;
    decision: RowDecision;
    linkApplicantId?: string;
  }[];
}

export async function runCsvImport(supabase: TypedClient, input: RunImportInput) {
  const { data: batch, error: batchError } = await supabase
    .from("csv_import_batches")
    .insert({
      source_id: input.sourceId,
      file_name: input.fileName,
      imported_by: input.actorId,
      status: "processing",
      total_rows: input.rows.length,
    })
    .select("id")
    .single();
  if (batchError) throw batchError;

  const { data: sites, error: sitesError } = await supabase.from("sites").select("id, name");
  if (sitesError) throw sitesError;
  const siteIdByName = new Map(sites.map((s) => [s.name, s.id]));

  let success = 0;
  let duplicate = 0;
  let errorCount = 0;

  for (const row of input.rows) {
    try {
      if (row.decision === "skip") {
        duplicate++;
        await supabase.from("csv_import_rows").insert({
          batch_id: batch.id,
          row_number: row.rowNumber,
          raw_data: row.raw,
          status: "duplicate",
        });
        continue;
      }

      if (!row.mapped.name || !row.mapped.applied_date) {
        errorCount++;
        await supabase.from("csv_import_rows").insert({
          batch_id: batch.id,
          row_number: row.rowNumber,
          raw_data: row.raw,
          status: "error",
          error_message: "氏名または応募日が未入力です",
        });
        continue;
      }

      let applicantId = row.decision === "link_existing" ? row.linkApplicantId ?? null : null;

      if (!applicantId) {
        const { data: person, error: personError } = await supabase
          .from("applicant_persons")
          .insert({
            name: row.mapped.name,
            name_kana: row.mapped.name_kana || null,
            phone: row.mapped.phone || null,
            email: row.mapped.email || null,
            birth_date: row.mapped.birth_date || null,
          })
          .select("id")
          .single();
        if (personError) throw personError;
        applicantId = person.id;
      }

      const desiredSiteId = row.mapped.desired_site ? siteIdByName.get(row.mapped.desired_site) ?? null : null;

      const { data: application, error: appError } = await supabase
        .from("applications")
        .insert({
          applicant_id: applicantId,
          site_id: input.siteId,
          source_id: input.sourceId,
          desired_site_id: desiredSiteId,
          desired_job_type: row.mapped.desired_job_type || null,
          applied_date: row.mapped.applied_date,
          memo: row.mapped.memo || null,
          created_by: input.actorId,
          updated_by: input.actorId,
        })
        .select("id")
        .single();
      if (appError) throw appError;

      success++;
      await supabase.from("csv_import_rows").insert({
        batch_id: batch.id,
        row_number: row.rowNumber,
        raw_data: row.raw,
        status: "success",
        applicant_id: applicantId,
        application_id: application.id,
      });
    } catch (e) {
      errorCount++;
      await supabase.from("csv_import_rows").insert({
        batch_id: batch.id,
        row_number: row.rowNumber,
        raw_data: row.raw,
        status: "error",
        error_message: e instanceof Error ? e.message : "不明なエラー",
      });
    }
  }

  await supabase
    .from("csv_import_batches")
    .update({
      status: "completed",
      success_rows: success,
      duplicate_rows: duplicate,
      error_rows: errorCount,
      completed_at: new Date().toISOString(),
    })
    .eq("id", batch.id);

  return { batchId: batch.id, success, duplicate, error: errorCount };
}

export async function listImportBatches(supabase: TypedClient) {
  const { data, error } = await supabase
    .from("csv_import_batches")
    .select("*, sources:source_id(name)")
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) throw error;
  return data ?? [];
}
