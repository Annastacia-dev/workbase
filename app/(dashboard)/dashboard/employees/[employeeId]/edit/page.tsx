import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { getEmployee } from "@/lib/employees/queries";
import { getDepartmentOptions, getPeopleOptions } from "@/lib/structure/queries";
import { PageHeader } from "@/components/page-header";
import { EmployeeForm } from "@/components/people/employee-form";

export const metadata: Metadata = { title: "Edit employee" };

const toInputDate = (date: Date | null) =>
  date?.toISOString().slice(0, 10) ?? "";

export default async function EditEmployeePage({
  params,
}: {
  params: Promise<{ employeeId: string }>;
}) {
  const { employeeId } = await params;
  const result = await getEmployee(employeeId);
  if (!result) notFound();
  if (!result.canManage) redirect(`/dashboard/employees/${employeeId}`);

  const [{ groups }, people] = await Promise.all([
    getDepartmentOptions(),
    getPeopleOptions(),
  ]);
  const { employee } = result;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader title={`Edit ${employee.fullName}`} />
      <EmployeeForm
        departments={groups}
        people={people.filter((person) => person.value !== employee.id)}
        defaultValues={{
          id: employee.id,
          fullName: employee.fullName,
          jobTitle: employee.jobTitle,
          email: employee.email ?? "",
          phone: employee.phone ?? "",
          departmentId: employee.departmentId,
          managerId: employee.managerId,
          dottedManagerId: employee.dottedManagerId,
          type: employee.type,
          status: employee.status,
          startDate: toInputDate(employee.startDate),
          endDate: toInputDate(employee.endDate),
        }}
      />
    </div>
  );
}
