"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Pencil } from "lucide-react";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Label, FieldError } from "@/components/ui/label";
import { updateUserSchema, type UpdateUserValues } from "@/lib/validation/user";
import { updateUserAction } from "@/lib/actions/users";
import type { Database } from "@/types/database";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];

export function EditUserDialog({ user }: { user: Profile }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<UpdateUserValues>({
    resolver: zodResolver(updateUserSchema),
    defaultValues: { full_name: user.full_name, role: user.role, is_active: user.is_active },
  });

  async function onSubmit(values: UpdateUserValues) {
    setSubmitting(true);
    const result = await updateUserAction(user.id, {
      fullName: values.full_name,
      role: values.role,
      isActive: values.is_active,
    });
    setSubmitting(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("更新しました");
    setOpen(false);
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" title="編集">
          <Pencil className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent title={`${user.full_name} さんの編集`}>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <Label htmlFor={`full_name_${user.id}`}>氏名 *</Label>
            <Input id={`full_name_${user.id}`} {...register("full_name")} />
            <FieldError>{errors.full_name?.message}</FieldError>
          </div>
          <div>
            <Label htmlFor={`role_${user.id}`}>権限 *</Label>
            <Select id={`role_${user.id}`} {...register("role")}>
              <option value="user">一般ユーザー</option>
              <option value="admin">システム管理者</option>
            </Select>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" {...register("is_active")} />
            アカウントを有効にする
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
              キャンセル
            </Button>
            <Button type="submit" loading={submitting}>
              更新する
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
