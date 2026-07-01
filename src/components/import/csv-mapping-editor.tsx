"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { saveImportMappingsAction } from "@/lib/actions/csvImport";
import { CSV_FIELD_KEYS, CSV_FIELD_LABEL, type CsvFieldKey } from "@/lib/services/csvImport";
import type { Database } from "@/types/database";

type Mapping = Database["public"]["Tables"]["csv_import_mappings"]["Row"];

export function CsvMappingEditor({
  sourceId,
  sourceName,
  mappings,
  isAdmin,
}: {
  sourceId: string;
  sourceName: string;
  mappings: Mapping[];
  isAdmin: boolean;
}) {
  const [values, setValues] = useState<Record<CsvFieldKey, string>>(() => {
    const init = {} as Record<CsvFieldKey, string>;
    for (const key of CSV_FIELD_KEYS) {
      init[key] = mappings.find((m) => m.field_key === key)?.csv_column_name ?? "";
    }
    return init;
  });
  const [submitting, setSubmitting] = useState(false);

  async function handleSave() {
    setSubmitting(true);
    const result = await saveImportMappingsAction(
      sourceId,
      CSV_FIELD_KEYS.map((key) => ({ fieldKey: key, csvColumnName: values[key], isRequired: key === "name" || key === "applied_date" }))
    );
    setSubmitting(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("マッピングを保存しました");
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-slate-400">
        {sourceName} からエクスポートしたCSVの列名を、システム項目ごとに指定してください。
      </p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {CSV_FIELD_KEYS.map((key) => (
          <div key={key}>
            <Label htmlFor={`map-${sourceId}-${key}`}>{CSV_FIELD_LABEL[key]}</Label>
            <Input
              id={`map-${sourceId}-${key}`}
              value={values[key]}
              disabled={!isAdmin}
              onChange={(e) => setValues((prev) => ({ ...prev, [key]: e.target.value }))}
              placeholder={`CSVの列名（例: ${CSV_FIELD_LABEL[key]}）`}
            />
          </div>
        ))}
      </div>
      {isAdmin && (
        <Button size="sm" onClick={handleSave} loading={submitting}>
          <Save className="h-4 w-4" />
          マッピングを保存
        </Button>
      )}
    </div>
  );
}
