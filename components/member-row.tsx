"use client";

import { useState, useTransition } from "react";

import { removeMemberAction } from "@/lib/members/actions";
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
  roleId: string;
  roles: { id: string; name: string }[];
  changeRoleAction: (values: unknown) => Promise<{ error?: string }>;
  removable?: boolean;
  fullName: string;
  email: string;
};

export function MemberRow({
  organizationId,
  organizationName,
  membershipId,
  roleId,
  roles,
  changeRoleAction,
  removable = false,
  fullName,
  email,
}: MemberRowProps) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const [confirming, setConfirming] = useState(false);

  function changeRole(nextRoleId: string) {
    setError(undefined);
    startTransition(async () => {
      const result = await changeRoleAction({
        organizationId,
        membershipId,
        roleId: nextRoleId,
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
        <Select value={roleId} onValueChange={changeRole} disabled={pending}>
          <SelectTrigger className="w-44" aria-label={`Role for ${fullName}`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {roles.map((item) => (
              <SelectItem key={item.id} value={item.id}>
                {item.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {removable ? (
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
        ) : null}
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </li>
  );
}
