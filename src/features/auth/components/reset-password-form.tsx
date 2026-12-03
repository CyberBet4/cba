"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Link2Off,
} from "lucide-react";
import { useForm, useWatch } from "react-hook-form";

import { AuthScreenHeader } from "@/components/auth/auth-screen-header";
import {
  fieldDescribedBy,
  FormField,
} from "@/components/forms/form-field";
import { PasswordInput } from "@/components/forms/password-input";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { authAdapter } from "@/features/auth/adapters";
import { AuthErrorAlert } from "@/features/auth/components/auth-alerts";
import { PasswordRequirements } from "@/features/auth/components/password-requirements";
import {
  resetPasswordSchema,
  type ResetPasswordValues,
} from "@/features/auth/schemas/recovery";
import type { AuthError } from "@/features/auth/types";

type LinkState =
  | { status: "checking" }
  | { status: "valid"; maskedEmail?: string }
  | { status: "invalid" }
  | { status: "expired" };

export function ResetPasswordForm({ token }: { token: string }) {
  const [link, setLink] = useState<LinkState>(
    token ? { status: "checking" } : { status: "invalid" },
  );
  const [serverError, setServerError] = useState<AuthError | null>(null);
  const [updated, setUpdated] = useState(false);
  const successHeading = useRef<HTMLHeadingElement>(null);

  const form = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
    mode: "onSubmit",
    reValidateMode: "onChange",
  });

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = form;

  const password =
    useWatch({ control, name: "password" }) ?? "";

  useEffect(() => {
    if (!token) return;

    let active = true;

    authAdapter
      .validateRecoveryToken(token)
      .then((result) => {
        if (!active) return;

        if (result.status === "valid") {
          setLink({ status: "valid", maskedEmail: result.maskedEmail });
          return;
        }

        setLink({ status: result.status });
      })
      .catch(() => {
        if (active) setLink({ status: "invalid" });
      });

    return () => {
      active = false;
    };
  }, [token]);

  useEffect(() => {
    if (updated) {
      successHeading.current?.focus();
    }
  }, [updated]);

  async function onSubmit(values: ResetPasswordValues) {
    if (link.status !== "valid") return;

    setServerError(null);

    try {
      const result = await authAdapter.resetPassword({
        token,
        password: values.password,
      });

      if (!result.ok) {
        if (result.error.code === "token_expired") {
          setLink({ status: "expired" });
          return;
        }

        if (result.error.code === "invalid_token") {
          setLink({ status: "invalid" });
          return;
        }

        setServerError(result.error);
        return;
      }

      setUpdated(true);
    } catch {
      setServerError({
        code: "unexpected",
        message:
          "We couldn't update your password. Please try again.",
      });
    }
  }

  if (link.status === "checking") {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-center">
        <Spinner className="size-5 text-muted-foreground" />
        <p
          className="mt-3 text-[13px] text-muted-foreground"
          role="status"
          aria-live="polite"
        >
          Checking your recovery link…
        </p>
      </div>
    );
  }

  if (link.status === "invalid" || link.status === "expired") {
    const expired = link.status === "expired";

    return (
      <>
        <div className="flex size-10 items-center justify-center rounded-lg border border-border bg-muted text-muted-foreground">
          <Link2Off className="size-[18px]" aria-hidden="true" />
        </div>

        <h1 className="mt-5 text-[1.4rem] leading-tight font-semibold tracking-[-0.02em] text-foreground">
          {expired ? "Recovery link expired" : "Recovery link is invalid"}
        </h1>
        <p className="mt-2 text-[13px] leading-5 text-muted-foreground">
          {expired
            ? "This link is no longer valid. Request a new recovery email to continue."
            : "This link is invalid or incomplete. Request a new recovery email to continue."}
        </p>

        <Button asChild size="lg" className="mt-6 w-full">
          <Link href="/forgot-password">Request a new recovery email</Link>
        </Button>

        <div className="mt-6 border-t border-border pt-5 text-center">
          <Link
            href="/sign-in"
            className="inline-flex items-center gap-1.5 rounded-sm text-[13px] font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-none"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Back to sign in
          </Link>
        </div>
      </>
    );
  }

  if (updated) {
    return (
      <>
        <div className="flex size-10 items-center justify-center rounded-lg border border-success-border bg-success-soft text-success">
          <CheckCircle2 className="size-[18px]" aria-hidden="true" />
        </div>

        <h1
          ref={successHeading}
          tabIndex={-1}
          className="mt-5 text-[1.4rem] leading-tight font-semibold tracking-[-0.02em] text-foreground focus-visible:outline-none"
        >
          Password updated
        </h1>
        <p className="mt-2 text-[13px] leading-5 text-muted-foreground">
          Your password has been updated. Sign in with your new password to
          continue.
        </p>

        <Button asChild size="lg" className="mt-6 w-full">
          <Link href="/sign-in">Return to sign in</Link>
        </Button>
      </>
    );
  }

  return (
    <>
      <AuthScreenHeader
        badge="Password reset"
        badgeIcon={KeyRound}
        title="Set a new password"
        description="Choose a strong password for your CBA account."
      />

      {link.maskedEmail ? (
        <p className="-mt-3 mb-6 text-[12px] text-muted-foreground">
          Resetting access for{" "}
          <span className="font-medium text-foreground">
            {link.maskedEmail}
          </span>
        </p>
      ) : null}

      {serverError ? (
        <AuthErrorAlert
          error={serverError}
          onDismiss={() => setServerError(null)}
        />
      ) : null}

      <form
        noValidate
        onSubmit={(event) => {
          void handleSubmit(onSubmit)(event);
        }}
        aria-busy={isSubmitting}
        className="space-y-5"
      >
        <FormField
          id="password"
          label="New password"
          error={errors.password?.message}
        >
          <PasswordInput
            id="password"
            toggleLabel="new password"
            autoComplete="new-password"
            placeholder="Enter a new password"
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.password) || undefined}
            aria-describedby={fieldDescribedBy("password", {
              error: errors.password?.message,
            })}
            {...register("password")}
          />
        </FormField>

        <PasswordRequirements password={password} />

        <FormField
          id="confirmPassword"
          label="Confirm new password"
          error={errors.confirmPassword?.message}
        >
          <PasswordInput
            id="confirmPassword"
            toggleLabel="password confirmation"
            autoComplete="new-password"
            placeholder="Re-enter the new password"
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.confirmPassword) || undefined}
            aria-describedby={fieldDescribedBy("confirmPassword", {
              error: errors.confirmPassword?.message,
            })}
            {...register("confirmPassword")}
          />
        </FormField>

        <Button
          type="submit"
          size="lg"
          className="w-full"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <>
              <Spinner />
              Updating password…
            </>
          ) : (
            "Update password"
          )}
        </Button>

        <p className="sr-only" role="status" aria-live="polite">
          {isSubmitting ? "Updating your password." : ""}
        </p>
      </form>

      <div className="mt-6 border-t border-border pt-5 text-center">
        <Link
          href="/sign-in"
          className="inline-flex items-center gap-1.5 rounded-sm text-[13px] font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-none"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Back to sign in
        </Link>
      </div>
    </>
  );
}
