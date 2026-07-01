import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { listSites } from "@/lib/services/masters";
import { getSelectedSiteId } from "@/lib/site-filter";
import { AppShell } from "@/components/layout/app-shell";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const supabase = await createClient();
  const [sites, selectedSiteId] = await Promise.all([listSites(supabase), getSelectedSiteId()]);

  return (
    <AppShell fullName={user.fullName} role={user.role} sites={sites} selectedSiteId={selectedSiteId}>
      {children}
    </AppShell>
  );
}
