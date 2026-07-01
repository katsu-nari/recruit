"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { applicantEditSchema, type ApplicantEditValues } from "@/lib/validation/applicant";
import { updateApplicantAction } from "@/lib/actions/applicants";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Label, FieldError } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { APPLICATION_STATUS_LABEL, APPLICATION_STATUS_ORDER } from "@/types/labels";
import type { Database } from "@/types/database";

type Site = Database["public"]["Tables"]["sites"]["Row"];
type Source = Database["public"]["Tables"]["sources"]["Row"];
type Profile = Database["public"]["Tables"]["profiles"]["Row"];
type ApplicationRow = Database["public"]["Views"]["v_application_list"]["Row"];

export function ApplicantEditForm({
  application,
  sites,
  sources,
  profiles,
}: {
  application: ApplicationRow;
  sites: Site[];
  sources: Source[];
  profiles: Profile[];
}) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<ApplicantEditValues>({
    resolver: zodResolver(applicantEditSchema),
    defaultValues: {
      name: application.name,
      name_kana: application.name_kana ?? "",
      phone: application.phone ?? "",
      email: application.email ?? "",
      birth_date: application.birth_date ?? "",
      source_id: application.source_id,
      site_id: application.site_id,
      desired_site_id: application.desired_site_id ?? "",
      desired_job_type: application.desired_job_type ?? "",
      applied_date: application.applied_date,
      assignee_id: application.assignee_id ?? "",
      memo: application.memo ?? "",
      status: application.status,
      decline_reason: application.decline_reason ?? "",
      rejection_reason: application.rejection_reason ?? "",
      offer_date: application.offer_date ?? "",
      hire_date: application.hire_date ?? "",
    },
  });

  const status = useWatch({ control, name: "status" });

  async function onSubmit(values: ApplicantEditValues) {
    setSubmitting(true);
    const result = await updateApplicantAction(application.id, application.applicant_id, {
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
      status: values.status,
      declineReason: values.decline_reason || null,
      rejectionReason: values.rejection_reason || null,
      offerDate: values.offer_date || null,
      hireDate: values.hire_date || null,
    });
    setSubmitting(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("更新しました");
    router.push(`/applicants/${application.id}`);
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>基本情報</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="name">氏名 *</Label>
            <Input id="name" {...register("name")} />
            <FieldError>{errors.name?.message}</FieldError>
          </div>
          <div>
            <Label htmlFor="name_kana">フリガナ</Label>
            <Input id="name_kana" {...register("name_kana")} />
          </div>
          <div>
            <Label htmlFor="phone">電話番号</Label>
            <Input id="phone" {...register("phone")} />
            <FieldError>{errors.phone?.message}</FieldError>
          </div>
          <div>
            <Label htmlFor="email">メールアドレス</Label>
            <Input id="email" type="email" {...register("email")} />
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
          </div>
          <div>
            <Label htmlFor="applied_date">応募日 *</Label>
            <Input id="applied_date" type="date" {...register("applied_date")} />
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
            <Input id="desired_job_type" {...register("desired_job_type")} />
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
            <Textarea id="memo" rows={4} {...register("memo")} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>選考ステータス</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="status">現在ステータス *</Label>
            <Select id="status" {...register("status")}>
              {APPLICATION_STATUS_ORDER.map((s) => (
                <option key={s} value={s}>
                  {APPLICATION_STATUS_LABEL[s]}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="offer_date">内定日</Label>
            <Input id="offer_date" type="date" {...register("offer_date")} />
          </div>
          <div>
            <Label htmlFor="hire_date">入社日</Label>
            <Input id="hire_date" type="date" {...register("hire_date")} />
          </div>
          {status === "declined" && (
            <div className="sm:col-span-2">
              <Label htmlFor="decline_reason">辞退理由</Label>
              <Textarea id="decline_reason" rows={2} {...register("decline_reason")} />
            </div>
          )}
          {status === "rejected" && (
            <div className="sm:col-span-2">
              <Label htmlFor="rejection_reason">不採用理由</Label>
              <Textarea id="rejection_reason" rows={2} {...register("rejection_reason")} />
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={() => router.back()}>
          キャンセル
        </Button>
        <Button type="submit" loading={submitting}>
          更新する
        </Button>
      </div>
    </form>
  );
}
