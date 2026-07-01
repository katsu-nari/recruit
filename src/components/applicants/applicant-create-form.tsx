"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { applicantFormSchema, type ApplicantFormValues } from "@/lib/validation/applicant";
import { checkDuplicatesAction, createApplicantAction } from "@/lib/actions/applicants";
import type { DuplicateCandidateResult } from "@/lib/services/applicants";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Label, FieldError } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DuplicateDialog } from "./duplicate-dialog";
import type { Database } from "@/types/database";

type Site = Database["public"]["Tables"]["sites"]["Row"];
type Source = Database["public"]["Tables"]["sources"]["Row"];
type Profile = Database["public"]["Tables"]["profiles"]["Row"];

export function ApplicantCreateForm({
  sites,
  sources,
  profiles,
}: {
  sites: Site[];
  sources: Source[];
  profiles: Profile[];
}) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [duplicates, setDuplicates] = useState<DuplicateCandidateResult[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<ApplicantFormValues>({
    resolver: zodResolver(applicantFormSchema),
    defaultValues: {
      applied_date: new Date().toISOString().slice(0, 10),
      site_id: sites[0]?.id ?? "",
      source_id: sources[0]?.id ?? "",
    },
  });

  async function doCreate(values: ApplicantFormValues, existingApplicantId?: string) {
    setSubmitting(true);
    const result = await createApplicantAction({
      name: values.name,
      nameKana: values.name_kana || null,
      phone: values.phone || null,
      email: values.email || null,
      birthDate: values.birth_date || null,
      sourceId: values.source_id,
      siteId: values.site_id,
      desiredSiteId: values.desired_site_id || null,
      desiredJobType: values.desired_job_type || null,
      appliedDate: values.applied_date,
      assigneeId: values.assignee_id || null,
      memo: values.memo || null,
      existingApplicantId: existingApplicantId ?? null,
      acknowledgedDuplicates: existingApplicantId
        ? duplicates.map((d) => ({ applicantId: d.applicantId, matchReason: d.matchReason }))
        : undefined,
    });
    setSubmitting(false);

    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("応募者を登録しました");
    setDialogOpen(false);
    router.push(`/applicants/${result.applicationId}`);
  }

  async function onSubmit(values: ApplicantFormValues) {
    setSubmitting(true);
    const found = await checkDuplicatesAction({
      name: values.name,
      phone: values.phone || null,
      email: values.email || null,
      birthDate: values.birth_date || null,
    });
    setSubmitting(false);

    if (found.length > 0) {
      setDuplicates(found);
      setDialogOpen(true);
      return;
    }

    await doCreate(values);
  }

  return (
    <>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>基本情報</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="name">氏名 *</Label>
              <Input id="name" {...register("name")} placeholder="山田 太郎" />
              <FieldError>{errors.name?.message}</FieldError>
            </div>
            <div>
              <Label htmlFor="name_kana">フリガナ</Label>
              <Input id="name_kana" {...register("name_kana")} placeholder="ヤマダ タロウ" />
              <FieldError>{errors.name_kana?.message}</FieldError>
            </div>
            <div>
              <Label htmlFor="phone">電話番号</Label>
              <Input id="phone" {...register("phone")} placeholder="090-1234-5678" />
              <FieldError>{errors.phone?.message}</FieldError>
            </div>
            <div>
              <Label htmlFor="email">メールアドレス</Label>
              <Input id="email" type="email" {...register("email")} placeholder="taro@example.com" />
              <FieldError>{errors.email?.message}</FieldError>
            </div>
            <div>
              <Label htmlFor="birth_date">生年月日</Label>
              <Input id="birth_date" type="date" {...register("birth_date")} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>応募情報</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="source_id">応募媒体 *</Label>
              <Select id="source_id" {...register("source_id")}>
                {sources.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
              <FieldError>{errors.source_id?.message}</FieldError>
            </div>
            <div>
              <Label htmlFor="applied_date">応募日 *</Label>
              <Input id="applied_date" type="date" {...register("applied_date")} />
              <FieldError>{errors.applied_date?.message}</FieldError>
            </div>
            <div>
              <Label htmlFor="site_id">拠点（募集拠点） *</Label>
              <Select id="site_id" {...register("site_id")}>
                {sites.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
              <FieldError>{errors.site_id?.message}</FieldError>
            </div>
            <div>
              <Label htmlFor="desired_site_id">希望勤務地</Label>
              <Select id="desired_site_id" {...register("desired_site_id")}>
                <option value="">指定なし</option>
                {sites.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="desired_job_type">希望職種</Label>
              <Input id="desired_job_type" {...register("desired_job_type")} placeholder="営業職" />
            </div>
            <div>
              <Label htmlFor="assignee_id">担当者</Label>
              <Select id="assignee_id" {...register("assignee_id")}>
                <option value="">未設定</option>
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.full_name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="memo">メモ</Label>
              <Textarea id="memo" rows={4} {...register("memo")} placeholder="特記事項があれば入力してください" />
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={() => router.back()}>
            キャンセル
          </Button>
          <Button type="submit" loading={submitting}>
            登録する
          </Button>
        </div>
      </form>

      <DuplicateDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        candidates={duplicates}
        submitting={submitting}
        onProceed={() => doCreate(getValues(), duplicates[0]?.applicantId)}
      />
    </>
  );
}
