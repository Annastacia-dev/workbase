import type { Metadata } from "next";

import { assignRoleAction } from "@/lib/roles/actions";
import { can, PERMISSIONS } from "@/lib/roles/permissions";
import { getRolesAndMembers } from "@/lib/roles/queries";
import { MemberRow } from "@/components/member-row";
import { PageHeader } from "@/components/page-header";
import { RoleDialog } from "@/components/role-dialog";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = { title: "Roles" };

export default async function RolesPage() {
  const { organization, roles, members } = await getRolesAndMembers();
  const roleOptions = roles.map(({ id, name }) => ({ id, name }));

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <PageHeader
        title="Roles"
        description="Decide what each role can do, and who has it. Everyone can see the employee list and org chart."
      >
        <RoleDialog />
      </PageHeader>

      <ul className="divide-y rounded-xl border">
        {roles.map((role) => {
          const allowed = PERMISSIONS.filter((item) => can(role, item.value));
          const count = role._count.memberships;
          return (
            <li key={role.id} className="flex items-center gap-4 p-4 text-sm">
              <div className="min-w-0 flex-1">
                <p className="font-medium">
                  {role.name}
                  <span className="font-normal text-muted-foreground">
                    {" · "}
                    {count === 1 ? "1 member" : `${count} members`}
                  </span>
                </p>
                <p className="mt-0.5 text-muted-foreground">
                  {role.isOwner
                    ? "Can do everything, including managing roles. This role can’t be changed."
                    : allowed.map((item) => item.label).join(" · ") ||
                      "View only"}
                </p>
              </div>
              {role.isOwner ? null : (
                <RoleDialog
                  role={{
                    id: role.id,
                    name: role.name,
                    permissions: role.permissions,
                  }}
                />
              )}
            </li>
          );
        })}
      </ul>

      <Card>
        <CardHeader>
          <CardTitle>Members</CardTitle>
          <CardDescription>
            People who can sign in to {organization.name}. Add people
            from Invitations. Marking an employee as left ends their access.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="divide-y">
            {members.map((member) => (
              <MemberRow
                key={member.id}
                organizationId={organization.id}
                organizationName={organization.name}
                membershipId={member.id}
                roleId={member.roleId}
                roles={roleOptions}
                changeRoleAction={assignRoleAction}
                fullName={member.user.fullName}
                email={member.user.email}
              />
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
