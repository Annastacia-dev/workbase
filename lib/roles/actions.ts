"use server";

import { updateMemberRoleSchema } from "@/lib/members/schema";
import { updateMemberRole } from "@/lib/members/service";
import { runOrgChange, type OrgActionState } from "@/lib/org-action";
import { roleSchema } from "@/lib/roles/schema";
import { deleteRole, saveRole } from "@/lib/roles/service";
import { idSchema } from "@/lib/structure/schema";

export async function saveRoleAction(values: unknown): Promise<OrgActionState> {
  return runOrgChange("OWNER", roleSchema, values, saveRole);
}

export async function deleteRoleAction(
  values: unknown
): Promise<OrgActionState> {
  return runOrgChange("OWNER", idSchema, values, (tx, org, { id }) =>
    deleteRole(tx, org, id)
  );
}

/** Uses the caller's own organization, never one sent by the browser. */
export async function assignRoleAction(
  values: unknown
): Promise<OrgActionState> {
  return runOrgChange(
    "OWNER",
    updateMemberRoleSchema,
    values,
    (tx, organizationId, input) =>
      updateMemberRole(tx, { ...input, organizationId })
  );
}
