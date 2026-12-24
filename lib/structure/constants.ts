import type { BranchType } from "@prisma/client";

export const BRANCH_TYPES: { value: BranchType; label: string }[] = [
  { value: "HEAD_OFFICE", label: "Head office" },
  { value: "REGIONAL_OFFICE", label: "Regional office" },
  { value: "BRANCH", label: "Branch" },
];

export function branchTypeLabel(type: BranchType) {
  return BRANCH_TYPES.find((item) => item.value === type)?.label ?? type;
}
