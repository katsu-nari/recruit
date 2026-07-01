"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { requestPasswordResetAction } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CheckCircle2 } from "lucide-react";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    await requestPasswordResetAction(email);
    setLoading(false);
    setSent(true);
  }

  if (sent) {
    return (
      <div className="space-y-4 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
        <p className="text-sm text-slate-600">
          入力されたメールアドレス宛にパスワード再設定用のリンクを送信しました。
          <br />
          メールが届かない場合は、メールアドレスが正しいかご確認ください。
        </p>
        <Link href="/login" className="inline-block text-sm font-medium text-blue-600 hover:underline">
          ログイン画面に戻る
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <p className="text-sm text-slate-500">
        登録済みのメールアドレスを入力してください。パスワード再設定用のリンクをお送りします。
      </p>
      <div>
        <Label htmlFor="email">メールアドレス</Label>
        <Input
          id="email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
        />
      </div>
      <Button type="submit" className="w-full" size="lg" loading={loading}>
        再設定メールを送信
      </Button>
      <Link href="/login" className="block text-center text-sm font-medium text-blue-600 hover:underline">
        ログイン画面に戻る
      </Link>
    </form>
  );
}
