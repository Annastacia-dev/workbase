"use client";

import { useState, useTransition } from "react";

import type { PeopleActionState } from "@/lib/people-action";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

type EditDialogProps = {
  title: string;
  trigger: React.ReactNode;
  children: React.ReactNode;
  onSave: (data: FormData) => Promise<PeopleActionState>;
  onDelete?: () => Promise<PeopleActionState>;
};

/** A form in a dialog that stays open, with its values, if saving fails. */
export function EditDialog({
  title,
  trigger,
  children,
  onSave,
  onDelete,
}: EditDialogProps) {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function run(change: () => Promise<PeopleActionState>) {
    setError(undefined);
    startTransition(async () => {
      const result = await change();
      setConfirming(false);
      setError(result.error);
      if (!result.error) setOpen(false);
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setConfirming(false);
        setError(undefined);
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            run(() => onSave(data));
          }}
        >
          {children}
          {error ? (
            <p role="alert" className="text-destructive">
              {error}
            </p>
          ) : null}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : "Save"}
            </Button>
            {onDelete ? (
              <Button
                type="button"
                variant={confirming ? "destructive" : "ghost"}
                disabled={pending}
                onClick={() =>
                  confirming ? run(onDelete) : setConfirming(true)
                }
              >
                {confirming ? "Yes, delete it" : "Delete"}
              </Button>
            ) : null}
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function DialogField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="grid gap-2 font-medium">
      {label}
      <span className="font-normal">{children}</span>
    </label>
  );
}
