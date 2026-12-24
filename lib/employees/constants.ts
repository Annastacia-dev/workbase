import type { EmployeeStatus, EmploymentType } from "@prisma/client";

export const EMPLOYMENT_TYPES: { value: EmploymentType; label: string }[] = [
  { value: "PERMANENT", label: "Permanent" },
  { value: "CONTRACT", label: "Contract" },
  { value: "CASUAL", label: "Casual" },
];

export const EMPLOYEE_STATUSES: { value: EmployeeStatus; label: string }[] = [
  { value: "ACTIVE", label: "Active" },
  { value: "ON_LEAVE", label: "On leave" },
  { value: "LEFT", label: "Left" },
];

export function employmentTypeLabel(type: EmploymentType) {
  return EMPLOYMENT_TYPES.find((item) => item.value === type)?.label ?? type;
}

export function employeeStatusLabel(status: EmployeeStatus) {
  return EMPLOYEE_STATUSES.find((item) => item.value === status)?.label ?? status;
}

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export function formatDate(date: Date) {
  return dateFormat.format(date);
}
