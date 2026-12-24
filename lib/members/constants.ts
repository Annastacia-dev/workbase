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

export function membershipRoleLabel(role: MembershipRole) {
  return MEMBERSHIP_ROLES.find((item) => item.value === role)?.label ?? role;
}
