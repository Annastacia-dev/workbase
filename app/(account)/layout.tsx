import type { Metadata } from "next";

import { AuthShell } from "@/components/brand/auth-shell";

// Links to these pages carry a secret token, so don't pass the address on.
export const metadata: Metadata = {
  referrer: "no-referrer",
  robots: { index: false },
};

/** Pages reached from an email. They work whether or not you're signed in. */
export default function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AuthShell>{children}</AuthShell>;
}
