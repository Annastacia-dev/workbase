"use server";

import { randomUUID } from "node:crypto";
import { APIError } from "better-auth/api";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth/auth";
import {
  clearSignInAttempts,
  takeAttempt,
  takeIpAttempt,
  takeSignInAttempt,
  TOO_MANY_ATTEMPTS,
} from "@/lib/auth/rate-limit";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { requireSuperuser } from "@/lib/auth/superuser";
import { prisma } from "@/lib/db/prisma";
import { withTenantContext } from "@/lib/db/tenant-context";
import { appUrl, sendEmail } from "@/lib/email/send";
import { RuleError } from "@/lib/errors";
import {
  acceptExistingSchema,
  acceptNewSchema,
  adminInvitationIdSchema,
  adminInviteSchema,
  inviteFormSchema,
} from "@/lib/invitations/schema";
import {
  acceptInvitation,
  cancelInvitation,
  createInvitation,
  findInvitation,
  renewInvitation,
  type Inviter,
} from "@/lib/invitations/service";
import { addMember } from "@/lib/members/service";
import { runOrgChange } from "@/lib/org-action";
import { idSchema } from "@/lib/structure/schema";

export type InviteResult = {
  error?: string;
  message?: string;
  /** Present when the email wasn't sent, so the link has to be shared by hand. */
  link?: string;
};

type Created = Awaited<ReturnType<typeof createInvitation>>;

async function deliver({ invitation, token }: Created): Promise<InviteResult> {
  const { email, organization, tokenHash } = invitation;
  const link = appUrl(`/invite/${token}`);
  const sent =
    (await takeAttempt(`invite:${invitation.organizationId}`, {
      max: 200,
      seconds: 60 * 60,
    })) &&
    (await sendEmail({
      to: email,
      subject: `Join ${organization.name} on Workbase`,
      text: `${organization.name} has invited you to Workbase, where it manages its people operations. The invitation works for 7 days.`,
      action: { label: "Accept invitation", url: link },
    }));
  if (!sent) {
    return { message: `Send this link to ${email}. It works for 7 days.`, link };
  }
  await prisma.invitation.updateMany({
    where: { tokenHash },
    data: { emailedAt: new Date() },
  });
  return { message: `Invitation sent to ${email}.` };
}

export async function inviteAction(values: unknown): Promise<InviteResult> {
  const { error, result } = await runOrgChange(
    "MANAGE_EMPLOYEES",
    inviteFormSchema,
    values,
    (tx, organizationId, input, { userId, role }) =>
      createInvitation(tx, organizationId, input, { userId, access: role })
  );
  return result ? deliver(result) : { error };
}

export async function renewInvitationAction(
  values: unknown
): Promise<InviteResult> {
  const { error, result } = await runOrgChange(
    "MANAGE_EMPLOYEES",
    idSchema,
    values,
    (tx, organizationId, { id }, { userId, role }) =>
      renewInvitation(tx, organizationId, id, { userId, access: role })
  );
  return result ? deliver(result) : { error };
}

export async function cancelInvitationAction(
  values: unknown
): Promise<InviteResult> {
  const { error } = await runOrgChange(
    "MANAGE_EMPLOYEES",
    idSchema,
    values,
    (tx, organizationId, { id }) => cancelInvitation(tx, organizationId, id)
  );
  return { error };
}

/* Platform admins */

async function runAdminChange<R>(
  organizationId: string,
  change: (
    tx: Parameters<typeof createInvitation>[0],
    inviter: Inviter
  ) => Promise<R>
): Promise<{ error?: string; result?: R }> {
  const { user } = await requireSuperuser();
  try {
    const result = await withTenantContext(user.id, (tx) =>
      change(tx, { userId: user.id, access: { isOwner: true, permissions: [] } })
    );
    revalidatePath("/admin");
    revalidatePath(`/admin/organizations/${organizationId}`);
    return { result };
  } catch (error) {
    if (error instanceof RuleError) return { error: error.message };
    console.error("Admin invitation change failed", error);
    return { error: "Something went wrong. Please try again." };
  }
}

