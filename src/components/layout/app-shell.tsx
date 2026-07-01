"use client";

import { useState } from "react";
import { Sidebar } from "./sidebar";
import { Header } from "./header";
import type { Database, UserRole } from "@/types/database";

export function AppShell({
  fullName,
  role,
  sites,
  selectedSiteId,
  children,
}: {
  fullName: string;
  role: UserRole;
  sites: Database["public"]["Tables"]["sites"]["Row"][];
  selectedSiteId: string | null;
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen w-full">
      <Sidebar role={role} mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />
      <div className="flex min-h-screen flex-1 flex-col">
        <Header
          fullName={fullName}
          role={role}
          sites={sites}
          selectedSiteId={selectedSiteId}
          onOpenMobileMenu={() => setMobileOpen(true)}
        />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
