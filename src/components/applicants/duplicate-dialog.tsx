"use client";

import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "./status-badge";
import { formatDate } from "@/lib/utils/format";
import { DUPLICATE_MATCH_REASON_LABEL } from "@/types/labels";
import type { DuplicateCandidateResult } from "@/lib/services/applicants";

export function DuplicateDialog({
  open,
  onOpenChange,
  candidates,
  onProceed,
  submitting,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  candidates: DuplicateCandidateResult[];
  onProceed: () => void;
  submitting: boolean;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="類似する応募者が見つかりました"
        description="同一人物の可能性があります。内容をご確認のうえ、操作を選択してください。"
        className="max-w-2xl"
      >
        <div className="mb-4 flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-700">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            登録済みの応募者情報と一致・類似する項目があります。既存応募者の詳細を確認するか、
            再応募として新規登録を続けることができます（応募履歴は同一応募者として紐付けられます）。
          </p>
        </div>

        <div className="max-h-80 space-y-2 overflow-y-auto">
          {candidates.map((c) => (
            <div key={`${c.applicantId}-${c.matchReason}`} className="rounded-lg border border-slate-200 p-3">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-800">{c.name}</p>
                <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-600">
                  {DUPLICATE_MATCH_REASON_LABEL[c.matchReason] ?? c.matchReason}
                </span>
              </div>
              {c.latestApplication && (
                <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-slate-500 sm:grid-cols-3">
                  <p>応募媒体: {c.latestApplication.sourceName}</p>
                  <p>応募日: {formatDate(c.latestApplication.appliedDate)}</p>
                  <p>
                    ステータス: <StatusBadge status={c.latestApplication.status} />
                  </p>
                  <p>希望勤務地: {c.latestApplication.desiredSiteName ?? "-"}</p>
                  <p>担当者: {c.latestApplication.assigneeName ?? "-"}</p>
                </div>
              )}
              {c.latestApplication && (
                <Link
                  href={`/applicants/${c.latestApplication.id}`}
                  target="_blank"
                  className="mt-2 inline-block text-xs font-medium text-blue-600 hover:underline"
                >
                  既存応募者を開く（新しいタブ）
                </Link>
              )}
            </div>
          ))}
        </div>

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
            キャンセル
          </Button>
          <Button type="button" variant="primary" onClick={onProceed} loading={submitting}>
            重複を確認のうえ新規登録する
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
