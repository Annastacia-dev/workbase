"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireSuperuser } from "@/lib/auth/superuser";
import { withTenantContext } from "@/lib/db/tenant-context";
import { RuleError } from "@/lib/errors";
import {
  endMasquerade,
  findMasquerade,
  startMasquerade,
} from "@/lib/masquerade/service";

export type MasqueradeState = { error?: string };

export async function startMasqueradeAction(
  _previous: MasqueradeState,
  data: FormData
): Promise<MasqueradeState> {
  const { user } = await requireSuperuser();
  try {
    await withTenantContext(user.id, (tx) =>
      startMasquerade(tx, user, String(data.get("roleId")))
    );
  } catch (error) {
    if (error instanceof RuleError) return { error: error.message };
    console.error("Starting a masquerade failed", error);
    return { error: "Something went wrong. Please try again." };
  }
  // Drops pages the browser kept from another organization or role.
  revalidatePath("/", "layout");
  redirect("/dashboard");
}

export async function stopMasqueradeAction() {
  const { user } = await requireSuperuser();
  const masquerade = await findMasquerade(user.sessionId);
  await withTenantContext(user.id, (tx) => endMasquerade(tx, user.sessionId));
  revalidatePath("/", "layout");
  redirect(
    masquerade ? `/admin/organizations/${masquerade.organizationId}` : "/admin"
  );
}
