import { z } from "zod";

// Better Auth stores emails in lowercase.
const emailSchema = (message: string) =>
  z.string().trim().toLowerCase().pipe(z.email(message));

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(72, "Password must be 72 characters or fewer.");

export const signupSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Enter your full name.")
    .max(80, "Name must be 80 characters or fewer."),
  email: emailSchema("Enter a valid work email."),
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema("Enter a valid email."),
  password: z.string().min(1, "Enter your password."),
  rememberMe: z.boolean(),
});

export const forgotPasswordSchema = z.object({
  email: emailSchema("Enter a valid email."),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1),
  password: passwordSchema,
});

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
