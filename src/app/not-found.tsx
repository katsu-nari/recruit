import Link from "next/link";
import { FileQuestion } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50 text-center">
      <FileQuestion className="h-12 w-12 text-slate-300" />
      <div>
        <p className="text-base font-semibold text-slate-800">ページが見つかりません</p>
        <p className="mt-1 text-sm text-slate-500">お探しのページは存在しないか、移動された可能性があります。</p>
      </div>
      <Link href="/dashboard" className="text-sm font-medium text-blue-600 hover:underline">
        ダッシュボードに戻る
      </Link>
    </div>
  );
}
