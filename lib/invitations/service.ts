import "server-only";

import { createHash, randomBytes } from "node:crypto";
import type { Permission, Prisma } from "@prisma/client";

import { RuleError } from "@/lib/errors";
import type { InviteInput } from "@/lib/invitations/schema";
import { createMembership, getRole, lockMembers } from "@/lib/members/service";
import { can } from "@/lib/roles/permissions";

type Tx = Prisma.TransactionClient;
type Access = { isOwner: boolean; permissions: Permission[] };

/** Who is inviting. Platform admins count as owners of every organization. */
export type Inviter = { userId: string; access: Access };

const VALID_FOR_DAYS = 7;

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

/** Nobody can invite someone to a role with more access than their own. */
export function canGrant(inviter: Access, role: Access) {
  return (
    inviter.isOwner ||
    (!role.isOwner &&
      role.permissions.every((permission) => can(inviter, permission)))
  );
}

function assertCanGrant(inviter: Inviter, role: Access) {
  if (!canGrant(inviter.access, role)) {
    throw new RuleError("Choose a role with no more access than your own.");
  }
}

function newLink() {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + VALID_FOR_DAYS);
  return {
    token,
    data: { tokenHash: hashToken(token), expiresAt, emailedAt: null },
  };
}

/** Invites someone, replacing any earlier invitation to the same email. */
export async function createInvitation(
  tx: Tx,
  organizationId: string,
  { email, roleId }: InviteInput,
  inviter: Inviter
) {
  await lockMembers(tx, organizationId);
  assertCanGrant(inviter, await getRole(tx, organizationId, roleId));

  const member = await tx.membership.count({
    where: { organizationId, user: { email } },
  });
  if (member) throw new RuleError("This person is already a member.");

  const left = await tx.employee.count({
    where: { organizationId, email, status: "LEFT" },
  });
  if (left) {
    throw new RuleError("This employee is marked as left. Update that first.");
  }

  const { token, data } = newLink();
  const values = { ...data, roleId, invitedById: inviter.userId };
  const invitation = await tx.invitation.upsert({
    where: { organizationId_email: { organizationId, email } },
    create: { ...values, organizationId, email },
    update: values,
    include: { organization: { select: { name: true } } },
  });
  return { invitation, token };
}

/** Makes a fresh link. The old one stops working. */
export async function renewInvitation(
  tx: Tx,
  organizationId: string,
  id: string,
  inviter: Inviter
) {
  const existing = await tx.invitation.findFirst({
    where: { id, organizationId },
  });
  if (!existing) {
    throw new RuleError("This invitation was already used or canceled.");
  }
  return createInvitation(tx, organizationId, existing, inviter);
}

export async function cancelInvitation(
  tx: Tx,
  organizationId: string,
  id: string
) {
  await lockMembers(tx, organizationId);
  await tx.invitation.deleteMany({ where: { id, organizationId } });
}

export function findInvitation(
  db: Pick<Tx, "invitation">,
  token: string
) {
  return db.invitation.findFirst({
    where: { tokenHash: hashToken(token), expiresAt: { gt: new Date() } },
    include: {
      organization: { select: { name: true } },
      role: { select: { name: true } },
    },
  });
}

/** Uses up an invitation and makes the user a member. */
export async function acceptInvitation(
  tx: Tx,
  token: string,
  user: { id: string; email: string; isSuperuser: boolean }
) {
  const found = await findInvitation(tx, token);
  if (found) await lockMembers(tx, found.organizationId);
  // Read again now that nobody else can change it.
  const invitation = found && (await findInvitation(tx, token));
  if (!invitation) {
    throw new RuleError(
      "This invitation has expired or was already used. Ask for a new one."
    );
  }
  if (user.email !== invitation.email) {
    throw new RuleError("This invitation is for a different email address.");
  }

  await createMembership(tx, invitation.organizationId, invitation.roleId, user);
  if (invitation.emailedAt) {
    await tx.user.update({
      where: { id: user.id },
      data: { emailVerified: true },
    });
  }
}
