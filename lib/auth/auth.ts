import "server-only";

import { randomUUID } from "node:crypto";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";

import { prisma } from "@/lib/db/prisma";

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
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
