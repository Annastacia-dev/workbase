import "server-only";

import type { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import type { z } from "zod";

import { canManagePeople, getCurrentOrg } from "@/lib/auth/get-current-org";
import { withTenantContext } from "@/lib/db/tenant-context";
import { RuleError } from "@/lib/errors";

export type PeopleActionState = { error?: string };

/** Checks permission and input, then runs a change in the caller's organization. */
export async function runPeopleChange<S extends z.ZodType, R>(
  schema: S,
  values: unknown,
  change: (
    tx: Prisma.TransactionClient,
    organizationId: string,
    input: z.output<S>
  ) => Promise<R>
): Promise<PeopleActionState & { result?: R }> {
  const { organization, role, user } = await getCurrentOrg();
  if (!canManagePeople(role)) {
    return { error: "Only owners, admins and HR managers can make changes." };
  }
  const parsed = schema.safeParse(values);
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  try {
    const result = await withTenantContext(user.id, (tx) =>
      change(tx, organization.id, parsed.data)
    );
    revalidatePath("/dashboard", "layout");
    return { result };
  } catch (error) {
    if (error instanceof RuleError) return { error: error.message };
    console.error("People change failed", error);
    return { error: "Something went wrong. Please try again." };
  }
}
