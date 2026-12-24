import "server-only";

import { randomUUID } from "node:crypto";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";

import { isSuperuser } from "@/lib/auth/superuser";
import { prisma } from "@/lib/db/prisma";
import { appUrl, emailEnabled, sendEmail } from "@/lib/email/send";

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    // Without an email service nobody could confirm, so nobody has to.
    requireEmailVerification: emailEnabled,
    revokeSessionsOnPasswordReset: true,
    // The link only went to their inbox, so using it proves the email is theirs.
    onPasswordReset: async ({ user }) => {
      await prisma.user.update({
        where: { id: user.id },
        data: { emailVerified: true },
      });
    },
    sendResetPassword: async ({ user, token }) => {
      // Platform admins reset theirs from the command line. Their address may
      // not be a real inbox, or may be someone else's.
      if (await isSuperuser(user.id)) return;
      await sendEmail({
        to: user.email,
        subject: "Reset your Workbase password",
        text: "Someone asked to reset your Workbase password. If it was you, choose a new one within the next hour. If not, you can ignore this email.",
        action: {
          label: "Choose a new password",
          url: appUrl(`/reset-password?token=${encodeURIComponent(token)}`),
        },
      });
    },
  },
  emailVerification: {
    sendOnSignIn: true,
    expiresIn: 60 * 60 * 24,
    sendVerificationEmail: async ({ user, token }) => {
      await sendEmail({
        to: user.email,
        subject: "Confirm your email for Workbase",
        text: "Confirm this is your email address to finish setting up your Workbase account. The link works for 24 hours.",
        action: {
          label: "Confirm email",
          url: appUrl(`/verify-email?token=${encodeURIComponent(token)}`),
        },
      });
    },
  },
  session: {
    // For sign-up and "Remember me". Without it, a sign-in session ends when
    // the browser closes, or after a day.
    expiresIn: 60 * 60 * 24 * 30,
  },
  user: {
    fields: { name: "fullName" },
  },
  advanced: {
    // "User".id is a uuid column.
    database: { generateId: () => randomUUID() },
  },
  // Must stay last so server actions can set the session cookie.
  plugins: [nextCookies()],
});
