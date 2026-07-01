"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Papa from "papaparse";
import { toast } from "sonner";
import { UploadCloud, AlertTriangle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { buildImportPreviewAction, runCsvImportAction } from "@/lib/actions/csvImport";
import { CSV_FIELD_KEYS, CSV_FIELD_LABEL, type CsvFieldKey, type MappedImportRow, type RowDecision } from "@/lib/services/csvImport";
import { DUPLICATE_MATCH_REASON_LABEL } from "@/types/labels";
import type { Database } from "@/types/database";

type Site = Database["public"]["Tables"]["sites"]["Row"];
type Source = Database["public"]["Tables"]["sources"]["Row"];

interface RowState extends MappedImportRow {
  decision: RowDecision;
}

export function CsvImportWizard({ sites, sources }: { sites: Site[]; sources: Source[] }) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [sourceId, setSourceId] = useState(sources[0]?.id ?? "");
  const [siteId, setSiteId] = useState(sites[0]?.id ?? "");
  const [fileName, setFileName] = useState<string | null>(null);
  const [rawRows, setRawRows] = useState<Record<string, string>[]>([]);
  const [rows, setRows] = useState<RowState[]>([]);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<{ success: number; duplicate: number; error: number } | null>(null);

  function handleFileChange(file: File | undefined) {
    if (!file) return;
    setFileName(file.name);
    setResult(null);
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (res) => {
        setRawRows(res.data);
        setRows([]);
      },
      error: () => toast.error("CSVの読み込みに失敗しました"),
    });
  }

  async function handlePreview() {
    if (rawRows.length === 0) {
      toast.error("CSVファイルを選択してください");
      return;
    }
    setLoadingPreview(true);
    const res = await buildImportPreviewAction(sourceId, rawRows);
    setLoadingPreview(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    setRows(
      res.rows.map((r) => ({
        ...r,
        decision: r.duplicates.length > 0 ? "skip" : "create",
      }))
    );
  }

  function updateDecision(rowNumber: number, decision: RowDecision) {
    setRows((prev) => prev.map((r) => (r.rowNumber === rowNumber ? { ...r, decision } : r)));
  }

  async function handleImport() {
    setImporting(true);
    const res = await runCsvImportAction({
      sourceId,
      siteId,
      fileName: fileName ?? "import.csv",
      rows: rows.map((r) => ({
        rowNumber: r.rowNumber,
        raw: r.raw,
        mapped: r.mapped,
        decision: r.decision,
        linkApplicantId: r.decision === "link_existing" ? r.duplicates[0]?.applicantId : undefined,
      })),
    });
    setImporting(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    setResult(res.result);
    toast.success("取込が完了しました");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <Label htmlFor="import_source">応募媒体 *</Label>
          <Select id="import_source" value={sourceId} onChange={(e) => setSourceId(e.target.value)}>
            {sources.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="import_site">登録先拠点 *</Label>
          <Select id="import_site" value={siteId} onChange={(e) => setSiteId(e.target.value)}>
            {sites.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="import_file">CSVファイル *</Label>
          <input
            ref={fileInputRef}
            id="import_file"
            type="file"
            accept=".csv,text/csv"
            onChange={(e) => handleFileChange(e.target.files?.[0])}
            className="block w-full text-sm text-slate-500 file:mr-3 file:rounded-md file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-xs file:font-medium file:text-blue-700 hover:file:bg-blue-100"
          />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Button onClick={handlePreview} loading={loadingPreview} disabled={rawRows.length === 0}>
          <UploadCloud className="h-4 w-4" />
          プレビューを生成
        </Button>
        {fileName && <span className="text-xs text-slate-400">{fileName}（{rawRows.length}行）</span>}
      </div>

      {rows.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-700">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            重複候補がある行は「スキップ」がデフォルトで選択されています。再応募として登録する場合は「既存応募者の再応募として登録」を選択してください。
          </div>
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full min-w-[900px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60 text-slate-500">
                  <th className="px-3 py-2">#</th>
                  {CSV_FIELD_KEYS.slice(0, 5).map((k) => (
                    <th key={k} className="px-3 py-2">
                      {CSV_FIELD_LABEL[k as CsvFieldKey]}
                    </th>
                  ))}
                  <th className="px-3 py-2">重複</th>
                  <th className="px-3 py-2">取込方法</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => (
                  <tr key={row.rowNumber} className={row.duplicates.length > 0 ? "bg-amber-50/40" : undefined}>
                    <td className="px-3 py-2 text-slate-400">{row.rowNumber}</td>
                    {CSV_FIELD_KEYS.slice(0, 5).map((k) => (
                      <td key={k} className="px-3 py-2 text-slate-700">
                        {row.mapped[k] ?? "-"}
                      </td>
                    ))}
                    <td className="px-3 py-2">
                      {row.duplicates.length > 0 ? (
                        <Badge className="border-amber-200 bg-amber-100 text-amber-700">
                          {DUPLICATE_MATCH_REASON_LABEL[row.duplicates[0].matchReason] ?? "重複疑い"}
                        </Badge>
                      ) : (
                        <span className="text-slate-300">-</span>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      <Select
                        value={row.decision}
                        onChange={(e) => updateDecision(row.rowNumber, e.target.value as RowDecision)}
                        className="h-8 text-xs"
                      >
                        <option value="create">新規登録</option>
                        {row.duplicates.length > 0 && <option value="link_existing">既存応募者の再応募として登録</option>}
                        <option value="skip">スキップ</option>
                      </Select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Button onClick={handleImport} loading={importing}>
            取込を実行（{rows.filter((r) => r.decision !== "skip").length}件）
          </Button>
        </div>
      )}

      {result && (
        <div className="flex items-center gap-2 rounded-lg bg-emerald-50 p-4 text-sm text-emerald-700">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          取込が完了しました。成功 {result.success} 件 / スキップ {result.duplicate} 件 / エラー {result.error} 件
        </div>
      )}
    </div>
  );
}
