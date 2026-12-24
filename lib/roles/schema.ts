import { z } from "zod";

export const roleSchema = z.object({
  id: z.string().optional(),
  name: z
    .string()
    .trim()
    .min(2, "Enter at least 2 characters.")
    .max(40, "Use 40 characters or fewer."),
  permissions: z
    .array(
      z.enum([
        "MANAGE_ORGANIZATION",
        "MANAGE_STRUCTURE",
        "MANAGE_EMPLOYEES",
        "VIEW_EMPLOYEE_DETAILS",
      ])
    )
    .transform((values) => {
      const permissions = new Set(values);
      if (permissions.has("MANAGE_EMPLOYEES")) {
        permissions.add("VIEW_EMPLOYEE_DETAILS");
      }
      return [...permissions];
    }),
});

export type RoleInput = z.output<typeof roleSchema>;
