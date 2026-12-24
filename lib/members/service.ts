import "server-only";

import type { Prisma } from "@prisma/client";

import type {
  AddMemberInput,
  RemoveMemberInput,
  UpdateMemberRoleInput,
} from "@/lib/members/schema";

/** A rule violation whose message is safe to show to the user. */
export class MemberError extends Error {}

/** Serializes concurrent changes to the same user or organization. */
async function lock(tx: Prisma.TransactionClient, key: string) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${key}, 0))`;
}

async function getMembership(
  tx: Prisma.TransactionClient,
  organizationId: string,
  membershipId: string
) {
  const membership = await tx.membership.findFirst({
    where: { id: membershipId, organizationId },
  });
  if (!membership) {
    throw new MemberError("This person is no longer a member.");
  }
  return membership;
}

async function assertAnotherOwner(
  tx: Prisma.TransactionClient,
  organizationId: string,
  membershipId: string
) {
  const otherOwners = await tx.membership.count({
    where: { organizationId, role: "OWNER", id: { not: membershipId } },
  });
  if (otherOwners === 0) {
    throw new MemberError(
      "An organization needs at least one owner. Make someone else an owner first."
    );
  }
}

export async function addMember(
  tx: Prisma.TransactionClient,
  { organizationId, email, role }: AddMemberInput
) {
  const organization = await tx.organization.findUnique({
    where: { id: organizationId },
    select: { id: true },
  });
  if (!organization) {
    throw new MemberError("This organization no longer exists.");
  }

  // Better Auth stores emails in lowercase, and the schema lowercases this one.
  const user = await tx.user.findUnique({ where: { email } });
  if (!user) {
    throw new MemberError(
      "No account uses this email. Ask them to sign up first, then add them."
    );
  }
  if (user.isSuperuser) {
    throw new MemberError("Platform admins can't join an organization.");
  }

  // v1 allows one organization per user.
  await lock(tx, `member-user:${user.id}`);
  const existing = await tx.membership.findFirst({
    where: { userId: user.id },
    include: { organization: { select: { name: true } } },
  });
  if (existing) {
    throw new MemberError(
      existing.organizationId === organizationId
        ? "This person is already a member."
        : `This person already belongs to ${existing.organization.name}.`
    );
  }

  await tx.membership.create({
    data: { userId: user.id, organizationId, role },
  });
}

export async function updateMemberRole(
  tx: Prisma.TransactionClient,
  { organizationId, membershipId, role }: UpdateMemberRoleInput
) {
  await lock(tx, `member-org:${organizationId}`);
  const membership = await getMembership(tx, organizationId, membershipId);

  if (membership.role === "OWNER" && role !== "OWNER") {
    await assertAnotherOwner(tx, organizationId, membershipId);
  }

  await tx.membership.update({
    where: { id: membership.id },
    data: { role },
  });
}

export async function removeMember(
  tx: Prisma.TransactionClient,
  { organizationId, membershipId }: RemoveMemberInput
) {
  await lock(tx, `member-org:${organizationId}`);
  const membership = await getMembership(tx, organizationId, membershipId);

  if (membership.role === "OWNER") {
    await assertAnotherOwner(tx, organizationId, membershipId);
  }

  await tx.membership.delete({ where: { id: membership.id } });
}
