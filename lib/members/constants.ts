import type { MembershipRole } from "@prisma/client";

export const MEMBERSHIP_ROLES: {
  value: MembershipRole;
  label: string;
}[] = [
  { value: "OWNER", label: "Owner" },
  { value: "ADMIN", label: "Admin" },
  { value: "HR_MANAGER", label: "HR manager" },
  { value: "EMPLOYEE", label: "Employee" },
];
