import "server-only";

import type { Prisma } from "@prisma/client";

import type { EmployeeInput } from "@/lib/employees/schema";
import { RuleError } from "@/lib/errors";
import { lockStructure } from "@/lib/structure/service";
import { withDescendants } from "@/lib/structure/tree";

type Tx = Prisma.TransactionClient;

async function nextEmployeeNumber(tx: Tx, organizationId: string) {
  const employees = await tx.employee.findMany({
    where: { organizationId },
    select: { employeeNumber: true },
  });
  const highest = Math.max(
    0,
    ...employees.map((item) => Number(item.employeeNumber.replace(/\D/g, "")))
  );
  return `EMP-${String(highest + 1).padStart(4, "0")}`;
}

/** Creates or updates an employee and returns their id. */
export async function saveEmployee(
  tx: Tx,
  organizationId: string,
  { id, ...input }: EmployeeInput
) {
  await lockStructure(tx, organizationId);

  const department = await tx.department.count({
    where: { id: input.departmentId, organizationId },
  });
  if (!department) throw new RuleError("This department no longer exists.");

  const people = await tx.employee.findMany({
    where: { organizationId },
    select: { id: true, managerId: true, status: true, email: true },
  });
  if (id && !people.some((person) => person.id === id)) {
    throw new RuleError("This employee no longer exists.");
  }
  if (
    input.email &&
    people.some((person) => person.email === input.email && person.id !== id)
  ) {
    throw new RuleError("Another employee already uses this email.");
  }
  for (const managerId of [input.managerId, input.dottedManagerId]) {
    if (!managerId) continue;
    if (managerId === id) {
      throw new RuleError("Someone can’t be their own manager.");
    }
    const manager = people.find((person) => person.id === managerId);
    if (!manager || manager.status === "LEFT") {
      throw new RuleError("Choose a current employee as manager.");
    }
  }
  if (
    id &&
    input.managerId &&
    withDescendants(people, id, (person) => person.managerId).has(
      input.managerId
    )
  ) {
    throw new RuleError(
      "That manager reports to this person, directly or through others."
    );
  }
  if (id && input.status === "LEFT") {
    const reports = await tx.employee.count({
      where: {
        organizationId,
        status: { not: "LEFT" },
        OR: [{ managerId: id }, { dottedManagerId: id }],
      },
    });
    if (reports) {
      throw new RuleError("Give their reports a new manager first.");
    }
    await tx.department.updateMany({
      where: { organizationId, leadId: id },
      data: { leadId: null },
    });
  }

  const data = {
    ...input,
    email: input.email || null,
    phone: input.phone || null,
    startDate: new Date(input.startDate),
    endDate: input.endDate ? new Date(input.endDate) : null,
  };
  if (id) {
    await tx.employee.update({ where: { id }, data });
    return id;
  }
  const employee = await tx.employee.create({
    data: {
      ...data,
      organizationId,
      employeeNumber: await nextEmployeeNumber(tx, organizationId),
    },
  });
  return employee.id;
}
