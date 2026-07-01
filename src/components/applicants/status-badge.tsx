import { Badge } from "@/components/ui/badge";
import { APPLICATION_STATUS_COLOR, APPLICATION_STATUS_LABEL } from "@/types/labels";
import type { ApplicationStatus } from "@/types/database";

export function StatusBadge({ status }: { status: ApplicationStatus }) {
  return <Badge className={APPLICATION_STATUS_COLOR[status]}>{APPLICATION_STATUS_LABEL[status]}</Badge>;
}
