import "server-only";

import type { Prisma } from "@prisma/client";
import { redirect } from "next/navigation";

import { getCurrentOrg } from "@/lib/auth/get-current-org";
import { prisma } from "@/lib/db/prisma";

export const ROLE_ORDER = [
  { isOwner: "desc" },
  { name: "asc" },
] satisfies Prisma.RoleOrderByWithRelationInput[];

/** For owners only. Everyone else goes back to the dashboard. */
export async function getRolesAndMembers() {
  const { organization, role } = await getCurrentOrg();
  if (!role.isOwner) redirect("/dashboard");

  const where = { organizationId: organization.id };
  const [roles, members] = await Promise.all([
    prisma.role.findMany({
      where,
      orderBy: ROLE_ORDER,
      include: { _count: { select: { memberships: true } } },
    }),
    prisma.membership.findMany({
      where,
      orderBy: { user: { fullName: "asc" } },
      include: { user: { select: { fullName: true, email: true } } },
    }),
  ]);
  return { organization, roles, members };
}
