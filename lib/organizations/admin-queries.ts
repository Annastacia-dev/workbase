import "server-only";

import { requireSuperuser } from "@/lib/auth/superuser";
import { prisma } from "@/lib/db/prisma";
import { withTenantContext } from "@/lib/db/tenant-context";
import { ROLE_ORDER } from "@/lib/roles/queries";

export async function listOrganizations() {
  await requireSuperuser();

  return prisma.organization.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      domains: { orderBy: { domain: "asc" } },
      _count: { select: { memberships: true } },
    },
  });
}

export async function getOrganizationWithMembers(organizationId: string) {
  const { user } = await requireSuperuser();

  return withTenantContext(user.id, (tx) =>
    tx.organization.findUnique({
      where: { id: organizationId },
      include: {
        domains: { orderBy: { domain: "asc" } },
        roles: { orderBy: ROLE_ORDER },
        masquerades: {
          orderBy: { startedAt: "desc" },
          take: 5,
          include: { user: { select: { fullName: true } } },
        },
        invitations: {
          orderBy: { createdAt: "desc" },
          include: { role: { select: { name: true } } },
        },
        memberships: {
          orderBy: { createdAt: "asc" },
          include: { role: true, user: { select: { fullName: true, email: true } } },
        },
      },
    })
  );
}
