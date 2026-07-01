import type { ApplicationStatus } from "@/types/database";
import type { ApplicantListFilters, ApplicantListSort } from "@/lib/services/applicants";

export type ApplicantsSearchParams = { [key: string]: string | string[] | undefined };

function str(params: ApplicantsSearchParams, key: string): string | undefined {
  const v = params[key];
  return typeof v === "string" && v.length > 0 ? v : undefined;
}

export function parseFilters(params: ApplicantsSearchParams): ApplicantListFilters {
  return {
    keyword: str(params, "q"),
    nameKana: str(params, "nameKana"),
    sourceId: str(params, "sourceId"),
    status: str(params, "status") as ApplicationStatus | undefined,
    desiredSiteId: str(params, "desiredSiteId"),
    desiredJobType: str(params, "desiredJobType"),
    assigneeId: str(params, "assigneeId"),
    appliedDateFrom: str(params, "appliedFrom"),
    appliedDateTo: str(params, "appliedTo"),
    interviewDateFrom: str(params, "interviewFrom"),
    interviewDateTo: str(params, "interviewTo"),
    interviewerId: str(params, "interviewerId"),
    offerDateFrom: str(params, "offerFrom"),
    offerDateTo: str(params, "offerTo"),
    hireDateFrom: str(params, "hireFrom"),
    hireDateTo: str(params, "hireTo"),
  };
}

export function parseSort(params: ApplicantsSearchParams): ApplicantListSort {
  const column = str(params, "sort");
  const direction = str(params, "dir");
  return {
    column: column === "name" || column === "updated_at" ? column : "applied_date",
    direction: direction === "asc" ? "asc" : "desc",
  };
}

export function parsePage(params: ApplicantsSearchParams) {
  const page = Number(str(params, "page") ?? "1");
  return Number.isFinite(page) && page > 0 ? page : 1;
}

export const DEFAULT_PER_PAGE = 20;
