"use server";

import { runOrgChange, type OrgActionState } from "@/lib/org-action";
import { branchSchema, departmentSchema, idSchema } from "@/lib/structure/schema";
import {
  deleteBranch,
  deleteDepartment,
  saveBranch,
  saveDepartment,
} from "@/lib/structure/service";

export async function saveBranchAction(
  values: unknown
): Promise<OrgActionState> {
  return runOrgChange("MANAGE_STRUCTURE", branchSchema, values, saveBranch);
}

export async function deleteBranchAction(
  values: unknown
): Promise<OrgActionState> {
  return runOrgChange("MANAGE_STRUCTURE", idSchema, values, (tx, org, { id }) =>
    deleteBranch(tx, org, id)
  );
}

export async function saveDepartmentAction(
  values: unknown
): Promise<OrgActionState> {
  return runOrgChange(
    "MANAGE_STRUCTURE",
    departmentSchema,
    values,
    saveDepartment
  );
}

export async function deleteDepartmentAction(
  values: unknown
): Promise<OrgActionState> {
  return runOrgChange("MANAGE_STRUCTURE", idSchema, values, (tx, org, { id }) =>
    deleteDepartment(tx, org, id)
  );
}
