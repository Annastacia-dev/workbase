import "server-only";

import type { Prisma } from "@prisma/client";

import { RuleError } from "@/lib/errors";
import { lockMembers } from "@/lib/members/service";
import type { RoleInput } from "@/lib/roles/schema";

type Tx = Prisma.TransactionClient;

async function getEditableRole(tx: Tx, organizationId: string, id: string) {
  const role = await tx.role.findFirst({
    where: { id, organizationId },
    include: { _count: { select: { memberships: true, invitations: true } } },
  });
  if (!role) throw new RuleError("This role no longer exists.");
  if (role.isOwner) throw new RuleError("The owner role can’t be changed.");
  return role;
}

export async function saveRole(
  tx: Tx,
  organizationId: string,
  { id, name, permissions }: RoleInput
) {
  await lockMembers(tx, organizationId);
  if (id) await getEditableRole(tx, organizationId, id);

  const sameName = await tx.role.count({
    where: {
      organizationId,
      name: { equals: name, mode: "insensitive" },
      NOT: { id: id ?? "" },
    },
  });
  if (sameName) throw new RuleError("Another role already has this name.");

  if (id) {
    await tx.role.update({ where: { id }, data: { name, permissions } });
  } else {
    await tx.role.create({ data: { organizationId, name, permissions } });
  }
}

export async function deleteRole(tx: Tx, organizationId: string, id: string) {
  await lockMembers(tx, organizationId);
  const role = await getEditableRole(tx, organizationId, id);
  if (role._count.memberships > 0) {
    throw new RuleError("Give the people with this role another one first.");
  }
  if (role._count.invitations > 0) {
    throw new RuleError("Cancel the invitations to this role first.");
  }
  await tx.role.delete({ where: { id } });
}
