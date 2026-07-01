import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { listSites, listSources } from "@/lib/services/masters";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChangePasswordForm } from "@/components/settings/change-password-form";
import { SourcesManager } from "@/components/settings/sources-manager";
import { USER_ROLE_LABEL } from "@/types/labels";

export const metadata: Metadata = { title: "設定 | 採用管理システム" };

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const supabase = await createClient();
  const [sites, sources] = await Promise.all([listSites(supabase), listSources(supabase)]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">設定</h1>
        <p className="mt-1 text-sm text-slate-500">アカウント情報とマスタ設定を確認・変更できます。</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>アカウント情報</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1 text-sm">
          <p>
            <span className="text-slate-400">氏名: </span>
            {user.fullName}
          </p>
          <p>
            <span className="text-slate-400">メールアドレス: </span>
            {user.email}
          </p>
          <p>
            <span className="text-slate-400">権限: </span>
            {USER_ROLE_LABEL[user.role]}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>パスワード変更</CardTitle>
        </CardHeader>
        <CardContent>
          <ChangePasswordForm />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>拠点マスタ</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
            {sites.map((s) => (
              <li key={s.id} className="px-4 py-2.5 text-sm font-medium text-slate-700">
                {s.name}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {user.role === "admin" && (
        <Card>
          <CardHeader>
            <CardTitle>応募媒体マスタ</CardTitle>
          </CardHeader>
          <CardContent>
            <SourcesManager sources={sources} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
