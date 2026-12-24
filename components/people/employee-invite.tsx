"use client";

import { useState } from "react";

import {
  cancelInvitationAction,
  inviteAction,
  renewInvitationAction,
  type InviteResult as Result,
} from "@/lib/invitations/actions";
import { InvitationRow } from "@/components/invitation-row";
import { InviteForm } from "@/components/invite-form";
import { InviteResult } from "@/components/invite-result";

type EmployeeInviteProps = {
  email: string;
  roles: { id: string; name: string }[];
  defaultRoleId: string;
  invitation: { id: string; detail: string } | null;
};

export function EmployeeInvite({
  email,
  roles,
  defaultRoleId,
  invitation,
}: EmployeeInviteProps) {
  // Kept here because the form goes away once there is an invitation, and the
  // link it returned can't be shown again.
  const [invited, setInvited] = useState<Result>({});

  if (!invitation) {
    return (
      <InviteForm
        action={async (values) => {
          const result = await inviteAction(values);
          setInvited(result);
          return result;
        }}
        email={email}
        roles={roles}
        defaultRoleId={defaultRoleId}
      />
    );
  }

  const replacing =
    (action: (values: unknown) => Promise<Result>) => (values: unknown) => {
      setInvited({});
      return action(values);
    };
  return (
    <div className="grid gap-3">
      <ul>
        <InvitationRow
          id={invitation.id}
          email={email}
          detail={invitation.detail}
          renewAction={replacing(renewInvitationAction)}
          cancelAction={replacing(cancelInvitationAction)}
        />
      </ul>
      <InviteResult result={invited} />
    </div>
  );
}
