"use server";

import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth/auth";
import { loginSchema, signupSchema } from "@/lib/auth/schema";
import { isSuperuser } from "@/lib/auth/superuser";
import { prisma } from "@/lib/db/prisma";

export type AuthActionState = {
  error?: string;
  fieldErrors?: Record<string, string[]>;
};

function authError(error: unknown): AuthActionState {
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

  let destination: string;
  try {
    const { user } = await auth.api.signInEmail({
      body: parsed.data,
      headers: await headers(),
    });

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

export async function signOut() {
  await auth.api.signOut({ headers: await headers() });
  redirect("/login");
}
