import type { Metadata } from "next";

import { AuthCard } from "@/components/auth-card";

import { ResetPasswordForm } from "./reset-password-form";

export const metadata: Metadata = { title: "Choose a new password" };

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const { token } = await searchParams;

  if (typeof token !== "string") {
    return (
      <AuthCard
        title="This link isn’t complete"
        description="Open the link from your email again, or ask for a new one."
        footer={{ href: "/forgot-password", label: "Ask for a new link" }}
      />
    );
  }

  return (
    <AuthCard
      title="Choose a new password"
      description="You’ll be signed out on every device."
      footer={{ href: "/login", label: "Go to sign in" }}
    >
      <ResetPasswordForm token={token} />
    </AuthCard>
  );
}
