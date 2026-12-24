import type { Metadata } from "next";
import { connection } from "next/server";

import { emailEnabled } from "@/lib/email/send";
import { AuthCard } from "@/components/auth-card";

import { ForgotPasswordForm } from "./forgot-password-form";

export const metadata: Metadata = { title: "Reset your password" };

const footer = { href: "/login", label: "Back to sign in" };

export default async function ForgotPasswordPage() {
  // Read the email settings when the page is opened, not when it's built.
  await connection();

  if (!emailEnabled && process.env.NODE_ENV !== "development") {
    return (
      <AuthCard
        title="Reset your password"
        description="Password reset by email isn’t available yet. Contact the Workbase team for help."
        footer={footer}
      />
    );
  }

  return (
    <AuthCard
      title="Reset your password"
      description="Enter your email and we’ll send you a link to choose a new one."
      footer={footer}
    >
      <ForgotPasswordForm />
    </AuthCard>
  );
}
