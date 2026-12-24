"use client";

import type { Role } from "@prisma/client";
import { Plus } from "lucide-react";

import { deleteRoleAction, saveRoleAction } from "@/lib/roles/actions";
import { PERMISSIONS } from "@/lib/roles/permissions";
import { DialogField, EditDialog } from "@/components/people/edit-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function RoleDialog({
  role,
}: {
  role?: Pick<Role, "id" | "name" | "permissions">;
}) {
  return (
    <EditDialog
      title={role ? `Edit ${role.name}` : "Add a role"}
      trigger={
        role ? (
          <Button variant="outline" size="sm" aria-label={`Edit ${role.name}`}>
            Edit
          </Button>
        ) : (
          <Button>
            <Plus /> Add role
          </Button>
        )
      }
      onSave={(data) =>
        saveRoleAction({
          id: role?.id,
          name: data.get("name"),
          permissions: data.getAll("permissions"),
        })
      }
      onDelete={role ? () => deleteRoleAction({ id: role.id }) : undefined}
    >
      <DialogField label="Name">
        <Input
          name="name"
          required
          defaultValue={role?.name}
          placeholder="Payroll officer"
        />
      </DialogField>
      <fieldset className="grid gap-3">
        <legend className="mb-3 font-medium">What can they do?</legend>
        {PERMISSIONS.map((permission) => (
          <label
            key={permission.value}
            className="flex cursor-pointer items-start gap-3"
          >
            <input
              type="checkbox"
              name="permissions"
              value={permission.value}
              defaultChecked={role?.permissions.includes(permission.value)}
              className="mt-0.5 size-4 shrink-0 accent-primary"
            />
            <span>
              {permission.label}
              <span className="block text-muted-foreground">
                {permission.description}
              </span>
            </span>
          </label>
        ))}
      </fieldset>
    </EditDialog>
  );
}
