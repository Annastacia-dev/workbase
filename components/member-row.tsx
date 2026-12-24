"use client";

import { useState, useTransition } from "react";
import type { MembershipRole } from "@prisma/client";

import {
  removeMemberAction,
  updateMemberRoleAction,
} from "@/lib/members/actions";
import { MEMBERSHIP_ROLES } from "@/lib/members/constants";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type MemberRowProps = {
  organizationId: string;
  organizationName: string;
  membershipId: string;
  role: MembershipRole;
  fullName: string;
  email: string;
};

export function MemberRow({
  organizationId,
  organizationName,
  membershipId,
  role,
  fullName,
  email,
}: MemberRowProps) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const [confirming, setConfirming] = useState(false);

  function changeRole(nextRole: string) {
    setError(undefined);
    startTransition(async () => {
      const result = await updateMemberRoleAction({
        organizationId,
        membershipId,
        role: nextRole,
      });
      setError(result.error);
    });
  }

  function remove() {
    setError(undefined);
    startTransition(async () => {
      const result = await removeMemberAction({ organizationId, membershipId });
      setConfirming(false);
      setError(result.error);
    });
  }

  return (
    <li className="grid gap-2 py-3 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1 basis-48">
          <p className="truncate text-sm font-medium">{fullName}</p>
          <p className="truncate text-sm text-muted-foreground">{email}</p>
        </div>
        <Select value={role} onValueChange={changeRole} disabled={pending}>
          <SelectTrigger className="w-36" aria-label={`Role for ${fullName}`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {MEMBERSHIP_ROLES.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Dialog open={confirming} onOpenChange={setConfirming}>
          <DialogTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              disabled={pending}
              aria-label={`Remove ${fullName}`}
            >
              Remove
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Remove {fullName}?</DialogTitle>
              <DialogDescription>
                They will lose access to {organizationName}. Their account stays
                active, so you can add them again later.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">Cancel</Button>
              </DialogClose>
              <Button variant="destructive" onClick={remove} disabled={pending}>
                {pending ? "Removing…" : "Remove member"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </li>
  );
}
