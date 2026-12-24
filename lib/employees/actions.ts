"use server";

import { redirect } from "next/navigation";

import { employeeSchema } from "@/lib/employees/schema";
import { saveEmployee } from "@/lib/employees/service";
import { runPeopleChange, type PeopleActionState } from "@/lib/people-action";

export async function saveEmployeeAction(
  values: unknown
): Promise<PeopleActionState> {
  const { error, result } = await runPeopleChange(
    employeeSchema,
    values,
    saveEmployee
  );
  if (error) return { error };
  redirect(`/dashboard/employees/${result}`);
}
