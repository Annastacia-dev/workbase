import "server-only";

import { createHash } from "node:crypto";
import { headers } from "next/headers";

import { prisma } from "@/lib/db/prisma";

const MINUTE = 60;

export const TOO_MANY_ATTEMPTS =
  "Too many attempts. Wait a few minutes, then try again.";

// Keys hold emails and IP addresses, so only their hashes are stored.
function hashKey(key: string) {
  return createHash("sha256").update(key).digest("hex");
}

/** Counts one attempt and returns whether it is within the limit. */
export async function takeAttempt(
  key: string,
  { max, seconds }: { max: number; seconds: number }
): Promise<boolean> {
  const [{ count }] = await prisma.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimit" ("key", "count", "resetAt")
    VALUES (
      ${hashKey(key)}, 1,
      (now() AT TIME ZONE 'UTC') + make_interval(secs => ${seconds}::int)
    )
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE
        WHEN "RateLimit"."resetAt" <= (now() AT TIME ZONE 'UTC') THEN 1
        ELSE "RateLimit"."count" + 1
      END,
      "resetAt" = CASE
        WHEN "RateLimit"."resetAt" <= (now() AT TIME ZONE 'UTC')
          THEN EXCLUDED."resetAt"
        ELSE "RateLimit"."resetAt"
      END
    RETURNING "count"`;

  // Clear out old rows now and then.
  if (Math.random() < 0.02) {
    await prisma.rateLimit.deleteMany({
      where: { resetAt: { lt: new Date() } },
    });
  }
  return count <= max;
}

/** The first address is the visitor's on Vercel, which overwrites the header. */
async function clientIp() {
  const forwarded = (await headers()).get("x-forwarded-for");
  return forwarded?.split(",")[0].trim() || "unknown";
}

/** Many people can share one office connection, so this limit is generous. */
export async function takeIpAttempt(action: string) {
  return takeAttempt(`${action}:ip:${await clientIp()}`, {
    max: 100,
    seconds: 15 * MINUTE,
  });
}

/**
 * Slows down password guessing. The tight limit is per email and address, so
 * a stranger can't easily lock someone out of their own account.
 */
export async function takeSignInAttempt(email: string) {
  const ip = await clientIp();
  const results = await Promise.all([
    takeIpAttempt("sign-in"),
    takeAttempt(`sign-in:${email}:${ip}`, { max: 10, seconds: 15 * MINUTE }),
    takeAttempt(`sign-in:${email}`, { max: 100, seconds: 60 * MINUTE }),
  ]);
  return results.every(Boolean);
}

export async function clearSignInAttempts(email: string) {
  const ip = await clientIp();
  await prisma.rateLimit.deleteMany({
    where: { key: hashKey(`sign-in:${email}:${ip}`) },
  });
}

export async function takeEmailAttempt(action: string, email: string) {
  const results = await Promise.all([
    takeIpAttempt(action),
    takeAttempt(`${action}:${email}`, { max: 5, seconds: 60 * MINUTE }),
  ]);
  return results.every(Boolean);
}
