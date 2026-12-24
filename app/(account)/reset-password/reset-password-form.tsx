"use client";

import { resetPassword } from "@/lib/auth/actions";
import { AccountForm } from "@/components/account-form";

export function ResetPasswordForm({ token }: { token: string }) {
  return (
    <AccountForm
      fields={["newPassword"]}
      submitLabel="Change password"
      pendingLabel="Changing…"
      onSubmit={({ newPassword }) =>
        resetPassword({ token, password: newPassword })
      }
    />
  );
}
