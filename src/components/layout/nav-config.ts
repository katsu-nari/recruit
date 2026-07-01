import {
  LayoutDashboard,
  Users,
  KanbanSquare,
  CalendarDays,
  UploadCloud,
  UserCog,
  Settings,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  adminOnly?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "ダッシュボード", icon: LayoutDashboard },
  { href: "/applicants", label: "応募者一覧", icon: Users },
  { href: "/kanban", label: "カンバン", icon: KanbanSquare },
  { href: "/interviews", label: "面接カレンダー", icon: CalendarDays },
  { href: "/import", label: "CSV取込", icon: UploadCloud },
  { href: "/users", label: "ユーザー管理", icon: UserCog, adminOnly: true },
  { href: "/settings", label: "設定", icon: Settings },
];

// パンくずリスト用のラベル辞書
export const ROUTE_LABELS: Record<string, string> = {
  dashboard: "ダッシュボード",
  applicants: "応募者一覧",
  new: "新規登録",
  edit: "編集",
  kanban: "カンバン",
  interviews: "面接カレンダー",
  import: "CSV取込",
  users: "ユーザー管理",
  settings: "設定",
};
