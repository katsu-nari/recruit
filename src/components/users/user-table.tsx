"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EditUserDialog } from "./edit-user-dialog";
import { ResetPasswordDialog } from "./reset-password-dialog";
import { deleteUserAction } from "@/lib/actions/users";
import { formatDate } from "@/lib/utils/format";
import { USER_ROLE_LABEL } from "@/types/labels";
import type { Database } from "@/types/database";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];

export function UserTable({ users, currentUserId }: { users: Profile[]; currentUserId: string }) {
  const router = useRouter();

  async function handleDelete(user: Profile) {
    if (!confirm(`「${user.full_name}」を削除しますか？この操作は取り消せません。`)) return;
    const result = await deleteUserAction(user.id);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("削除しました");
    router.refresh();
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead>
          <tr className="border-b border-slate-100 bg-slate-50/60 text-xs text-slate-500">
            <th className="px-4 py-3 font-medium">氏名</th>
            <th className="px-4 py-3 font-medium">メールアドレス</th>
            <th className="px-4 py-3 font-medium">権限</th>
            <th className="px-4 py-3 font-medium">状態</th>
            <th className="px-4 py-3 font-medium">作成日</th>
            <th className="px-4 py-3 font-medium text-right">操作</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {users.map((user) => (
            <tr key={user.id}>
              <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-800">
                {user.full_name}
                {user.id === currentUserId && <span className="ml-1.5 text-xs text-blue-500">（自分）</span>}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-slate-600">{user.email}</td>
              <td className="whitespace-nowrap px-4 py-3">
                <Badge className={user.role === "admin" ? "border-blue-200 bg-blue-50 text-blue-700" : "border-slate-200 bg-slate-50 text-slate-600"}>
                  {USER_ROLE_LABEL[user.role]}
                </Badge>
              </td>
              <td className="whitespace-nowrap px-4 py-3">
                <Badge className={user.is_active ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-rose-200 bg-rose-50 text-rose-600"}>
                  {user.is_active ? "有効" : "無効"}
                </Badge>
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-slate-400">{formatDate(user.created_at)}</td>
              <td className="whitespace-nowrap px-4 py-3">
                <div className="flex justify-end gap-1">
                  <EditUserDialog user={user} />
                  <ResetPasswordDialog userId={user.id} userName={user.full_name} />
                  <Button
                    variant="ghost"
                    size="icon"
                    title="削除"
                    disabled={user.id === currentUserId}
                    onClick={() => handleDelete(user)}
                  >
                    <Trash2 className="h-4 w-4 text-rose-500" />
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
