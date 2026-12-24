import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Plus } from "lucide-react";

import {
  EMPLOYMENT_TYPES,
  employeeStatusLabel,
  employmentTypeLabel,
} from "@/lib/employees/constants";
import { listEmployees, type EmployeeFilters } from "@/lib/employees/queries";
import { countryLabel } from "@/lib/organizations/constants";
import { OrgAvatar } from "@/components/brand/org-avatar";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";

export const metadata: Metadata = { title: "Employees" };

const FILTERS = ["q", "branch", "type", "left", "page"] as const;

export default async function EmployeesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const filters: EmployeeFilters = {};
  for (const key of FILTERS) {
    const value = params[key];
    if (typeof value === "string" && value) filters[key] = value;
  }
  const {
    employees,
    branches,
    total,
    page,
    pages,
    canManage,
    canSeeDetails,
  } = await listEmployees(filters);
  const filtered = Boolean(
    filters.q || filters.branch || filters.type || filters.left
  );

  function pageHref(next: number) {
    return `/dashboard/employees?${new URLSearchParams({
      ...filters,
      page: String(next),
    })}`;
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader
        title="Employees"
        description={
          total === 1
            ? "1 person"
            : `${total} people${filtered ? " match your filters" : ""}`
        }
      >
        {canManage ? (
          <Button asChild>
            <Link href="/dashboard/employees/new">
              <Plus /> Add employee
            </Link>
          </Button>
        ) : null}
      </PageHeader>

      <Form
        key={JSON.stringify(filters)}
        action="/dashboard/employees"
        className="flex flex-wrap items-center gap-3"
      >
        <Input
          type="search"
          name="q"
          defaultValue={filters.q}
          aria-label="Search employees"
          placeholder="Name, job title or department"
          className="flex-1 basis-56"
        />
        <NativeSelect
          name="branch"
          defaultValue={filters.branch ?? ""}
          aria-label="Branch"
          className="flex-1 basis-40"
        >
          <option value="">All branches</option>
          {branches.map((branch) => (
            <option key={branch.id} value={branch.id}>
              {branch.name}
            </option>
          ))}
        </NativeSelect>
        {canSeeDetails ? (
          <>
            <NativeSelect
              name="type"
              defaultValue={filters.type ?? ""}
              aria-label="Employment type"
              className="flex-1 basis-32"
            >
              <option value="">All types</option>
              {EMPLOYMENT_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </NativeSelect>
            <NativeSelect
              name="left"
              defaultValue={filters.left ?? ""}
              aria-label="Current or past employees"
              className="flex-1 basis-32"
            >
              <option value="">Current</option>
              <option value="1">Left</option>
            </NativeSelect>
          </>
        ) : null}
        <Button type="submit" variant="outline">
          Apply
        </Button>
        {filtered ? (
          <Button asChild variant="ghost">
            <Link href="/dashboard/employees">Clear</Link>
          </Button>
        ) : null}
      </Form>

      {employees.length > 0 ? (
        <ul className="divide-y rounded-xl border">
          {employees.map((employee) => (
            <li
              key={employee.id}
              className="relative flex items-center gap-3 px-4 py-3 text-sm hover:bg-muted"
            >
              <OrgAvatar
                name={employee.fullName}
                className="size-9 rounded-full text-xs"
              />
              <div className="min-w-0 flex-1 sm:grid sm:grid-cols-2 sm:gap-4">
                <div className="min-w-0">
                  <Link
                    href={`/dashboard/employees/${employee.id}`}
                    className="font-medium after:absolute after:inset-0"
                  >
                    {employee.fullName}
                  </Link>
                  <p className="text-muted-foreground">{employee.jobTitle}</p>
                </div>
                <div className="min-w-0 text-muted-foreground">
                  <p className="sm:text-foreground">{employee.department.name}</p>
                  <p>
                    {employee.department.branch.name},{" "}
                    {countryLabel(employee.department.branch.country)}
                  </p>
                </div>
              </div>
              {canSeeDetails ? (
                <div className="w-20 shrink-0 text-right">
                  <p>{employmentTypeLabel(employee.type)}</p>
                  {employee.status !== "ACTIVE" ? (
                    <p className="text-muted-foreground">
                      {employeeStatusLabel(employee.status)}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-xl border px-4 py-10 text-center text-sm text-muted-foreground">
          {filtered
            ? "No one matches these filters."
            : "No employees yet. Add a branch and a department first, then your people."}
        </p>
      )}

      {pages > 1 ? (
        <nav
          aria-label="Pages"
          className="flex items-center justify-between text-sm"
        >
          {page > 1 ? (
            <Button asChild variant="outline" size="sm">
              <Link href={pageHref(page - 1)}>Previous</Link>
            </Button>
          ) : (
            <span />
          )}
          <span className="text-muted-foreground">
            Page {page} of {pages}
          </span>
          {page < pages ? (
            <Button asChild variant="outline" size="sm">
              <Link href={pageHref(page + 1)}>Next</Link>
            </Button>
          ) : (
            <span />
          )}
        </nav>
      ) : null}
    </div>
  );
}
