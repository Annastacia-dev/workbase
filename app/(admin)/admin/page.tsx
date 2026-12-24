import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Plus } from "lucide-react";

import { listOrganizations } from "@/lib/organizations/admin-queries";
import {
  companyTypeLabel,
  countryLabel,
} from "@/lib/organizations/constants";
import { OrgAvatar } from "@/components/brand/org-avatar";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Organizations",
};

export default async function AdminHomePage() {
  const organizations = await listOrganizations();

  return (
    <div className="flex w-full max-w-4xl flex-col gap-8">
      <PageHeader
        title="Organizations"
        description="Set up company workspaces and choose who belongs to them."
      >
        {organizations.length > 0 ? (
          <Button asChild>
            <Link href="/admin/organizations/new">
              <Plus />
              New organization
            </Link>
          </Button>
        ) : null}
      </PageHeader>

      {organizations.length === 0 ? (
        <div className="flex flex-col items-center gap-5 rounded-xl border border-dashed border-input px-6 py-16 text-center">
          <div>
            <h2 className="font-heading text-xl font-semibold">
              Create your first organization
            </h2>
            <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
              Add the company’s profile, countries and domains. Then you can
              add its owner and team.
            </p>
          </div>
          <Button asChild>
            <Link href="/admin/organizations/new">
              <Plus />
              New organization
            </Link>
          </Button>
        </div>
      ) : (
        <ul className="divide-y overflow-hidden rounded-xl border bg-card">
          {organizations.map((organization) => {
            const members = organization._count.memberships;
            const countries =
              organization.countries.length > 0
                ? organization.countries
                : [organization.country];
            const details = [
              organization.companyType
                ? companyTypeLabel(organization.companyType)
                : null,
              countries.map(countryLabel).join(", "),
              organization.domains.map((item) => item.domain).join(", "),
            ].filter(Boolean);

            return (
              <li key={organization.id}>
                <Link
                  href={`/admin/organizations/${organization.id}`}
                  className="flex items-center gap-4 p-4 outline-none hover:bg-muted focus-visible:bg-accent"
                >
                  <OrgAvatar name={organization.name} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">
                      {organization.name}
                    </span>
                    <span className="block truncate text-sm text-muted-foreground">
                      {details.join(" · ")}
                    </span>
                  </span>
                  <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
                    {members} {members === 1 ? "member" : "members"}
                  </span>
                  <ChevronRight
                    aria-hidden="true"
                    className="size-4 shrink-0 text-muted-foreground"
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