/** Adds an existing account straight away, and invites anyone else. */
export async function adminAddOrInviteAction(
  values: unknown
): Promise<InviteResult> {
  await requireSuperuser();
  const parsed = adminInviteSchema.safeParse(values);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const input = parsed.data;

  const { error, result } = await runAdminChange(
    input.organizationId,
    async (tx, inviter) => {
      if (await tx.user.count({ where: { email: input.email } })) {
        await addMember(tx, input);
        return "added" as const;
      }
      return createInvitation(tx, input.organizationId, input, inviter);
    }
  );
  if (result === "added") return { message: `Added ${input.email}.` };
  return result ? deliver(result) : { error };
}

export async function adminRenewInvitationAction(
  values: unknown
): Promise<InviteResult> {
  await requireSuperuser();
  const parsed = adminInvitationIdSchema.safeParse(values);
  if (!parsed.success) return { error: "Choose an invitation." };
  const { id, organizationId } = parsed.data;
  const { error, result } = await runAdminChange(organizationId, (tx, inviter) =>
    renewInvitation(tx, organizationId, id, inviter)
  );
  return result ? deliver(result) : { error };
}

export async function adminCancelInvitationAction(
  values: unknown
): Promise<InviteResult> {
  await requireSuperuser();
  const parsed = adminInvitationIdSchema.safeParse(values);
  if (!parsed.success) return { error: "Choose an invitation." };
  const { id, organizationId } = parsed.data;
  const { error } = await runAdminChange(organizationId, (tx) =>
    cancelInvitation(tx, organizationId, id)
  );
  return { error };
}

/* The person invited */

export type AcceptResult = { error?: string; notice?: string };

async function signInWith(
  email: string,
  password: string
): Promise<AcceptResult & { userId?: string }> {
  if (!(await takeSignInAttempt(email))) return { error: TOO_MANY_ATTEMPTS };
  try {
    const { user } = await auth.api.signInEmail({
      body: { email, password },
      headers: await headers(),
    });
    await clearSignInAttempts(email);
    return { userId: user.id };
  } catch (error) {
    if (error instanceof APIError && error.body?.code === "EMAIL_NOT_VERIFIED") {
      return {
        notice: `We’ve sent a link to ${email} to confirm it’s yours. Open it, then sign in.`,
      };
    }
    if (error instanceof APIError && error.statusCode < 500) {
      return { error: "That password isn’t right." };
    }
    throw error;
  }
}

async function join(token: string, userId: string) {
  await withTenantContext(userId, async (tx) => {
    const user = await tx.user.findUniqueOrThrow({ where: { id: userId } });
    await acceptInvitation(tx, token, user);
  });
}

/**
 * Accepts as whoever is signed in, or signs in to the invited account, or
 * creates it. The email always comes from the invitation, not the browser.
 */
export async function acceptInvitationAction(
  token: string,
  values: unknown
): Promise<AcceptResult> {
  if (!(await takeIpAttempt("invite"))) return { error: TOO_MANY_ATTEMPTS };

  try {
    const invitation = await findInvitation(prisma, String(token));
    if (!invitation) {
      throw new RuleError(
        "This invitation has expired or was already used. Ask for a new one."
      );
    }
    const { email } = invitation;
    const current = await getAuthenticatedUser();

    if (current) {
      await join(token, current.id);
    } else if (await prisma.user.count({ where: { email } })) {
      const parsed = acceptExistingSchema.safeParse(values);
      if (!parsed.success) return { error: parsed.error.issues[0].message };
      const { userId, error } = await signInWith(email, parsed.data.password);
      if (error) return { error };
      if (!userId) {
        return {
          notice: `We’ve sent a link to ${email} to confirm it’s yours. Open it, then open this invitation again.`,
        };
      }
      await join(token, userId);
    } else {
      const parsed = acceptNewSchema.safeParse(values);
      if (!parsed.success) return { error: parsed.error.issues[0].message };
      const { fullName, password } = parsed.data;
      const hash = await (await auth.$context).password.hash(password);
      const id = randomUUID();
      await withTenantContext(id, async (tx) => {
        const user = await tx.user.create({
          data: {
            id,
            email,
            fullName,
            accounts: {
              create: {
                id: randomUUID(),
                accountId: id,
                providerId: "credential",
                password: hash,
              },
            },
          },
        });
        await acceptInvitation(tx, token, user);
      });
      const { userId, ...problem } = await signInWith(email, password);
      if (!userId) return problem;
    }
  } catch (error) {
    if (error instanceof RuleError) return { error: error.message };
    console.error("Accepting an invitation failed", error);
    return { error: "Something went wrong. Please try again." };
  }

  redirect("/dashboard");
}
