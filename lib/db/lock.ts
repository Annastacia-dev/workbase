import "server-only";

import type { Prisma } from "@prisma/client";

/** Holds other transactions using the same key until this one finishes. */
export async function lock(tx: Prisma.TransactionClient, key: string) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${key}, 0))`;
}
