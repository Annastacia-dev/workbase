"use client";

import { acceptInvitationAction } from "@/lib/invitations/actions";
import { AccountForm } from "@/components/account-form";

const FIELDS = {
  "signed-in": [],
  existing: ["currentPassword"],
  new: ["fullName", "newPassword"],
} satisfies Record<string, React.ComponentProps<typeof AccountForm>["fields"]>;

type AcceptFormProps = { token: string; mode: keyof typeof FIELDS };

export function AcceptForm({ token, mode }: AcceptFormProps) {
  return (
    <AccountForm
      fields={FIELDS[mode]}
      submitLabel="Accept invitation"
      pendingLabel="Joining…"
      onSubmit={({ fullName, newPassword, currentPassword }) =>
        acceptInvitationAction(token, {
          fullName,
          password: newPassword ?? currentPassword,
        })
      }
    />
  );
}
