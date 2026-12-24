"use client";

import { useState, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { passwordSchema } from "@/lib/auth/schema";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";

const FIELDS = {
  email: {
    label: "Email",
    type: "email",
    autoComplete: "email",
    rule: z.string().trim().pipe(z.email("Enter a valid email.")),
  },
  fullName: {
    label: "Full name",
    type: "text",
    autoComplete: "name",
    rule: z.string().trim().min(2, "Enter your full name."),
  },
  newPassword: {
    label: "Choose a password",
    type: "password",
    autoComplete: "new-password",
    rule: passwordSchema,
  },
  currentPassword: {
    label: "Password",
    type: "password",
    autoComplete: "current-password",
    rule: z.string().min(1, "Enter your password."),
  },
} as const;

type FieldName = keyof typeof FIELDS;
type Values = Partial<Record<FieldName, string>>;

type AccountFormProps = {
  fields: FieldName[];
  submitLabel: string;
  pendingLabel: string;
  onSubmit: (
    values: Values
  ) => Promise<{ error?: string; notice?: string } | undefined>;
};

/** A short form that is replaced by a notice once it succeeds. */
export function AccountForm({
  fields,
  submitLabel,
  pendingLabel,
  onSubmit,
}: AccountFormProps) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const form = useForm<Values>({
    resolver: zodResolver(
      z.object(
        Object.fromEntries(fields.map((name) => [name, FIELDS[name].rule]))
      ) as z.ZodType<Values, Values>
    ),
    defaultValues: Object.fromEntries(fields.map((name) => [name, ""])),
  });

  if (notice) return <p role="status">{notice}</p>;

  function submit(values: Values) {
    setError(undefined);
    startTransition(async () => {
      const result = await onSubmit(values);
      setError(result?.error);
      setNotice(result?.notice);
    });
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="grid gap-4">
        {fields.map((name) => (
          <FormField
            key={name}
            control={form.control}
            name={name}
            render={({ field }) => (
              <FormItem>
                <FormLabel>{FIELDS[name].label}</FormLabel>
                <FormControl>
                  <Input
                    type={FIELDS[name].type}
                    autoComplete={FIELDS[name].autoComplete}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        ))}
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <Button type="submit" disabled={pending}>
          {pending ? pendingLabel : submitLabel}
        </Button>
      </form>
    </Form>
  );
}
