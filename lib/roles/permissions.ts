import type { Permission, Role } from "@prisma/client";

export const PERMISSIONS: {
  value: Permission;
  label: string;
  description: string;
}[] = [
  {
    value: "MANAGE_ORGANIZATION",
    label: "Edit organization settings",
    description: "Company profile, countries and domains",
  },
  {
    value: "MANAGE_STRUCTURE",
    label: "Manage structure",
    description: "Add, edit and delete branches and departments",
  },
  {
    value: "MANAGE_EMPLOYEES",
    label: "Manage employees",
    description: "Add and edit employees. Includes seeing employment details",
  },
  {
    value: "VIEW_EMPLOYEE_DETAILS",
    label: "See employment details",
    description: "Contract type, dates, phone numbers and people who have left",
  },
];

/** The owner role can do everything, whatever permissions it lists. */
export function can(
  role: Pick<Role, "isOwner" | "permissions">,
  permission: Permission
) {
  return role.isOwner || role.permissions.includes(permission);
}

/** What every new organization starts with. */
export const DEFAULT_ROLES: {
  name: string;
  isOwner?: boolean;
  permissions: Permission[];
}[] = [
  { name: "Owner", isOwner: true, permissions: [] },
  { name: "Admin", permissions: PERMISSIONS.map((item) => item.value) },
  {
    name: "HR manager",
    permissions: [
      "MANAGE_STRUCTURE",
      "MANAGE_EMPLOYEES",
      "VIEW_EMPLOYEE_DETAILS",
    ],
  },
  { name: "Employee", permissions: [] },
];

/** The role with the fewest permissions, to suggest for new people. */
export function leastAccess<
  T extends { isOwner: boolean; permissions: Permission[] },
>(roles: T[]): T | undefined {
  const rank = (role: T) => (role.isOwner ? Infinity : role.permissions.length);
  return roles.toSorted((a, b) => rank(a) - rank(b))[0];
}
