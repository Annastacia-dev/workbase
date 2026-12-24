"use client";

import type { Branch } from "@prisma/client";
import { Pencil, Plus } from "lucide-react";

import { countryLabel } from "@/lib/organizations/constants";
import {
  deleteBranchAction,
  deleteDepartmentAction,
  saveBranchAction,
  saveDepartmentAction,
} from "@/lib/structure/actions";
import { BRANCH_TYPES } from "@/lib/structure/constants";
import { DialogField, EditDialog } from "@/components/people/edit-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";

export type Option = { value: string; label: string };

export function BranchDialog({
  branch,
  countries,
}: {
  branch?: Pick<Branch, "id" | "name" | "type" | "country" | "city">;
  countries: string[];
}) {
  return (
    <EditDialog
      title={branch ? `Edit ${branch.name}` : "Add a branch"}
      trigger={
        branch ? (
          <Button variant="outline" size="sm" aria-label={`Edit ${branch.name}`}>
            Edit
          </Button>
        ) : (
          <Button>
            <Plus /> Add branch
          </Button>
        )
      }
      onSave={(data) =>
        saveBranchAction({ ...Object.fromEntries(data), id: branch?.id })
      }
      onDelete={
        branch ? () => deleteBranchAction({ id: branch.id }) : undefined
      }
    >
      <DialogField label="Name">
        <Input
          name="name"
          required
          defaultValue={branch?.name}
          placeholder="Mombasa Branch"
        />
      </DialogField>
      <DialogField label="Type">
        <NativeSelect name="type" defaultValue={branch?.type ?? "BRANCH"}>
          {BRANCH_TYPES.map((type) => (
            <option key={type.value} value={type.value}>
              {type.label}
            </option>
          ))}
        </NativeSelect>
      </DialogField>
      <DialogField label="Country">
        <NativeSelect
          name="country"
          defaultValue={branch?.country ?? countries[0]}
        >
          {countries.map((country) => (
            <option key={country} value={country}>
              {countryLabel(country)}
            </option>
          ))}
        </NativeSelect>
      </DialogField>
      <DialogField label="City (optional)">
        <Input name="city" defaultValue={branch?.city ?? ""} />
      </DialogField>
    </EditDialog>
  );
}

export function DepartmentDialog({
  department,
  branchId,
  parentId = null,
  parentName,
  parents,
  people,
}: {
  department?: { id: string; name: string; leadId: string | null };
  branchId: string;
  parentId?: string | null;
  /** The branch or department a new one is added to. */
  parentName?: string;
  parents: Option[];
  people: Option[];
}) {
  const newTitle = parentId ? "Add a sub-department" : "Add a department";
  let trigger = (
    <Button
      variant="outline"
      size="sm"
      aria-label={`Add a department to ${parentName}`}
    >
      <Plus /> Department
    </Button>
  );
  if (department) {
    trigger = (
      <Button variant="ghost" size="icon" aria-label={`Edit ${department.name}`}>
        <Pencil />
      </Button>
    );
  } else if (parentId) {
    trigger = (
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Add a sub-department to ${parentName}`}
      >
        <Plus />
      </Button>
    );
  }

  return (
    <EditDialog
      title={department ? `Edit ${department.name}` : newTitle}
      trigger={trigger}
      onSave={(data) =>
        saveDepartmentAction({
          id: department?.id,
          branchId,
          name: data.get("name"),
          parentId: data.get("parentId") || null,
          leadId: data.get("leadId") || null,
        })
      }
      onDelete={
        department
          ? () => deleteDepartmentAction({ id: department.id })
          : undefined
      }
    >
      <DialogField label="Name">
        <Input
          name="name"
          required
          defaultValue={department?.name}
          placeholder="Finance"
        />
      </DialogField>
      <DialogField label="Sits under">
        <NativeSelect name="parentId" defaultValue={parentId ?? ""}>
          <option value="">Nothing, it’s a top-level department</option>
          {parents.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </NativeSelect>
      </DialogField>
      <DialogField label="Head of department">
        <NativeSelect name="leadId" defaultValue={department?.leadId ?? ""}>
          <option value="">No one yet</option>
          {people.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </NativeSelect>
      </DialogField>
    </EditDialog>
  );
}
