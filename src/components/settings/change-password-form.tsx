"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { updatePasswordAction } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label, FieldError } from "@/components/ui/label";

export function ChangePasswordForm() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("パスワードは8文字以上で入力してください");
      return;
    }
    if (password !== confirm) {
      setError("パスワードが一致しません");
      return;
    }
    setSubmitting(true);
    const result = await updatePasswordAction(password);
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    toast.success("パスワードを変更しました");
    setPassword("");
    setConfirm("");
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-sm space-y-4">
      <div>
        <Label htmlFor="new_password">新しいパスワード</Label>
        <Input id="new_password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
      </div>
      <div>
        <Label htmlFor="confirm_password">新しいパスワード（確認）</Label>
        <Input id="confirm_password" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      </div>
      <FieldError>{error ?? undefined}</FieldError>
      <Button type="submit" loading={submitting}>
        パスワードを変更
      </Button>
    </form>
  );
}
