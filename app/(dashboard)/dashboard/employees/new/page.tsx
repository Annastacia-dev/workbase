import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { getCurrentOrg } from "@/lib/auth/get-current-org";
import { can } from "@/lib/roles/permissions";
import { getDepartmentOptions, getPeopleOptions } from "@/lib/structure/queries";
import { PageHeader } from "@/components/page-header";
import { EmployeeForm } from "@/components/people/employee-form";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Add employee" };

export default async function NewEmployeePage() {
  const { role } = await getCurrentOrg();
  if (!can(role, "MANAGE_EMPLOYEES")) redirect("/dashboard/employees");

  const [{ groups }, people] = await Promise.all([
    getDepartmentOptions(),
    getPeopleOptions(),
  ]);

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader title="Add employee" />
      {groups.length > 0 ? (
        <EmployeeForm
          departments={groups}
          people={people}
          defaultValues={{
            fullName: "",
            jobTitle: "",
            email: "",
            phone: "",
            departmentId: "",
            managerId: null,
            dottedManagerId: null,
            type: "PERMANENT",
            status: "ACTIVE",
            startDate: "",
            endDate: "",
          }}
        />
      ) : (
        <div className="grid justify-items-start gap-4">
          <p className="text-muted-foreground">
            Everyone belongs to a department, so add a branch and a department
            first.
          </p>
          <Button asChild>
            <Link href="/dashboard/structure">Set up your structure</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
