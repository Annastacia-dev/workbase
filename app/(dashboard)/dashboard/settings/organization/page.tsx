import type { Metadata } from "next";

import { getCurrentOrg } from "@/lib/auth/get-current-org";
import { can } from "@/lib/roles/permissions";
import { PageHeader } from "@/components/page-header";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { OrganizationSettingsForm } from "./organization-settings-form";

export const metadata: Metadata = {
  title: "Organization settings",
};

export default async function OrganizationSettingsPage() {
  const { organization, role } = await getCurrentOrg();
  const canEdit = can(role, "MANAGE_ORGANIZATION");

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <PageHeader
        title="Organization settings"
        description="These details apply to everyone in your organization."
      />
      <Card>
        <CardHeader>
          <CardTitle>{organization.name}</CardTitle>
          <CardDescription>
            {canEdit
              ? "Keep your company profile up to date."
              : "Your role can see these details but not edit them."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <OrganizationSettingsForm
            organization={organization}
            canEdit={canEdit}
          />
        </CardContent>
      </Card>
    </div>
  );
}
