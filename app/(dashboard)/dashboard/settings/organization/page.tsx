import type { Metadata } from "next";

import {
  canManageOrganization,
  getCurrentOrg,
} from "@/lib/auth/get-current-org";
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
  const canEdit = canManageOrganization(role);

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
              : "Only owners and admins can edit these details."}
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
