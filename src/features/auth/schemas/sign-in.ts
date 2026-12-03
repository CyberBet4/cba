import { z } from "zod";

/**
 * Sign-in validation only enforces what the client can know. Password policy
 * is intentionally not applied here: existing CBA credentials may predate the
 * current policy, and policy enforcement belongs to the backend.
 */
export const signInSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Enter your work email.")
    .max(254, "Email address is too long.")
    .email("Enter a valid email address."),
  password: z
    .string()
    .min(1, "Enter your password.")
    .min(8, "Use at least 8 characters.")
    .max(128, "Password is too long."),
  remember: z.boolean(),
});

export type SignInValues = z.infer<typeof signInSchema>;
