"use client";

import { useState, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import type { InviteResult as Result } from "@/lib/invitations/actions";
import { inviteFormSchema, type InviteInput } from "@/lib/invitations/schema";
import { InviteResult } from "@/components/invite-result";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type InviteFormProps = {
  action: (values: unknown) => Promise<Result>;
  roles: { id: string; name: string }[];
  defaultRoleId: string;
  /** The role to preselect again after someone is invited. */
  nextRoleId?: string;
  /** Set to invite one particular person. */
  email?: string;
  /** Only used by platform admins. */
  organizationId?: string;
};

export function InviteForm({
  action,
  roles,
  defaultRoleId,
  nextRoleId = defaultRoleId,
  email,
  organizationId,
}: InviteFormProps) {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<Result>({});

  const form = useForm<InviteInput>({
    resolver: zodResolver(inviteFormSchema),
    defaultValues: { email: email ?? "", roleId: defaultRoleId },
  });

  function onSubmit(values: InviteInput) {
    setResult({});
    startTransition(async () => {
      const next = await action({ ...values, organizationId });
      setResult(next);
      if (!next.error) form.reset({ email: email ?? "", roleId: nextRoleId });
    });
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
        <div className="grid items-start gap-4 sm:grid-cols-[1fr_12rem]">
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input
                    type="email"
                    autoComplete="off"
                    placeholder="name@company.com"
                    readOnly={Boolean(email)}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="roleId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Role</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {roles.map((role) => (
                      <SelectItem key={role.id} value={role.id}>
                        {role.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <InviteResult result={result} />
        <Button type="submit" disabled={pending} className="w-fit">
          {pending ? "Inviting…" : "Invite"}
        </Button>
      </form>
    </Form>
  );
}
