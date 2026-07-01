import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/current-user";
import { listSites, listSources } from "@/lib/services/masters";
import { getImportMappings, listImportBatches } from "@/lib/services/csvImport";
import { CsvImportWizard } from "@/components/import/csv-import-wizard";
import { CsvMappingEditor } from "@/components/import/csv-mapping-editor";
import { ImportBatchList } from "@/components/import/import-batch-list";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const metadata: Metadata = { title: "CSV取込 | 採用管理システム" };

export default async function ImportPage() {
  const supabase = await createClient();
  const user = await getCurrentUser();
  const [sites, sources, batches] = await Promise.all([
    listSites(supabase),
    listSources(supabase),
    listImportBatches(supabase),
  ]);
  const mappingsBySource = await Promise.all(sources.map((s) => getImportMappings(supabase, s.id)));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">CSV取込</h1>
        <p className="mt-1 text-sm text-slate-500">
          リクルート・doda等の媒体からエクスポートしたCSVファイルを取り込みます。媒体ごとに列マッピングを設定できます。
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>列マッピング設定</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue={sources[0]?.id}>
            <TabsList>
              {sources.map((s) => (
                <TabsTrigger key={s.id} value={s.id}>
                  {s.name}
                </TabsTrigger>
              ))}
            </TabsList>
            {sources.map((s, i) => (
              <TabsContent key={s.id} value={s.id}>
                <CsvMappingEditor
                  sourceId={s.id}
                  sourceName={s.name}
                  mappings={mappingsBySource[i]}
                  isAdmin={user?.role === "admin"}
                />
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>CSV取込実行</CardTitle>
        </CardHeader>
        <CardContent>
          <CsvImportWizard sites={sites} sources={sources} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>取込履歴</CardTitle>
        </CardHeader>
        <CardContent>
          <ImportBatchList batches={batches} sources={sources} />
        </CardContent>
      </Card>
    </div>
  );
}
