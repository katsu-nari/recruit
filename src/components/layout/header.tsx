"use client";

import { Menu } from "lucide-react";
import { Breadcrumb } from "./breadcrumb";
import { SiteSelector } from "./site-selector";
import { UserMenu } from "./user-menu";
import type { Database, UserRole } from "@/types/database";

export function Header({
  fullName,
  role,
  sites,
  selectedSiteId,
  onOpenMobileMenu,
}: {
  fullName: string;
  role: UserRole;
  sites: Database["public"]["Tables"]["sites"]["Row"][];
  selectedSiteId: string | null;
  onOpenMobileMenu: () => void;
}) {
  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-4 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6">
      <button
        onClick={onOpenMobileMenu}
        className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
        aria-label="メニューを開く"
      >
        <Menu className="h-5 w-5" />
      </button>
      <div className="hidden flex-col justify-center lg:flex">
        <Breadcrumb />
      </div>
      <div className="ml-auto flex items-center gap-3">
        <SiteSelector sites={sites} selectedSiteId={selectedSiteId} />
        <div className="h-6 w-px bg-slate-200" />
        <UserMenu fullName={fullName} role={role} />
      </div>
    </header>
  );
}
