import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import {
  employeeStatusLabel,
  employmentTypeLabel,
  formatDate,
} from "@/lib/employees/constants";
import { getEmployee } from "@/lib/employees/queries";
import { getInvitableRoles, invitationDetail } from "@/lib/invitations/queries";
import { countryLabel } from "@/lib/organizations/constants";
import { OrgAvatar } from "@/components/brand/org-avatar";
import { PageHeader } from "@/components/page-header";
import { EmployeeInvite } from "@/components/people/employee-invite";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Employee" };

type EmployeeResult = NonNullable<Awaited<ReturnType<typeof getEmployee>>>;
type Person = { id: string; fullName: string; jobTitle: string };

export default async function EmployeePage({
  params,
}: {
  params: Promise<{ employeeId: string }>;
}) {
  const { employeeId } = await params;
  const result = await getEmployee(employeeId);
  if (!result) notFound();

  const { employee, canManage, canSeeDetails, managers, departmentPath } =
    result;
  const { branch } = employee.department;
  const details: [string, string][] = [
    ["Department", departmentPath.map((item) => item.name).join(" › ")],
    ["Branch", `${branch.name}, ${countryLabel(branch.country)}`],
    ["Email", employee.email ?? "Not set"],
  ];
  if (employee.leads.length > 0) {
    details.push(["Leads", employee.leads.map((item) => item.name).join(", ")]);
  }
  if (canSeeDetails) {
    details.push(
      ["Phone", employee.phone ?? "Not set"],
      ["Employee number", employee.employeeNumber],
      ["Employment type", employmentTypeLabel(employee.type)],
      ["Status", employeeStatusLabel(employee.status)],
      ["Start date", formatDate(employee.startDate)]
    );
    if (employee.endDate) {
      details.push(["End date", formatDate(employee.endDate)]);
    }
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <Link
        href="/dashboard/employees"
        className="w-fit text-sm text-muted-foreground hover:text-foreground"
      >
        ← All employees
      </Link>
      <div className="flex items-center gap-4">
        <OrgAvatar
          name={employee.fullName}
          className="size-14 rounded-full text-lg"
        />
        <div className="flex-1">
          <PageHeader title={employee.fullName} description={employee.jobTitle}>
            {canManage ? (
              <Button asChild variant="outline">
                <Link href={`/dashboard/employees/${employee.id}/edit`}>
                  Edit
                </Link>
              </Button>
            ) : null}
          </PageHeader>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Details</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
            {details.map(([label, value]) => (
              <div key={label} className="min-w-0">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="mt-0.5 font-medium break-words">{value}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>

      {canManage && employee.status !== "LEFT" ? (
        <Card>
          <CardHeader>
            <CardTitle>Workbase login</CardTitle>
          </CardHeader>
          <CardContent>
            <LoginAccess
              employee={employee}
              invitation={result.invitation}
            />
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Reporting line</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-6">
          <PeopleList
            title="Reports to"
            people={managers.toReversed()}
            empty="No one. This is the top of the chart."
          />
          {employee.dottedManager ? (
            <PeopleList
              title="Also reports to (dotted line)"
              people={[employee.dottedManager]}
            />
          ) : null}
          {employee.reports.length > 0 ? (
            <PeopleList title="Direct reports" people={employee.reports} />
          ) : null}
          {employee.dottedReports.length > 0 ? (
            <PeopleList
              title="Dotted-line reports"
              people={employee.dottedReports}
            />
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}

async function LoginAccess({
  employee,
  invitation,
}: Pick<EmployeeResult, "employee" | "invitation">) {
  if (employee.userId) {
    return <p>{employee.fullName} can sign in to Workbase.</p>;
  }
  if (!employee.email) {
    return (
      <p className="text-muted-foreground">
        Add an email to this employee to invite them.
      </p>
    );
  }
  return (
    <EmployeeInvite
      email={employee.email}
      invitation={
        invitation && {
          id: invitation.id,
          detail: invitationDetail(invitation),
        }
      }
      {...await getInvitableRoles()}
    />
  );
}

function PeopleList({
  title,
  people,
  empty,
}: {
  title: string;
  people: Person[];
  empty?: string;
}) {
  return (
    <div>
      <h3 className="text-muted-foreground">{title}</h3>
      {people.length > 0 ? (
        <ul className="mt-1 divide-y">
          {people.map((person) => (
            <li key={person.id} className="py-2">
              <Link
                href={`/dashboard/employees/${person.id}`}
                className="font-medium hover:underline"
              >
                {person.fullName}
              </Link>
              <span className="text-muted-foreground"> · {person.jobTitle}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-1">{empty}</p>
      )}
    </div>
  );
}
