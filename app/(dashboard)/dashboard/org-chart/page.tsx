import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { getOrgChart } from "@/lib/employees/queries";
import { countryLabel } from "@/lib/organizations/constants";
import { buildTree, type TreeNode } from "@/lib/structure/tree";
import { OrgAvatar } from "@/components/brand/org-avatar";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Org chart" };

type Person = Awaited<ReturnType<typeof getOrgChart>>[number];

export default async function OrgChartPage() {
  const people = await getOrgChart();
  const roots = buildTree(people, (person) => person.managerId);

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-8">
      <PageHeader
        title="Org chart"
        description="Who reports to whom. Open a person to see their team."
      />
      {roots.length > 0 ? (
        <ul className="grid gap-2">
          {roots.map((node) => (
            <ChartNode key={node.id} node={node} depth={0} />
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground">
          Reporting lines appear here once you add employees.
        </p>
      )}
    </div>
  );
}

function ChartNode({ node, depth }: { node: TreeNode<Person>; depth: number }) {
  const count = node.children.length;
  if (count === 0) {
    return (
      <li className="py-1.5 pl-7">
        <PersonLine person={node} />
      </li>
    );
  }
  return (
    <li>
      <details open={depth < 1} className="group/node">
        <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg py-1.5 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
          <ChevronRight
            aria-hidden="true"
            className="size-5 shrink-0 text-muted-foreground transition-transform [[open]>summary>&]:rotate-90"
          />
          <PersonLine person={node} reports={count} />
        </summary>
        <ul className="ml-2.5 border-l pl-3 sm:pl-6">
          {node.children.map((child) => (
            <ChartNode key={child.id} node={child} depth={depth + 1} />
          ))}
        </ul>
      </details>
    </li>
  );
}

function PersonLine({ person, reports }: { person: Person; reports?: number }) {
  const { department, dottedManager } = person;
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3 text-sm">
      <OrgAvatar name={person.fullName} className="size-9 rounded-full text-xs" />
      <div className="min-w-0 flex-1">
        <Link
          href={`/dashboard/employees/${person.id}`}
          className="font-medium hover:underline"
        >
          {person.fullName}
        </Link>
        <p className="text-muted-foreground">
          {person.jobTitle} · {department.branch.name},{" "}
          {countryLabel(department.branch.country)}
        </p>
        {dottedManager ? (
          <p className="text-muted-foreground">
            Also reports to {dottedManager.fullName}
          </p>
        ) : null}
      </div>
      {reports ? (
        <span className="shrink-0 pr-2 text-muted-foreground">
          {reports === 1 ? "1 report" : `${reports} reports`}
        </span>
      ) : null}
    </div>
  );
}
