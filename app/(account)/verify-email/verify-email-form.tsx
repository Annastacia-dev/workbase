"use client";

import { verifyEmail } from "@/lib/auth/actions";
import { AccountForm } from "@/components/account-form";

/** A button, so that email scanners opening the link don't use it up. */
export function VerifyEmailForm({ token }: { token: string }) {
  return (
    <AccountForm
      fields={[]}
      submitLabel="Confirm email"
      pendingLabel="Confirming…"
      onSubmit={() => verifyEmail(token)}
    />
  );
}
