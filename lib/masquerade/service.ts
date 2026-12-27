import "server-only";

import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/db/prisma";
import { RuleError } from "@/lib/errors";

const DURATION_MS = 2 * 60 * 60 * 1000;

const isOpen = (sessionId: string) => ({
  sessionId,
  endedAt: null,
  expiresAt: { gt: new Date() },
});

/** Callers must check that the session belongs to a platform admin. */
export function findMasquerade(sessionId: string) {
  return prisma.masquerade.findFirst({
    where: { ...isOpen(sessionId), roleId: { not: null } },
    orderBy: { startedAt: "desc" },
    include: {
      role: true,
      organization: {
        include: { domains: { orderBy: { domain: "asc" } } },
      },
    },
  });
}

export async function endMasquerade(
  tx: Prisma.TransactionClient,
  sessionId: string
) {
  await tx.masquerade.updateMany({
    where: isOpen(sessionId),
    data: { endedAt: new Date() },
  });
}

/** Ends any other masquerade in this session first. */
export async function startMasquerade(
  tx: Prisma.TransactionClient,
  user: { id: string; sessionId: string },
  roleId: string
) {
  const role = await tx.role.findUnique({ where: { id: roleId } });
  if (!role) throw new RuleError("That role no longer exists. Choose another.");

  await endMasquerade(tx, user.sessionId);
  await tx.masquerade.create({
    data: {
      sessionId: user.sessionId,
      userId: user.id,
      organizationId: role.organizationId,
      roleId: role.id,
      roleName: role.name,
      expiresAt: new Date(Date.now() + DURATION_MS),
    },
  });
}
