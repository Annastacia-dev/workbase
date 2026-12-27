import "server-only";

import { cache } from "react";
import { headers } from "next/headers";

import { auth } from "@/lib/auth/auth";

export type AuthenticatedUser = {
  id: string;
  email: string | null;
  sessionId: string;
};

export const getAuthenticatedUser = cache(
  async (): Promise<AuthenticatedUser | null> => {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) {
      return null;
    }

    return {
      id: session.user.id,
      email: session.user.email,
      sessionId: session.session.id,
    };
  }
);
