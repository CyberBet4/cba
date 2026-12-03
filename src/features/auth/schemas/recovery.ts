import { z } from "zod";

import {
  PASSWORD_MIN_LENGTH,
  passwordRequirements,
} from "@/features/auth/lib/password-policy";

/**
 * Recovery request validation. The response is intentionally independent of
 * whether the address belongs to an account.
 */
export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Enter your work email.")
    .max(254, "Email address is too long.")
    .email("Enter a valid email address."),
});

export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;

/**
 * Prototype password policy. The backend must enforce the confirmed CBA
 * policy; this schema exists to give users useful, explicit feedback.
 */
export const newPasswordSchema = z
  .string()
  .min(1, "Enter a new password.")
  .superRefine((value, ctx) => {
    if (!value) return;

    for (const requirement of passwordRequirements) {
      if (!requirement.test(value)) {
        ctx.addIssue({
          code: "custom",
          message:
            requirement.id === "length"
              ? `Use at least ${PASSWORD_MIN_LENGTH} characters.`
              : `Include ${requirement.label.toLowerCase()}.`,
        });
      }
    }
  });

export const resetPasswordSchema = z
  .object({
    password: newPasswordSchema,
    confirmPassword: z.string().min(1, "Re-enter your new password."),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;

export const twoFactorSchema = z.object({
  code: z
    .string()
    .min(1, "Enter the 6-digit verification code.")
    .regex(/^\d{6}$/, "Enter the 6-digit verification code."),
});

export type TwoFactorValues = z.infer<typeof twoFactorSchema>;
