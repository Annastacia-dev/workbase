"use client";

import { requestPasswordReset } from "@/lib/auth/actions";
import { AccountForm } from "@/components/account-form";

export function ForgotPasswordForm() {
  return (
    <AccountForm
      fields={["email"]}
      submitLabel="Send link"
      pendingLabel="Sending…"
      onSubmit={requestPasswordReset}
    />
  );
}
