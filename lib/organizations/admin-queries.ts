import "server-only";

import { requireSuperuser } from "@/lib/auth/superuser";
import { prisma } from "@/lib/db/prisma";
import { withTenantContext } from "@/lib/db/tenant-context";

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
        memberships: {
          orderBy: { createdAt: "asc" },
          include: { user: { select: { fullName: true, email: true } } },
        },
      },
    })
  );
}
