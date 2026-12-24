import "server-only";

import type { Prisma } from "@prisma/client";

import { lock } from "@/lib/db/lock";
import { RuleError } from "@/lib/errors";
import type { BranchInput, DepartmentInput } from "@/lib/structure/schema";
import { withDescendants } from "@/lib/structure/tree";

type Tx = Prisma.TransactionClient;

/** Every structure and employee change in an organization runs one at a time. */
export function lockStructure(tx: Tx, organizationId: string) {
  return lock(tx, `structure:${organizationId}`);
}

export async function saveBranch(
  tx: Tx,
  organizationId: string,
  { id, ...input }: BranchInput
) {
  await lockStructure(tx, organizationId);
  const organization = await tx.organization.findUniqueOrThrow({
    where: { id: organizationId },
    select: { country: true, countries: true },
  });
  if (![organization.country, ...organization.countries].includes(input.country)) {
    throw new RuleError("Add this country in organization settings first.");
  }

  const others = { organizationId, NOT: { id: id ?? "" } };
  if (await tx.branch.count({ where: { ...others, name: input.name } })) {
    throw new RuleError("Another branch already has this name.");
  }
  if (
    input.type === "HEAD_OFFICE" &&
    (await tx.branch.count({
      where: { ...others, type: "HEAD_OFFICE", country: input.country },
    }))
  ) {
    throw new RuleError("This country already has a head office.");
  }

  const data = { ...input, city: input.city || null };
  if (!id) {
    await tx.branch.create({ data: { ...data, organizationId } });
    return;
  }
  const { count } = await tx.branch.updateMany({
    where: { id, organizationId },
    data,
  });
  if (!count) throw new RuleError("This branch no longer exists.");
}

export async function deleteBranch(tx: Tx, organizationId: string, id: string) {
  await lockStructure(tx, organizationId);
  if (await tx.department.count({ where: { branchId: id, organizationId } })) {
    throw new RuleError("Remove this branch’s departments first.");
  }
  await tx.branch.deleteMany({ where: { id, organizationId } });
}

export async function saveDepartment(
  tx: Tx,
  organizationId: string,
  { id, name, branchId, parentId, leadId }: DepartmentInput
) {
  await lockStructure(tx, organizationId);
  const departments = await tx.department.findMany({
    where: { organizationId, branchId },
    select: { id: true, name: true, parentId: true },
  });

  if (!(await tx.branch.count({ where: { id: branchId, organizationId } }))) {
    throw new RuleError("This branch no longer exists.");
  }
  if (id && !departments.some((item) => item.id === id)) {
    throw new RuleError("Departments can’t move to another branch.");
  }
  if (parentId && !departments.some((item) => item.id === parentId)) {
    throw new RuleError("Choose a parent department in the same branch.");
  }
  if (
    id &&
    parentId &&
    withDescendants(departments, id, (item) => item.parentId).has(parentId)
  ) {
    throw new RuleError("A department can’t sit inside itself.");
  }
  if (
    departments.some(
      (item) =>
        item.id !== id &&
        item.parentId === parentId &&
        item.name.toLowerCase() === name.toLowerCase()
    )
  ) {
    throw new RuleError("There is already a department with this name here.");
  }
  if (
    leadId &&
    !(await tx.employee.count({
      where: { id: leadId, organizationId, status: { not: "LEFT" } },
    }))
  ) {
    throw new RuleError("Choose a current employee as head of department.");
  }

  if (id) {
    await tx.department.update({
      where: { id },
      data: { name, parentId, leadId },
    });
  } else {
    await tx.department.create({
      data: { organizationId, branchId, parentId, leadId, name },
    });
  }
}

export async function deleteDepartment(
  tx: Tx,
  organizationId: string,
  id: string
) {
  await lockStructure(tx, organizationId);
  if (await tx.department.count({ where: { parentId: id, organizationId } })) {
    throw new RuleError("Remove its sub-departments first.");
  }
  if (await tx.employee.count({ where: { departmentId: id, organizationId } })) {
    throw new RuleError(
      "Move its people to another department first, including anyone who has left."
    );
  }
  await tx.department.deleteMany({ where: { id, organizationId } });
}
