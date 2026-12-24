"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  LayoutDashboard,
  MailPlus,
  MapPin,
  Network,
  ShieldCheck,
  Users,
} from "lucide-react";

import { LogoMark } from "@/components/brand/logo";
import { SidebarAccount } from "@/components/sidebar-account";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";

const PEOPLE_LINKS = [
  { href: "/dashboard/employees", label: "Employees", icon: Users },
  { href: "/dashboard/org-chart", label: "Org chart", icon: Network },
  { href: "/dashboard/structure", label: "Structure", icon: MapPin },
];

type AppSidebarProps = {
  organizationName: string;
  userEmail: string | null;
  isOwner: boolean;
  canInvite: boolean;
};

export function AppSidebar({
  organizationName,
  userEmail,
  isOwner,
  canInvite,
}: AppSidebarProps) {
  const pathname = usePathname();

  return (
    <Sidebar>
      <SidebarHeader className="border-b border-sidebar-border">
        <div className="flex items-center gap-3 px-2 py-1.5">
          <LogoMark inverted className="size-9" />
          <div className="min-w-0">
            <p className="font-heading text-lg leading-tight font-bold tracking-tight text-white">
              workbase
            </p>
            <p className="truncate text-xs">{organizationName}</p>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  isActive={pathname === "/dashboard"}
                >
                  <Link href="/dashboard">
                    <LayoutDashboard />
                    <span>Dashboard</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              {PEOPLE_LINKS.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname.startsWith(item.href)}
                  >
                    <Link href={item.href}>
                      <item.icon />
                      <span>{item.label}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
              {canInvite ? (
                <SidebarMenuItem>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname.startsWith("/dashboard/invitations")}
                  >
                    <Link href="/dashboard/invitations">
                      <MailPlus />
                      <span>Invitations</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ) : null}
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  isActive={pathname.startsWith("/dashboard/settings/organization")}
                >
                  <Link href="/dashboard/settings/organization">
                    <Building2 />
                    <span>Organization settings</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              {isOwner ? (
                <SidebarMenuItem>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname.startsWith("/dashboard/settings/roles")}
                  >
                    <Link href="/dashboard/settings/roles">
                      <ShieldCheck />
                      <span>Roles</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ) : null}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="border-t border-sidebar-border">
        <SidebarAccount email={userEmail} />
      </SidebarFooter>
    </Sidebar>
  );
}
