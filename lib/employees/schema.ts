import { z } from "zod";

const optionalId = z.string().min(1).nullable();

export const employeeSchema = z
  .object({
    id: z.string().optional(),
    fullName: z
      .string()
      .trim()
      .min(2, "Enter their full name.")
      .max(120, "Use 120 characters or fewer."),
    jobTitle: z
      .string()
      .trim()
      .min(2, "Enter a job title.")
      .max(120, "Use 120 characters or fewer."),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .pipe(z.union([z.literal(""), z.email("Enter a valid email.")])),
    phone: z.string().trim().max(30, "Use 30 characters or fewer."),
    departmentId: z.string().min(1, "Choose a department."),
    managerId: optionalId,
    dottedManagerId: optionalId,
    type: z.enum(["PERMANENT", "CONTRACT", "CASUAL"]),
    status: z.enum(["ACTIVE", "ON_LEAVE", "LEFT"]),
    startDate: z.iso.date("Choose a start date."),
    endDate: z.union([z.literal(""), z.iso.date("Choose a valid date.")]),
  })
  .superRefine((data, ctx) => {
    const issue = (path: string, message: string) =>
      ctx.addIssue({ code: "custom", path: [path], message });

    if (!data.endDate && data.type === "CONTRACT") {
      issue("endDate", "Contracts need an end date.");
    } else if (!data.endDate && data.status === "LEFT") {
      issue("endDate", "Enter their last day.");
    } else if (data.endDate && data.endDate < data.startDate) {
      issue("endDate", "The end date is before the start date.");
    }
    if (data.managerId && data.managerId === data.dottedManagerId) {
      issue("dottedManagerId", "Choose someone other than the main manager.");
    }
  });

export type EmployeeInput = z.infer<typeof employeeSchema>;
