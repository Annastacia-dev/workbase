import "server-only";

import type { Prisma } from "@prisma/client";

import { getCurrentOrg } from "@/lib/auth/get-current-org";
import { prisma } from "@/lib/db/prisma";
import { countryLabel } from "@/lib/organizations/constants";
import { can } from "@/lib/roles/permissions";
import { pathTo } from "@/lib/structure/tree";

const CURRENT = { status: { not: "LEFT" } } satisfies Prisma.EmployeeWhereInput;
const BRANCH_ORDER = [{ type: "asc" }, { name: "asc" }] satisfies
  Prisma.BranchOrderByWithRelationInput[];

/** Operating countries, with the headquarters country first. */
function operatingCountries(organization: {
  country: string;
  countries: string[];
}) {
  return [...new Set([organization.country, ...organization.countries])];
}

export async function getStructure() {
  const { organization, role } = await getCurrentOrg();
  const where = { organizationId: organization.id };
  const [branches, departments] = await Promise.all([
    prisma.branch.findMany({ where, orderBy: BRANCH_ORDER }),
    prisma.department.findMany({
      where,
      orderBy: { name: "asc" },
      include: {
        lead: { select: { id: true, fullName: true } },
        _count: { select: { employees: { where: CURRENT } } },
      },
    }),
  ]);
  return {
    organization,
    canManage: can(role, "MANAGE_STRUCTURE"),
    countries: operatingCountries(organization),
    branches,
    departments,
  };
}

/** Department choices labelled with their full path, grouped by branch. */
export async function getDepartmentOptions() {
  const { organization, branches, departments, countries } =
    await getStructure();
  const byId = new Map(departments.map((item) => [item.id, item]));
  const groups = countries.flatMap((country) =>
    branches
      .filter((branch) => branch.country === country)
      .map((branch) => ({
        label: `${branch.name}, ${countryLabel(country)}`,
        options: departments
          .filter((item) => item.branchId === branch.id)
          .map((item) => ({
            value: item.id,
            label: pathTo(byId, item.id, (node) => node.parentId)
              .map((node) => node.name)
              .join(" › "),
          }))
          .sort((a, b) => a.label.localeCompare(b.label)),
      }))
  );
  return { organization, groups: groups.filter((g) => g.options.length > 0) };
}

export async function getPeopleOptions() {
  const { organization } = await getCurrentOrg();
  const people = await prisma.employee.findMany({
    where: { organizationId: organization.id, ...CURRENT },
    orderBy: { fullName: "asc" },
    select: { id: true, fullName: true, jobTitle: true },
  });
  return people.map((person) => ({
    value: person.id,
    label: `${person.fullName}, ${person.jobTitle}`,
  }));
}

export async function getPeopleSummary() {
  const { organization } = await getCurrentOrg();
  const where = { organizationId: organization.id };
  const [types, branches, departments] = await Promise.all([
    prisma.employee.groupBy({
      by: ["type"],
      where: { ...where, ...CURRENT },
      _count: true,
    }),
    prisma.branch.count({ where }),
    prisma.department.count({ where }),
  ]);
  return {
    employees: types.reduce((total, item) => total + item._count, 0),
    byType: Object.fromEntries(types.map((item) => [item.type, item._count])),
    branches,
    departments,
  };
}
