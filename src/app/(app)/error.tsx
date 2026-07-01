"use client";

import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-500">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <div>
        <p className="text-base font-semibold text-slate-800">エラーが発生しました</p>
        <p className="mt-1 text-sm text-slate-500">
          しばらくしてから再度お試しください。問題が解決しない場合はシステム管理者にお問い合わせください。
        </p>
      </div>
      <Button onClick={reset}>再試行する</Button>
    </div>
  );
}
