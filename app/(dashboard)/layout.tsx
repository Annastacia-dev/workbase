import { getCurrentOrg } from "@/lib/auth/get-current-org";
import { can } from "@/lib/roles/permissions";
import { AppSidebar } from "@/components/app-sidebar";
import { MasqueradeBanner } from "@/components/masquerade-banner";
import { Separator } from "@/components/ui/separator";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { organization, role, user, masqueradeId } = await getCurrentOrg();

  return (
    <SidebarProvider>
      <AppSidebar
        organizationName={organization.name}
        userEmail={user.email}
        isOwner={role.isOwner}
        canInvite={can(role, "MANAGE_EMPLOYEES")}
      />
      <SidebarInset>
        {masqueradeId ? (
          <MasqueradeBanner
            key={masqueradeId}
            id={masqueradeId}
            organizationName={organization.name}
            roleName={role.name}
          />
        ) : null}
        <header className="flex h-14 items-center gap-2 border-b px-4">
          <SidebarTrigger />
          <Separator orientation="vertical" className="h-4 data-vertical:self-center" />
          <span className="text-sm text-muted-foreground">
            {organization.name}
          </span>
        </header>
        <div className="flex-1 p-4 sm:p-8">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
