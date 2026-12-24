import type { Metadata } from "next";

import { AuthCard } from "@/components/auth-card";

import { VerifyEmailForm } from "./verify-email-form";

export const metadata: Metadata = { title: "Confirm your email" };

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const { token } = await searchParams;
  const footer = { href: "/login", label: "Go to sign in" };

  if (typeof token !== "string") {
    return (
      <AuthCard
        title="This link isn’t complete"
        description="Open the link from your email again."
        footer={footer}
      />
    );
  }

  return (
    <AuthCard
      title="Confirm your email"
      description="One click and your Workbase account is ready."
      footer={footer}
    >
      <VerifyEmailForm token={token} />
    </AuthCard>
  );
}
