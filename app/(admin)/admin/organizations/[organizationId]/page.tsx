import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import {
  adminAddOrInviteAction,
  adminCancelInvitationAction,
  adminRenewInvitationAction,
} from "@/lib/invitations/actions";
import { invitationDetail } from "@/lib/invitations/queries";
import { visitTime } from "@/lib/masquerade/visit-time";
import { updateMemberRoleAction } from "@/lib/members/actions";
import { getOrganizationWithMembers } from "@/lib/organizations/admin-queries";
import {
  companyTypeLabel,
  countryLabel,
  structureLabel,
} from "@/lib/organizations/constants";
import { leastAccess } from "@/lib/roles/permissions";
import { OrgAvatar } from "@/components/brand/org-avatar";
import { InvitationRow } from "@/components/invitation-row";
import { InviteForm } from "@/components/invite-form";
import { MasqueradeForm } from "@/components/masquerade-form";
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

  const { invitations, masquerades, memberships, roles } = organization;
  const hasOwner = memberships.some((member) => member.role.isOwner);
  const ownerRole = roles.find((role) => role.isOwner) ?? roles[0];
  const basicRole = leastAccess(roles) ?? ownerRole;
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
            Anyone with a Workbase account is added straight away. Everyone else
            gets an invitation. Each person can belong to one organization.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <InviteForm
            action={adminAddOrInviteAction}
            organizationId={organization.id}
            roles={roleOptions}
            defaultRoleId={hasOwner ? basicRole.id : ownerRole.id}
            nextRoleId={basicRole.id}
          />
        </CardContent>
      </Card>

      {invitations.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Open invitations</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {invitations.map((invitation) => (
                <InvitationRow
                  key={invitation.id}
                  id={invitation.id}
                  organizationId={organization.id}
                  email={invitation.email}
                  detail={invitationDetail(invitation)}
                  renewAction={adminRenewInvitationAction}
                  cancelAction={adminCancelInvitationAction}
                />
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Masquerade</CardTitle>
          <CardDescription>
            Use Workbase as someone in {organization.name} would, for up to two
            hours. Changes you make there are real, and each visit is recorded
            here.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6">
          <MasqueradeForm roles={roleOptions} />
          {masquerades.length > 0 ? (
            <div>
              <h3 className="text-sm font-medium">Recent visits</h3>
              <ul className="mt-2 divide-y text-sm">
                {masquerades.map((visit) => (
                  <li
                    key={visit.id}
                    className="flex flex-wrap justify-between gap-x-4 py-2"
                  >
                    <span>
                      {visit.user.fullName} as {visit.roleName}
                    </span>
                    <span className="text-muted-foreground tabular-nums">
                      {visitTime(visit, organization.timezone)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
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
