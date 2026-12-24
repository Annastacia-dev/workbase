import { z } from "zod";

const organizationId = z.string().min(1);
const membershipId = z.string().min(1);

export const updateMemberRoleSchema = z.object({
  organizationId,
  membershipId,
  roleId: z.string().min(1, "Choose a role."),
});

export const removeMemberSchema = z.object({ organizationId, membershipId });

export type UpdateMemberRoleInput = z.infer<typeof updateMemberRoleSchema>;
export type RemoveMemberInput = z.infer<typeof removeMemberSchema>;
