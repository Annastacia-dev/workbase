import { z } from "zod";

import { passwordSchema } from "@/lib/auth/schema";

export const inviteFormSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email("Enter a valid email.")),
  roleId: z.string().min(1, "Choose a role."),
});

/** For platform admins, who can act on any organization. */
export const adminInviteSchema = inviteFormSchema.extend({
  organizationId: z.string().min(1),
});
export const adminInvitationIdSchema = z.object({
  id: z.string().min(1),
  organizationId: z.string().min(1),
});

export const acceptNewSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Enter your full name.")
    .max(80, "Name must be 80 characters or fewer."),
  password: passwordSchema,
});
export const acceptExistingSchema = z.object({
  password: z.string().min(1, "Enter your password."),
});

export type InviteInput = z.infer<typeof inviteFormSchema>;
