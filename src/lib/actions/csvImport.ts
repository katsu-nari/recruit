"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth/current-user";
import {
  buildImportPreview,
  runCsvImport,
  saveImportMappings,
  type CsvFieldKey,
  type MappedImportRow,
  type RowDecision,
} from "@/lib/services/csvImport";
import type { ActionResult } from "./auth";

export async function saveImportMappingsAction(
  sourceId: string,
  mappings: { fieldKey: CsvFieldKey; csvColumnName: string; isRequired: boolean }[]
): Promise<ActionResult> {
  const user = await requireUser();
  if (user.role !== "admin") {
    return { ok: false, error: "マッピング設定の変更には管理者権限が必要です" };
  }
  const supabase = await createClient();
  try {
    await saveImportMappings(supabase, sourceId, mappings);
    revalidatePath("/import");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "保存に失敗しました" };
  }
}

export async function buildImportPreviewAction(
  sourceId: string,
  csvRows: Record<string, string>[]
): Promise<{ ok: true; rows: MappedImportRow[] } | { ok: false; error: string }> {
  await requireUser();
  const supabase = await createClient();
  try {
    const rows = await buildImportPreview(supabase, sourceId, csvRows);
    return { ok: true, rows };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "プレビュー生成に失敗しました" };
  }
}

export async function runCsvImportAction(input: {
  sourceId: string;
  siteId: string;
  fileName: string;
  rows: {
    rowNumber: number;
    raw: Record<string, string>;
    mapped: Partial<Record<CsvFieldKey, string>>;
    decision: RowDecision;
    linkApplicantId?: string;
  }[];
}): Promise<
  { ok: true; result: { success: number; duplicate: number; error: number } } | { ok: false; error: string }
> {
  const user = await requireUser();
  const supabase = await createClient();
  try {
    const result = await runCsvImport(supabase, { ...input, actorId: user.id });
    revalidatePath("/applicants");
    revalidatePath("/import");
    revalidatePath("/dashboard");
    return { ok: true, result };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "取込に失敗しました" };
  }
}
