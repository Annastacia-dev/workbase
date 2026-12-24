import type { Metadata } from "next";

import { signOut } from "@/lib/auth/actions";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { findInvitation } from "@/lib/invitations/service";
import { AuthCard } from "@/components/auth-card";
import { Button } from "@/components/ui/button";

import { AcceptForm } from "./accept-form";

export const metadata: Metadata = { title: "Accept your invitation" };

export default async function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const [invitation, user] = await Promise.all([
    findInvitation(prisma, token),
    getAuthenticatedUser(),
  ]);

  if (!invitation) {
    return (
      <AuthCard
        title="This invitation doesn’t work"
        description="It has expired, was canceled, or was already used. Ask the person who invited you for a new one."
        footer={{ href: "/login", label: "Go to sign in" }}
      />
    );
  }

  const { email, organization, role } = invitation;
  const title = `Join ${organization.name}`;

  if (user && user.email !== email) {
    return (
      <AuthCard
        title={title}
        description={`This invitation is for ${email}, but you’re signed in as ${user.email}. Sign out, then open the link again.`}
      >
        <form action={signOut}>
          <Button type="submit" variant="outline">
            Sign out
          </Button>
        </form>
      </AuthCard>
    );
  }

  const hasAccount =
    !user && (await prisma.user.count({ where: { email } })) > 0;
  const next = user
    ? "Accept to open your workspace."
    : hasAccount
      ? "Enter your Workbase password to accept."
      : "Create your account to accept.";

  return (
    <AuthCard
      title={title}
      description={`You’re invited as ${role.name}, using ${email}. ${next}`}
      footer={
        hasAccount
          ? { href: "/forgot-password", label: "Forgot your password?" }
          : undefined
      }
    >
      <AcceptForm
        token={token}
        mode={user ? "signed-in" : hasAccount ? "existing" : "new"}
      />
    </AuthCard>
  );
}
