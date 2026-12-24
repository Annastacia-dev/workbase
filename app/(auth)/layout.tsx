import { redirect } from "next/navigation";

import { getAuthenticatedUser } from "@/lib/auth/session";
import { AuthShell } from "@/components/brand/auth-shell";

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (await getAuthenticatedUser()) {
    redirect("/dashboard");
  }

  return <AuthShell>{children}</AuthShell>;
}
