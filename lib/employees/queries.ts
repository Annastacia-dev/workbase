import "server-only";

import type { EmploymentType, Prisma } from "@prisma/client";

import { getCurrentOrg } from "@/lib/auth/get-current-org";
import { prisma } from "@/lib/db/prisma";
import { EMPLOYMENT_TYPES } from "@/lib/employees/constants";
import { can } from "@/lib/roles/permissions";
import { pathTo } from "@/lib/structure/tree";

const PAGE_SIZE = 25;
const person = { select: { id: true, fullName: true, jobTitle: true } } as const;

export type EmployeeFilters = {
  q?: string;
  branch?: string;
  type?: string;
  left?: string;
  page?: string;
};

export async function listEmployees(filters: EmployeeFilters) {
  const { organization, role } = await getCurrentOrg();
  const canManage = can(role, "MANAGE_EMPLOYEES");
  const canSeeDetails = can(role, "VIEW_EMPLOYEE_DETAILS");
  const q = filters.q?.trim();
  const type = EMPLOYMENT_TYPES.find((item) => item.value === filters.type);
  const contains = { contains: q, mode: "insensitive" } as const;

  const where: Prisma.EmployeeWhereInput = {
    organizationId: organization.id,
    status: canSeeDetails && filters.left ? "LEFT" : { not: "LEFT" },
    ...(filters.branch ? { department: { branchId: filters.branch } } : {}),
    ...(canSeeDetails && type ? { type: type.value as EmploymentType } : {}),
    ...(q
      ? {
          OR: [
            { fullName: contains },
            { jobTitle: contains },
            { employeeNumber: contains },
            { department: { name: contains } },
          ],
        }
      : {}),
  };

  const total = await prisma.employee.count({ where });
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(pages, Math.max(1, Math.trunc(Number(filters.page)) || 1));
  const [employees, branches] = await Promise.all([
    prisma.employee.findMany({
      where,
      orderBy: [{ fullName: "asc" }, { id: "asc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { department: { include: { branch: true } } },
    }),
    prisma.branch.findMany({
      where: { organizationId: organization.id },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);
  return { employees, branches, total, page, pages, canManage, canSeeDetails };
}

export async function getEmployee(id: string) {
  const { organization, role, user } = await getCurrentOrg();
  const canManage = can(role, "MANAGE_EMPLOYEES");
  const canSeeAll = can(role, "VIEW_EMPLOYEE_DETAILS");
  const current = { status: { not: "LEFT" } } as const;
  const employee = await prisma.employee.findFirst({
    where: {
      id,
      organizationId: organization.id,
      ...(canSeeAll ? {} : current),
    },
    include: {
      department: { include: { branch: true } },
      dottedManager: person,
      reports: { where: current, orderBy: { fullName: "asc" }, ...person },
      dottedReports: { where: current, orderBy: { fullName: "asc" }, ...person },
      leads: { orderBy: { name: "asc" }, select: { id: true, name: true } },
    },
  });
  if (!employee) return null;

  const { organizationId, email } = employee;
  const [people, departments, invitation] = await Promise.all([
    prisma.employee.findMany({
      where: { organizationId: organization.id },
      select: { ...person.select, managerId: true },
    }),
    prisma.department.findMany({
      where: { branchId: employee.department.branchId },
      select: { id: true, name: true, parentId: true },
    }),
    canManage && email
      ? prisma.invitation.findUnique({
          where: { organizationId_email: { organizationId, email } },
          include: { role: { select: { name: true } } },
        })
      : null,
  ]);
  const byId = <T extends { id: string }>(items: T[]) =>
    new Map(items.map((item) => [item.id, item]));

  return {
    employee,
    invitation,
    canManage,
    // Everyone can see their own.
    canSeeDetails: canSeeAll || employee.userId === user.id,
    managers: pathTo(byId(people), employee.managerId, (p) => p.managerId),
    departmentPath: pathTo(
      byId(departments),
      employee.departmentId,
      (d) => d.parentId
    ),
  };
}

export async function getOrgChart() {
  const { organization } = await getCurrentOrg();
  return prisma.employee.findMany({
    where: { organizationId: organization.id, status: { not: "LEFT" } },
    orderBy: { fullName: "asc" },
    select: {
      ...person.select,
      managerId: true,
      dottedManager: { select: { fullName: true } },
      department: {
        select: { name: true, branch: { select: { name: true, country: true } } },
      },
    },
  });
}
