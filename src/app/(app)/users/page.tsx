import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { listUsers } from "@/lib/services/users";
import { UserTable } from "@/components/users/user-table";
import { CreateUserDialog } from "@/components/users/create-user-dialog";

export const metadata: Metadata = { title: "ユーザー管理 | 採用管理システム" };

export default async function UsersPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "admin") redirect("/dashboard");

  const supabase = await createClient();
  const users = await listUsers(supabase);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">ユーザー管理</h1>
          <p className="mt-1 text-sm text-slate-500">
            システム管理者のみ、ユーザーの作成・削除・パスワードリセット・権限変更ができます。
          </p>
        </div>
        <CreateUserDialog />
      </div>
      <UserTable users={users} currentUserId={user.id} />
    </div>
  );
}
