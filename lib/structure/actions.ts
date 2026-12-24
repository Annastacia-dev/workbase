"use server";

import { runPeopleChange, type PeopleActionState } from "@/lib/people-action";
import { branchSchema, departmentSchema, idSchema } from "@/lib/structure/schema";
import {
  deleteBranch,
  deleteDepartment,
  saveBranch,
  saveDepartment,
} from "@/lib/structure/service";

export async function saveBranchAction(
  values: unknown
): Promise<PeopleActionState> {
  return runPeopleChange(branchSchema, values, saveBranch);
}

export async function deleteBranchAction(
  values: unknown
): Promise<PeopleActionState> {
  return runPeopleChange(idSchema, values, (tx, org, { id }) =>
    deleteBranch(tx, org, id)
  );
}

export async function saveDepartmentAction(
  values: unknown
): Promise<PeopleActionState> {
  return runPeopleChange(departmentSchema, values, saveDepartment);
}

export async function deleteDepartmentAction(
  values: unknown
): Promise<PeopleActionState> {
  return runPeopleChange(idSchema, values, (tx, org, { id }) =>
    deleteDepartment(tx, org, id)
  );
}
