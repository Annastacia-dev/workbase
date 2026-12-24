"use client";

import { useState, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import type { MembershipRole } from "@prisma/client";
import { useForm } from "react-hook-form";

import { addMemberAction } from "@/lib/members/actions";
import { MEMBERSHIP_ROLES } from "@/lib/members/constants";
import {
  addMemberFormSchema,
  type AddMemberFormInput,
} from "@/lib/members/schema";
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

type AddMemberFormProps = {
  organizationId: string;
  defaultRole: MembershipRole;
};

export function AddMemberForm({
  organizationId,
  defaultRole,
}: AddMemberFormProps) {
  const [pending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string>();
  const [formSuccess, setFormSuccess] = useState<string>();

  const form = useForm<AddMemberFormInput>({
    resolver: zodResolver(addMemberFormSchema),
    defaultValues: { email: "", role: defaultRole },
  });

  function onSubmit(values: AddMemberFormInput) {
    setFormError(undefined);
    setFormSuccess(undefined);
    startTransition(async () => {
      const result = await addMemberAction({ ...values, organizationId });
      if (result.error) {
        setFormError(result.error);
        return;
      }
      setFormSuccess(`Added ${values.email}.`);
      form.reset({ email: "", role: "EMPLOYEE" });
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
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="role"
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
                    {MEMBERSHIP_ROLES.map((role) => (
                      <SelectItem key={role.value} value={role.value}>
                        {role.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        {formError ? (
          <p role="alert" className="text-sm text-destructive">
            {formError}
          </p>
        ) : null}
        {formSuccess ? (
          <p role="status" className="text-sm text-muted-foreground">
            {formSuccess}
          </p>
        ) : null}
        <Button type="submit" disabled={pending} className="w-fit">
          {pending ? "Adding…" : "Add member"}
        </Button>
      </form>
    </Form>
  );
}
