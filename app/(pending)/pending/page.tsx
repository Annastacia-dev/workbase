import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { getCurrentMembership } from "@/lib/auth/get-current-org";
import { isSuperuser } from "@/lib/auth/superuser";
import { signOut } from "@/lib/auth/actions";
import { AuthShell } from "@/components/brand/auth-shell";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Waiting for access",
};

export default async function PendingPage() {
  const result = await getCurrentMembership();

  if (!result) {
    redirect("/login");
  }

  if (await isSuperuser(result.user.id)) {
    redirect("/admin");
  }

  if (result.membership) {
    redirect("/dashboard");
  }

  return (
    <AuthShell>
      <Card>
        <CardHeader>
          <CardTitle>Your account is ready</CardTitle>
          <CardDescription>
            You’re not part of an organization yet. Ask your company to invite
            you using this email, then open the link they send.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Signed in as {result.user.email ?? "your account"}.
        </CardContent>
        <CardFooter>
          <form action={signOut}>
            <Button type="submit" variant="outline">
              Sign out
            </Button>
          </form>
        </CardFooter>
      </Card>
    </AuthShell>
  );
}
