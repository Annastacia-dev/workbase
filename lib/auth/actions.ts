"use server";

import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth/auth";
import {
  clearSignInAttempts,
  takeEmailAttempt,
  takeIpAttempt,
  takeSignInAttempt,
  TOO_MANY_ATTEMPTS,
} from "@/lib/auth/rate-limit";
import {
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  signupSchema,
} from "@/lib/auth/schema";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { isSuperuser } from "@/lib/auth/superuser";
import { prisma } from "@/lib/db/prisma";
import { emailEnabled } from "@/lib/email/send";
import { endMasquerade } from "@/lib/masquerade/service";

export type AuthActionState = {
  error?: string;
  /** Shown in place of the form once there is nothing left to fill in. */
  notice?: string;
  fieldErrors?: Record<string, string[]>;
};

function authError(error: unknown): AuthActionState {
  if (error instanceof APIError && error.body?.code === "EMAIL_NOT_VERIFIED") {
    return {
      error: "Confirm your email first. We’ve just sent you a new link.",
    };
  }
  if (error instanceof APIError && error.statusCode < 500) {
    return { error: error.message };
  }
  console.error("Authentication failed", error);
  return { error: "Something went wrong. Please try again." };
}

export async function signUp(
  values: unknown
): Promise<AuthActionState | void> {
  const parsed = signupSchema.safeParse(values);
  if (!parsed.success) {
    return {
      error: "Please correct the highlighted fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  if (!(await takeIpAttempt("sign-up"))) return { error: TOO_MANY_ATTEMPTS };

  try {
    await auth.api.signUpEmail({
      body: {
        name: parsed.data.fullName,
        email: parsed.data.email,
        password: parsed.data.password,
      },
      headers: await headers(),
    });
  } catch (error) {
    return authError(error);
  }

  if (emailEnabled) {
    return {
      notice: `We’ve sent a link to ${parsed.data.email}. Open it to confirm your email, then sign in.`,
    };
  }
  redirect("/pending");
}

export async function signIn(
  values: unknown
): Promise<AuthActionState | void> {
  const parsed = loginSchema.safeParse(values);
  if (!parsed.success) {
    return {
      error: "Please correct the highlighted fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  if (!(await takeSignInAttempt(parsed.data.email))) {
    return { error: TOO_MANY_ATTEMPTS };
  }

  let destination: string;
  try {
    const { user } = await auth.api.signInEmail({
      body: parsed.data,
      headers: await headers(),
    });

    await clearSignInAttempts(parsed.data.email);

    if (await isSuperuser(user.id)) {
      destination = "/admin";
    } else {
      const membership = await prisma.membership.findFirst({
        where: { userId: user.id },
        select: { id: true },
      });
      destination = membership ? "/dashboard" : "/pending";
    }
  } catch (error) {
    return authError(error);
  }

  redirect(destination);
}

export async function requestPasswordReset(
  values: unknown
): Promise<AuthActionState> {
  const parsed = forgotPasswordSchema.safeParse(values);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { email } = parsed.data;
  if (!(await takeEmailAttempt("reset", email))) {
    return { error: TOO_MANY_ATTEMPTS };
  }

  try {
    await auth.api.requestPasswordReset({ body: { email } });
  } catch (error) {
    return authError(error);
  }
  // The same answer either way, so this can't be used to look up accounts.
  return {
    notice: `If ${email} has a Workbase account, we’ve sent it a link to choose a new password. The link works for one hour.`,
  };
}

export async function resetPassword(values: unknown): Promise<AuthActionState> {
  const parsed = resetPasswordSchema.safeParse(values);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (!(await takeIpAttempt("reset"))) return { error: TOO_MANY_ATTEMPTS };

  const { token, password } = parsed.data;
  try {
    await auth.api.resetPassword({ body: { token, newPassword: password } });
  } catch (error) {
    if (error instanceof APIError && error.body?.code === "INVALID_TOKEN") {
      return {
        error: "This link has expired or was already used. Ask for a new one.",
      };
    }
    return authError(error);
  }
  return {
    notice: "Your password is changed. You can sign in with the new one now.",
  };
}

export async function verifyEmail(token: string): Promise<AuthActionState> {
  if (!(await takeIpAttempt("verify"))) return { error: TOO_MANY_ATTEMPTS };
  try {
    await auth.api.verifyEmail({ query: { token: String(token) } });
  } catch (error) {
    if (error instanceof APIError && error.statusCode < 500) {
      return {
        error: "This link has expired. Sign in and we’ll send you a new one.",
      };
    }
    return authError(error);
  }
  return { notice: "Your email is confirmed. You can sign in now." };
}

export async function signOut() {
  const user = await getAuthenticatedUser();
  if (user) await endMasquerade(prisma, user.sessionId);
  await auth.api.signOut({ headers: await headers() });
  redirect("/login");
}
