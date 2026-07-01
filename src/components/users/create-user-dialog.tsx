"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Label, FieldError } from "@/components/ui/label";
import { createUserSchema, type CreateUserValues } from "@/lib/validation/user";
import { createUserAction } from "@/lib/actions/users";

export function CreateUserDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateUserValues>({
    resolver: zodResolver(createUserSchema),
    defaultValues: { role: "user" },
  });

  async function onSubmit(values: CreateUserValues) {
    setSubmitting(true);
    const result = await createUserAction({
      email: values.email,
      fullName: values.full_name,
      role: values.role,
      password: values.password,
    });
    setSubmitting(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("ユーザーを作成しました");
    setOpen(false);
    reset();
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="h-4 w-4" />
          ユーザー追加
        </Button>
      </DialogTrigger>
      <DialogContent title="ユーザーの新規作成">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <Label htmlFor="email">メールアドレス *</Label>
            <Input id="email" type="email" {...register("email")} />
            <FieldError>{errors.email?.message}</FieldError>
          </div>
          <div>
            <Label htmlFor="full_name">氏名 *</Label>
            <Input id="full_name" {...register("full_name")} />
            <FieldError>{errors.full_name?.message}</FieldError>
          </div>
          <div>
            <Label htmlFor="role">権限 *</Label>
            <Select id="role" {...register("role")}>
              <option value="user">一般ユーザー</option>
              <option value="admin">システム管理者</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="password">初期パスワード *</Label>
            <Input id="password" type="text" {...register("password")} placeholder="8文字以上（英数字を含む）" />
            <FieldError>{errors.password?.message}</FieldError>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
              キャンセル
            </Button>
            <Button type="submit" loading={submitting}>
              作成する
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
