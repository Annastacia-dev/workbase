import { z } from "zod";

export const addMemberFormSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email("Enter a valid email.")),
  roleId: z.string().min(1, "Choose a role."),
});

const organizationId = z.string().min(1);
const membershipId = z.string().min(1);

export const addMemberSchema = addMemberFormSchema.extend({ organizationId });

export const updateMemberRoleSchema = z.object({
  organizationId,
  membershipId,
  roleId: z.string().min(1, "Choose a role."),
});

export const removeMemberSchema = z.object({ organizationId, membershipId });

export type AddMemberFormInput = z.infer<typeof addMemberFormSchema>;
export type AddMemberInput = z.infer<typeof addMemberSchema>;
export type UpdateMemberRoleInput = z.infer<typeof updateMemberRoleSchema>;
export type RemoveMemberInput = z.infer<typeof removeMemberSchema>;
