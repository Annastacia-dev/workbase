import { z } from "zod";

const name = z
  .string()
  .trim()
  .min(2, "Enter at least 2 characters.")
  .max(80, "Use 80 characters or fewer.");
const optionalId = z.string().min(1).nullable();

export const branchSchema = z.object({
  id: z.string().optional(),
  name,
  type: z.enum(["HEAD_OFFICE", "REGIONAL_OFFICE", "BRANCH"]),
  country: z.string().length(2, "Choose a country."),
  city: z.string().trim().max(80, "Use 80 characters or fewer."),
});

export const departmentSchema = z.object({
  id: z.string().optional(),
  branchId: z.string().min(1, "Choose a branch."),
  parentId: optionalId,
  leadId: optionalId,
  name,
});

export const idSchema = z.object({ id: z.string().min(1) });

export type BranchInput = z.infer<typeof branchSchema>;
export type DepartmentInput = z.infer<typeof departmentSchema>;
