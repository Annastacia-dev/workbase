import type { Metadata } from "next";

import {
  cancelInvitationAction,
  inviteAction,
  renewInvitationAction,
} from "@/lib/invitations/actions";
import { getInvitations, invitationDetail } from "@/lib/invitations/queries";
import { InvitationRow } from "@/components/invitation-row";
import { InviteForm } from "@/components/invite-form";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Invitations" };

export default async function InvitationsPage() {
  const { organization, invitations, roles, defaultRoleId } =
    await getInvitations();

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <PageHeader
        title="Invitations"
        description={`Let people sign in to ${organization.name}. If the email matches an employee, their record is linked to the login.`}
      />

      <Card>
        <CardHeader>
          <CardTitle>Invite someone</CardTitle>
        </CardHeader>
        <CardContent>
          <InviteForm
            action={inviteAction}
            roles={roles}
            defaultRoleId={defaultRoleId}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Waiting for an answer</CardTitle>
        </CardHeader>
        <CardContent>
          {invitations.length > 0 ? (
            <ul className="divide-y">
              {invitations.map((invitation) => (
                <InvitationRow
                  key={invitation.id}
                  id={invitation.id}
                  email={invitation.email}
                  detail={invitationDetail(invitation)}
                  renewAction={renewInvitationAction}
                  cancelAction={cancelInvitationAction}
                />
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              No open invitations.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
