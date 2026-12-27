"use client";

import { useActionState } from "react";
import { VenetianMask } from "lucide-react";

import { startMasqueradeAction } from "@/lib/masquerade/actions";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";

export function MasqueradeForm({
  roles,
}: {
  roles: { id: string; name: string }[];
}) {
  const [state, action, pending] = useActionState(startMasqueradeAction, {});

  return (
    <form action={action} className="grid gap-2">
      <Label htmlFor="masquerade-role">Role</Label>
      <div className="flex flex-wrap items-center gap-3">
        <NativeSelect id="masquerade-role" name="roleId" className="w-48">
          {roles.map((role) => (
            <option key={role.id} value={role.id}>
              {role.name}
            </option>
          ))}
        </NativeSelect>
        <Button type="submit" variant="outline" disabled={pending}>
          <VenetianMask />
          {pending ? "Starting…" : "Masquerade"}
        </Button>
      </div>
      {state.error ? (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
