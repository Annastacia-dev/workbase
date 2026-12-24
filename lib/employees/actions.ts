"use server";

import { redirect } from "next/navigation";

import { employeeSchema } from "@/lib/employees/schema";
import { saveEmployee } from "@/lib/employees/service";
import { runOrgChange, type OrgActionState } from "@/lib/org-action";

export async function saveEmployeeAction(
  values: unknown
): Promise<OrgActionState> {
  const { error, result } = await runOrgChange(
    "MANAGE_EMPLOYEES",
    employeeSchema,
    values,
    saveEmployee
  );
  if (error) return { error };
  redirect(`/dashboard/employees/${result}`);
}
