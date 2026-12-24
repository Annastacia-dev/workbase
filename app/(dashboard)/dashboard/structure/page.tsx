import type { Metadata } from "next";
import Link from "next/link";

import { countryLabel } from "@/lib/organizations/constants";
import { branchTypeLabel } from "@/lib/structure/constants";
import { getPeopleOptions, getStructure } from "@/lib/structure/queries";
import {
  buildTree,
  pathTo,
  withDescendants,
  type TreeNode,
} from "@/lib/structure/tree";
import { PageHeader } from "@/components/page-header";
import {
  BranchDialog,
  DepartmentDialog,
  type Option,
} from "@/components/people/structure-dialogs";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = { title: "Structure" };

type Structure = Awaited<ReturnType<typeof getStructure>>;
type Department = Structure["departments"][number];

const parentOf = (item: Department) => item.parentId;

function headcount(node: TreeNode<Department>): number {
  return node.children.reduce(
    (total, child) => total + headcount(child),
    node._count.employees
  );
}

function peopleLabel(count: number) {
  return count === 1 ? "1 person" : `${count} people`;
}

export default async function StructurePage() {
  const { organization, canManage, countries, branches, departments } =
    await getStructure();
  const people = canManage ? await getPeopleOptions() : [];

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-8">
      <PageHeader
        title="Structure"
        description={`Where ${organization.name} operates, and how each office is organized.`}
      >
        {canManage ? (
          <BranchDialog
            countries={countries}
          />
        ) : null}
      </PageHeader>

      {countries.map((country) => {
        const inCountry = branches.filter((item) => item.country === country);
        return (
          <section key={country} className="grid gap-4">
            <h2 className="font-heading text-xl font-semibold">
              {countryLabel(country)}
            </h2>
            {inCountry.length === 0 ? (
              <p className="text-sm text-muted-foreground">No branches yet.</p>
            ) : null}
            {inCountry.map((branch) => (
              <BranchCard
                key={branch.id}
                branch={branch}
                isGroupHeadOffice={
                  branch.type === "HEAD_OFFICE" &&
                  country === organization.country &&
                  countries.length > 1
                }
                countries={countries}
                departments={departments.filter(
                  (item) => item.branchId === branch.id
                )}
                people={people}
                canManage={canManage}
              />
            ))}
          </section>
        );
      })}
    </div>
  );
}

function BranchCard({
  branch,
  isGroupHeadOffice,
  countries,
  departments,
  people,
  canManage,
}: {
  branch: Structure["branches"][number];
  isGroupHeadOffice: boolean;
  countries: string[];
  departments: Department[];
  people: Option[];
  canManage: boolean;
}) {
  const tree = buildTree(departments, parentOf);
  const total = tree.reduce((sum, node) => sum + headcount(node), 0);
  const type = isGroupHeadOffice
    ? "Group head office"
    : branchTypeLabel(branch.type);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{branch.name}</CardTitle>
        <CardDescription>
          {[type, branch.city, peopleLabel(total)].filter(Boolean).join(" · ")}
        </CardDescription>
        {canManage ? (
          <CardAction className="flex gap-2">
            <BranchDialog
              branch={{
                id: branch.id,
                name: branch.name,
                type: branch.type,
                country: branch.country,
                city: branch.city,
              }}
              countries={countries}
            />
            <DepartmentDialog
              branchId={branch.id}
              parentName={branch.name}
              parents={parentOptions(departments)}
              people={people}
            />
          </CardAction>
        ) : null}
      </CardHeader>
      <CardContent>
        {tree.length > 0 ? (
          <DepartmentList
            nodes={tree}
            departments={departments}
            people={people}
            canManage={canManage}
          />
        ) : (
          <p className="text-muted-foreground">No departments yet.</p>
        )}
      </CardContent>
    </Card>
  );
}

/** Every department in a branch by full path, minus one and its descendants. */
function parentOptions(departments: Department[], exceptId?: string): Option[] {
  const byId = new Map(departments.map((item) => [item.id, item]));
  const excluded = exceptId
    ? withDescendants(departments, exceptId, parentOf)
    : new Set<string>();
  return departments
    .filter((item) => !excluded.has(item.id))
    .map((item) => ({
      value: item.id,
      label: pathTo(byId, item.id, parentOf)
        .map((node) => node.name)
        .join(" › "),
    }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

function DepartmentList({
  nodes,
  departments,
  people,
  canManage,
}: {
  nodes: TreeNode<Department>[];
  departments: Department[];
  people: Option[];
  canManage: boolean;
}) {
  return (
    <ul>
      {nodes.map((node) => (
        <li key={node.id}>
          <div className="flex items-center gap-1 border-t py-2">
            <div className="min-w-0 flex-1">
              <p className="font-medium">{node.name}</p>
              <p className="text-muted-foreground">
                {node.lead ? (
                  <>
                    <Link
                      href={`/dashboard/employees/${node.lead.id}`}
                      className="hover:text-foreground hover:underline"
                    >
                      {node.lead.fullName}
                    </Link>
                    {" · "}
                  </>
                ) : null}
                {peopleLabel(headcount(node))}
              </p>
            </div>
            {canManage ? (
              <>
                <DepartmentDialog
                  branchId={node.branchId}
                  parentId={node.id}
                  parentName={node.name}
                  parents={parentOptions(departments)}
                  people={people}
                />
                <DepartmentDialog
                  department={{
                    id: node.id,
                    name: node.name,
                    leadId: node.leadId,
                  }}
                  branchId={node.branchId}
                  parentId={node.parentId}
                  parents={parentOptions(departments, node.id)}
                  people={people}
                />
              </>
            ) : null}
          </div>
          {node.children.length > 0 ? (
            <div className="ml-2 border-l pl-4">
              <DepartmentList
                nodes={node.children}
                departments={departments}
                people={people}
                canManage={canManage}
              />
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
