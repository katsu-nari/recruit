import { format, formatDistanceToNow } from "date-fns";
import { ja } from "date-fns/locale";

export function formatDate(value: string | Date | null | undefined, pattern = "yyyy/MM/dd") {
  if (!value) return "-";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "-";
  return format(date, pattern, { locale: ja });
}

export function formatDateTime(value: string | Date | null | undefined) {
  return formatDate(value, "yyyy/MM/dd(E) HH:mm");
}

export function formatTime(value: string | Date | null | undefined) {
  return formatDate(value, "HH:mm");
}

export function formatRelative(value: string | Date | null | undefined) {
  if (!value) return "-";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "-";
  return formatDistanceToNow(date, { locale: ja, addSuffix: true });
}

export function formatFileSize(bytes: number | null | undefined) {
  if (!bytes && bytes !== 0) return "-";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
