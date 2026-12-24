import "server-only";

import type { Prisma } from "@prisma/client";

import { lock } from "@/lib/db/lock";
import { RuleError } from "@/lib/errors";
import type {
  RemoveMemberInput,
  UpdateMemberRoleInput,
} from "@/lib/members/schema";

/** Role and member changes in an organization run one at a time. */
export function lockMembers(tx: Prisma.TransactionClient, organizationId: string) {
  return lock(tx, `member-org:${organizationId}`);
}

export async function getRole(
  tx: Prisma.TransactionClient,
  organizationId: string,
  roleId: string
) {
  const role = await tx.role.findFirst({ where: { id: roleId, organizationId } });
  if (!role) throw new RuleError("This role no longer exists.");
  return role;
}

async function getMembership(
  tx: Prisma.TransactionClient,
  organizationId: string,
  membershipId: string
) {
  const membership = await tx.membership.findFirst({
    where: { id: membershipId, organizationId },
    include: { role: true },
  });
  if (!membership) {
    throw new RuleError("This person is no longer a member.");
  }
  return membership;
}

async function assertAnotherOwner(
  tx: Prisma.TransactionClient,
  organizationId: string,
  membershipId: string
) {
  const otherOwners = await tx.membership.count({
    where: { organizationId, role: { isOwner: true }, id: { not: membershipId } },
  });
  if (otherOwners === 0) {
    throw new RuleError(
      "An organization needs at least one owner. Make someone else an owner first."
    );
  }
}

/**
 * Links employees who are still working here to the member with the same email.
 * Call it after a change to either side.
 */
export async function linkEmployees(
  tx: Prisma.TransactionClient,
  organizationId: string
) {
  const unlinked = await tx.employee.findMany({
    where: {
      organizationId,
      userId: null,
      email: { not: null },
      status: { not: "LEFT" },
    },
    select: { id: true, email: true },
  });
  const members = await tx.membership.findMany({
    where: {
      organizationId,
      user: {
        email: { in: unlinked.map((employee) => employee.email!) },
        employees: { none: { organizationId } },
      },
    },
    select: { userId: true, user: { select: { email: true } } },
  });
  for (const { userId, user } of members) {
    await tx.employee.updateMany({
      where: { organizationId, email: user.email, userId: null },
      data: { userId },
    });
  }
}

export async function addMember(
  tx: Prisma.TransactionClient,
  {
    organizationId,
    email,
    roleId,
  }: { organizationId: string; email: string; roleId: string }
) {
  const organization = await tx.organization.findUnique({
    where: { id: organizationId },
    select: { id: true },
  });
  if (!organization) {
    throw new RuleError("This organization no longer exists.");
  }

  await lockMembers(tx, organizationId);
  await getRole(tx, organizationId, roleId);

  // Better Auth stores emails in lowercase, and the schema lowercases this one.
  const user = await tx.user.findUnique({ where: { email } });
  if (!user) {
    throw new RuleError(
      "No account uses this email. Ask them to sign up first, then add them."
    );
  }

  await createMembership(tx, organizationId, roleId, user);
}

/** Makes a user a member, and links their employee record if they have one. */
export async function createMembership(
  tx: Prisma.TransactionClient,
  organizationId: string,
  roleId: string,
  user: { id: string; email: string; isSuperuser: boolean }
) {
  if (user.isSuperuser) {
    throw new RuleError("Platform admins can’t join an organization.");
  }

  // v1 allows one organization per user.
  await lock(tx, `member-user:${user.id}`);
  const existing = await tx.membership.findFirst({
    where: { userId: user.id },
    include: { organization: { select: { name: true } } },
  });
  if (existing) {
    throw new RuleError(
      existing.organizationId === organizationId
        ? "This person is already a member."
        : `This person already belongs to ${existing.organization.name}.`
    );
  }

  await tx.membership.create({
    data: { userId: user.id, organizationId, roleId },
  });
  await tx.invitation.deleteMany({
    where: { organizationId, email: user.email },
  });
  await linkEmployees(tx, organizationId);
}

export async function updateMemberRole(
  tx: Prisma.TransactionClient,
  { organizationId, membershipId, roleId }: UpdateMemberRoleInput
) {
  await lockMembers(tx, organizationId);
  const membership = await getMembership(tx, organizationId, membershipId);

  const role = await getRole(tx, organizationId, roleId);

  if (membership.role.isOwner && !role.isOwner) {
    await assertAnotherOwner(tx, organizationId, membershipId);
  }

  await tx.membership.update({
    where: { id: membership.id },
    data: { roleId },
  });
}

export async function removeMember(
  tx: Prisma.TransactionClient,
  { organizationId, membershipId }: RemoveMemberInput
) {
  await lockMembers(tx, organizationId);
  const membership = await getMembership(tx, organizationId, membershipId);

  if (membership.role.isOwner) {
    await assertAnotherOwner(tx, organizationId, membershipId);
  }

  await tx.employee.updateMany({
    where: { organizationId, userId: membership.userId },
    data: { userId: null },
  });
  await tx.membership.delete({ where: { id: membership.id } });
}
