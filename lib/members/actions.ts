"use server";

import type { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";

import { requireSuperuser } from "@/lib/auth/superuser";
import { withTenantContext } from "@/lib/db/tenant-context";
import { RuleError } from "@/lib/errors";
import {
  addMemberSchema,
  removeMemberSchema,
  updateMemberRoleSchema,
} from "@/lib/members/schema";
import {
  addMember,
  removeMember,
  updateMemberRole,
} from "@/lib/members/service";

export type MemberActionState = { error?: string };

async function runMemberChange(
  userId: string,
  organizationId: string,
  change: (tx: Prisma.TransactionClient) => Promise<void>
): Promise<MemberActionState> {
  try {
    await withTenantContext(userId, change);
  } catch (error) {
    if (error instanceof RuleError) {
      return { error: error.message };
    }
    console.error("Member change failed", error);
    return { error: "Something went wrong. Please try again." };
  }

  revalidatePath("/admin");
  revalidatePath(`/admin/organizations/${organizationId}`);
  return {};
}

export async function addMemberAction(
  values: unknown
): Promise<MemberActionState> {
  const { user } = await requireSuperuser();
  const parsed = addMemberSchema.safeParse(values);
  if (!parsed.success) {
    return { error: "Enter a valid email and role." };
  }
  return runMemberChange(user.id, parsed.data.organizationId, (tx) =>
    addMember(tx, parsed.data)
  );
}

export async function updateMemberRoleAction(
  values: unknown
): Promise<MemberActionState> {
  const { user } = await requireSuperuser();
  const parsed = updateMemberRoleSchema.safeParse(values);
  if (!parsed.success) {
    return { error: "Choose a valid role." };
  }
  return runMemberChange(user.id, parsed.data.organizationId, (tx) =>
    updateMemberRole(tx, parsed.data)
  );
}

export async function removeMemberAction(
  values: unknown
): Promise<MemberActionState> {
  const { user } = await requireSuperuser();
  const parsed = removeMemberSchema.safeParse(values);
  if (!parsed.success) {
    return { error: "Could not remove this person." };
  }
  return runMemberChange(user.id, parsed.data.organizationId, (tx) =>
    removeMember(tx, parsed.data)
  );
}
