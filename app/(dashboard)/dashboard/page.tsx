import type { Metadata } from "next";
import Link from "next/link";
import { Banknote, CalendarDays, Users } from "lucide-react";

import {
  canManageOrganization,
  getCurrentOrg,
} from "@/lib/auth/get-current-org";
import { membershipRoleLabel } from "@/lib/members/constants";
import {
  companyTypeLabel,
  countryLabel,
} from "@/lib/organizations/constants";
import { OrgAvatar } from "@/components/brand/org-avatar";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Dashboard",
};

const UPCOMING = [
  {
    icon: Users,
    title: "Employees",
    description: "Records for everyone on your team",
  },
  {
    icon: CalendarDays,
    title: "Leave",
    description: "Requests, approvals and balances",
  },
  {
    icon: Banknote,
    title: "Payroll",
    description: "Monthly runs in your local currency",
  },
];

export default async function DashboardPage() {
  const { organization, role } = await getCurrentOrg();
  const countries =
    organization.countries.length > 0
      ? organization.countries
      : [organization.country];

  const details = [
    { label: "Your role", value: membershipRoleLabel(role) },
    {
      label: "Company type",
      value: organization.companyType
        ? companyTypeLabel(organization.companyType)
        : "Not set",
    },
    {
      label: countries.length === 1 ? "Country" : "Countries",
      value: countries.map(countryLabel).join(", "),
    },
    { label: "Timezone", value: organization.timezone.replaceAll("_", " ") },
  ];

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-8">
      <PageHeader
        title={`Welcome to ${organization.name}`}
        description="Your organization’s home on Workbase."
      />

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <OrgAvatar name={organization.name} />
            <CardTitle>{organization.name}</CardTitle>
          </div>
          {canManageOrganization(role) ? (
            <CardAction>
              <Button asChild variant="outline" size="sm">
                <Link href="/dashboard/settings/organization">
                  Edit details
                </Link>
              </Button>
            </CardAction>
          ) : null}
        </CardHeader>
        <CardContent>
          <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
            {details.map((item) => (
              <div key={item.label}>
                <dt className="text-muted-foreground">{item.label}</dt>
                <dd className="mt-0.5 text-base font-medium">{item.value}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>

      <section>
        <h2 className="font-heading text-xl font-semibold">Coming soon</h2>
        <ul className="mt-3 divide-y border-y">
          {UPCOMING.map((item) => (
            <li key={item.title} className="flex items-center gap-4 py-4">
              <item.icon
                aria-hidden="true"
                className="size-5 shrink-0 text-primary"
              />
              <div className="text-sm">
                <p className="font-medium">{item.title}</p>
                <p className="text-muted-foreground">{item.description}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
