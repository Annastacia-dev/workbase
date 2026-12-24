import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { updateMemberRoleAction } from "@/lib/members/actions";
import { getOrganizationWithMembers } from "@/lib/organizations/admin-queries";
import {
  companyTypeLabel,
  countryLabel,
  structureLabel,
} from "@/lib/organizations/constants";
import { AddMemberForm } from "@/components/add-member-form";
import { OrgAvatar } from "@/components/brand/org-avatar";
import { MemberRow } from "@/components/member-row";
import { PageHeader } from "@/components/page-header";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Organization",
};

export default async function AdminOrganizationPage({
  params,
}: {
  params: Promise<{ organizationId: string }>;
}) {
  const { organizationId } = await params;
  const organization = await getOrganizationWithMembers(organizationId);

  if (!organization) {
    notFound();
  }

  const { memberships, roles } = organization;
  const hasOwner = memberships.some((member) => member.role.isOwner);
  const ownerRole = roles.find((role) => role.isOwner) ?? roles[0];
  // Suggest the role with the least access.
  const basicRole = roles
    .filter((role) => !role.isOwner)
    .reduce(
      (least, role) =>
        least.isOwner || role.permissions.length < least.permissions.length
          ? role
          : least,
      ownerRole
    );
  const roleOptions = roles.map(({ id, name }) => ({ id, name }));
  const countries =
    organization.countries.length > 0
      ? organization.countries
      : [organization.country];
  const details = [
    organization.companyType ? companyTypeLabel(organization.companyType) : null,
    structureLabel(organization.structure),
    countries.map(countryLabel).join(", "),
    organization.domains.map((item) => item.domain).join(", "),
  ].filter(Boolean);

  return (
    <div className="flex w-full max-w-4xl flex-col gap-6">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href="/admin">All organizations</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{organization.name}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="flex items-center gap-4">
        <OrgAvatar name={organization.name} className="size-14 text-lg" />
        <PageHeader
          title={organization.name}
          description={details.join(" · ")}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Add a member</CardTitle>
          <CardDescription>
            They need a Workbase account first. Each person can belong to one
            organization.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AddMemberForm
            organizationId={organization.id}
            roles={roleOptions}
            defaultRoleId={hasOwner ? basicRole.id : ownerRole.id}
            nextRoleId={basicRole.id}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Members</CardTitle>
          <CardDescription>
            {hasOwner
              ? "Owners choose what each role can do from their own settings."
              : "This organization has no owner yet. Add one so they can manage its settings."}
          </CardDescription>
        </CardHeader>
        {memberships.length > 0 ? (
          <CardContent>
            <ul className="divide-y">
              {memberships.map((member) => (
                <MemberRow
                  key={member.id}
                  organizationId={organization.id}
                  organizationName={organization.name}
                  membershipId={member.id}
                  roleId={member.roleId}
                  roles={roleOptions}
                  changeRoleAction={updateMemberRoleAction}
                  removable
                  fullName={member.user.fullName}
                  email={member.user.email}
                />
              ))}
            </ul>
          </CardContent>
        ) : null}
      </Card>
    </div>
  );
}
