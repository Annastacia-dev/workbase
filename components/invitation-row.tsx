"use client";

import { useState, useTransition } from "react";

import type { InviteResult as Result } from "@/lib/invitations/actions";
import { InviteResult } from "@/components/invite-result";
import { Button } from "@/components/ui/button";

type InvitationRowProps = {
  id: string;
  email: string;
  /** For example "HR manager · Expires 3 Jan 2027". */
  detail: string;
  renewAction: (values: unknown) => Promise<Result>;
  cancelAction: (values: unknown) => Promise<Result>;
  /** Only used by platform admins. */
  organizationId?: string;
};

export function InvitationRow({
  id,
  email,
  detail,
  renewAction,
  cancelAction,
  organizationId,
}: InvitationRowProps) {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<Result>({});

  function run(action: InvitationRowProps["renewAction"]) {
    setResult({});
    startTransition(async () => {
      setResult(await action({ id, organizationId }));
    });
  }

  return (
    <li className="grid gap-3 py-3 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-0 flex-1 basis-48 text-sm">
          <p className="truncate font-medium">{email}</p>
          <p className="text-muted-foreground">{detail}</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          disabled={pending}
          aria-label={`Send ${email} a new link`}
          onClick={() => run(renewAction)}
        >
          New link
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={pending}
          aria-label={`Cancel the invitation to ${email}`}
          onClick={() => run(cancelAction)}
        >
          Cancel
        </Button>
      </div>
      <InviteResult result={result} />
    </li>
  );
}
