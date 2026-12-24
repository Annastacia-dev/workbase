"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch, type FieldPath } from "react-hook-form";

import { saveEmployeeAction } from "@/lib/employees/actions";
import { EMPLOYEE_STATUSES, EMPLOYMENT_TYPES } from "@/lib/employees/constants";
import { employeeSchema, type EmployeeInput } from "@/lib/employees/schema";
import type { Option } from "@/components/people/structure-dialogs";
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
import { NativeSelect } from "@/components/ui/native-select";

const NULLABLE = ["managerId", "dottedManagerId"];

export function EmployeeForm({
  defaultValues,
  departments,
  people,
}: {
  defaultValues: EmployeeInput;
  departments: { label: string; options: Option[] }[];
  people: Option[];
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const form = useForm<EmployeeInput>({
    resolver: zodResolver(employeeSchema),
    defaultValues,
  });
  const [type, status] = useWatch({
    control: form.control,
    name: ["type", "status"],
  });
  const endDateRequired = type === "CONTRACT" || status === "LEFT";

  function onSubmit(values: EmployeeInput) {
    setError(undefined);
    startTransition(async () => {
      const result = await saveEmployeeAction(values);
      setError(result?.error);
    });
  }

  function field(
    name: FieldPath<EmployeeInput>,
    label: string,
    control: { type?: string; options?: React.ReactNode } = {}
  ) {
    return (
      <FormField
        control={form.control}
        name={name}
        render={({ field: { value, onChange, ...props } }) => (
          <FormItem>
            <FormLabel>{label}</FormLabel>
            <FormControl>
              {control.options ? (
                <NativeSelect
                  {...props}
                  value={value ?? ""}
                  onChange={(event) =>
                    onChange(
                      event.target.value ||
                        (NULLABLE.includes(name) ? null : "")
                    )
                  }
                >
                  {control.options}
                </NativeSelect>
              ) : (
                <Input
                  {...props}
                  type={control.type}
                  value={value ?? ""}
                  onChange={onChange}
                  autoComplete="off"
                />
              )}
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    );
  }

  const options = (items: Option[]) =>
    items.map((item) => (
      <option key={item.value} value={item.value}>
        {item.label}
      </option>
    ));

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-6">
        <div className="grid items-start gap-4 sm:grid-cols-2">
          {field("fullName", "Full name")}
          {field("jobTitle", "Job title")}
          {field("email", "Work email (optional)", { type: "email" })}
          {field("phone", "Phone (optional)", { type: "tel" })}
          <div className="sm:col-span-2">
            {field("departmentId", "Department", {
              options: (
                <>
                  <option value="">Choose a department</option>
                  {departments.map((group) => (
                    <optgroup key={group.label} label={group.label}>
                      {options(group.options)}
                    </optgroup>
                  ))}
                </>
              ),
            })}
          </div>
          {field("managerId", "Reports to", {
            options: (
              <>
                <option value="">No one</option>
                {options(people)}
              </>
            ),
          })}
          {field("dottedManagerId", "Also reports to (optional)", {
            options: (
              <>
                <option value="">No one else</option>
                {options(people)}
              </>
            ),
          })}
          {field("type", "Employment type", {
            options: options(EMPLOYMENT_TYPES),
          })}
          {field("status", "Status", { options: options(EMPLOYEE_STATUSES) })}
          {field("startDate", "Start date", { type: "date" })}
          {field("endDate", endDateRequired ? "End date" : "End date (optional)", {
            type: "date",
          })}
        </div>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <div className="flex gap-2">
          <Button type="submit" disabled={pending}>
            {pending ? "Saving…" : "Save employee"}
          </Button>
          <Button asChild variant="outline">
            <Link
              href={
                defaultValues.id
                  ? `/dashboard/employees/${defaultValues.id}`
                  : "/dashboard/employees"
              }
            >
              Cancel
            </Link>
          </Button>
        </div>
      </form>
    </Form>
  );
}
