import "server-only";

import { redirect } from "next/navigation";

import { getCurrentOrg } from "@/lib/auth/get-current-org";
import { prisma } from "@/lib/db/prisma";
import { formatDate } from "@/lib/employees/constants";
import { canGrant } from "@/lib/invitations/service";
import { can, leastAccess } from "@/lib/roles/permissions";
import { ROLE_ORDER } from "@/lib/roles/queries";

/** The roles the signed-in person may invite others to. */
export async function getInvitableRoles() {
  const { organization, role } = await getCurrentOrg();
  const roles = await prisma.role.findMany({
    where: { organizationId: organization.id },
    orderBy: ROLE_ORDER,
  });
  const allowed = roles.filter((item) => canGrant(role, item));
  return {
    roles: allowed.map(({ id, name }) => ({ id, name })),
    defaultRoleId: leastAccess(allowed)?.id ?? "",
  };
}

/** For people who manage employees. Everyone else goes to the dashboard. */
export async function getInvitations() {
  const { organization, role } = await getCurrentOrg();
  if (!can(role, "MANAGE_EMPLOYEES")) redirect("/dashboard");

  const [invitations, invitable] = await Promise.all([
    prisma.invitation.findMany({
      where: { organizationId: organization.id },
      orderBy: { createdAt: "desc" },
      include: { role: { select: { name: true } } },
    }),
    getInvitableRoles(),
  ]);
  return { organization, invitations, ...invitable };
}

export function invitationDetail(invitation: {
  expiresAt: Date;
  role: { name: string };
}) {
  const expired = invitation.expiresAt <= new Date();
  return `${invitation.role.name} · ${expired ? "Expired" : "Expires"} ${formatDate(invitation.expiresAt)}`;
}
