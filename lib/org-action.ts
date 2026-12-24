import "server-only";

import type { Permission, Prisma, Role } from "@prisma/client";
import { revalidatePath } from "next/cache";
import type { z } from "zod";

import { getCurrentOrg } from "@/lib/auth/get-current-org";
import { withTenantContext } from "@/lib/db/tenant-context";
import { RuleError } from "@/lib/errors";
import { can } from "@/lib/roles/permissions";

export type OrgActionState = { error?: string };

/** Checks permission and input, then runs a change in the caller's organization. */
export async function runOrgChange<S extends z.ZodType, R>(
  requires: Permission | "OWNER",
  schema: S,
  values: unknown,
  change: (
    tx: Prisma.TransactionClient,
    organizationId: string,
    input: z.output<S>,
    actor: { userId: string; role: Role }
  ) => Promise<R>
): Promise<OrgActionState & { result?: R }> {
  const { organization, role, user } = await getCurrentOrg();
  const allowed = requires === "OWNER" ? role.isOwner : can(role, requires);
  if (!allowed) {
    return { error: "Your role doesn’t allow this change." };
  }
  const parsed = schema.safeParse(values);
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  try {
    const result = await withTenantContext(user.id, (tx) =>
      change(tx, organization.id, parsed.data, { userId: user.id, role })
    );
    revalidatePath("/dashboard", "layout");
    return { result };
  } catch (error) {
    if (error instanceof RuleError) return { error: error.message };
    console.error("Organization change failed", error);
    return { error: "Something went wrong. Please try again." };
  }
}
