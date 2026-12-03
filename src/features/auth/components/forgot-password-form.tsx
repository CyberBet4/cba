"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  KeyRound,
  MailCheck,
  RefreshCw,
} from "lucide-react";
import { useForm } from "react-hook-form";

import { AuthScreenHeader } from "@/components/auth/auth-screen-header";
import {
  fieldDescribedBy,
  FormField,
} from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import {
  authAdapter,
  MOCK_EXPIRED_RECOVERY_TOKEN,
  MOCK_RECOVERY_TOKEN,
} from "@/features/auth/adapters";
import {
  AuthErrorAlert,
} from "@/features/auth/components/auth-alerts";
import { showDemoCredentials } from "@/features/auth/config";
import {
  forgotPasswordSchema,
  type ForgotPasswordValues,
} from "@/features/auth/schemas/recovery";
import type { AuthError } from "@/features/auth/types";

interface SentState {
  email: string;
  maskedEmail: string;
}

export function ForgotPasswordForm() {
  const [serverError, setServerError] = useState<AuthError | null>(null);
  const [sent, setSent] = useState<SentState | null>(null);
  const [resendStatus, setResendStatus] = useState<
    "idle" | "sending" | "sent"
  >("idle");
  const [resendError, setResendError] = useState<AuthError | null>(null);
  const confirmationHeading = useRef<HTMLHeadingElement>(null);
  const hasSent = sent !== null;

  const form = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
    mode: "onSubmit",
    reValidateMode: "onChange",
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = form;

  useEffect(() => {
    if (hasSent) {
      confirmationHeading.current?.focus();
    }
  }, [hasSent]);

  async function onSubmit(values: ForgotPasswordValues) {
    setServerError(null);

    try {
      const result = await authAdapter.requestPasswordReset({
        email: values.email,
      });

      if (!result.ok) {
        setServerError(result.error);
        return;
      }

      setSent({
        email: values.email.trim(),
        maskedEmail: result.maskedEmail,
      });
    } catch {
      setServerError({
        code: "unexpected",
        message:
          "We couldn't send recovery instructions. Please try again.",
      });
    }
  }

  async function resend() {
    if (!sent) return;

    setResendError(null);
    setResendStatus("sending");

    try {
      const result = await authAdapter.requestPasswordReset({
        email: sent.email,
      });

      if (!result.ok) {
        setResendError(result.error);
        setResendStatus("idle");
        return;
      }

      setSent((current) =>
        current ? { ...current, maskedEmail: result.maskedEmail } : current,
      );
      setResendStatus("sent");
    } catch {
      setResendError({
        code: "unexpected",
        message:
          "We couldn't resend recovery instructions. Please try again.",
      });
      setResendStatus("idle");
    }
  }

  if (sent) {
    const isSending = resendStatus === "sending";

    return (
      <>
        <div className="flex size-10 items-center justify-center rounded-lg border border-success-border bg-success-soft text-success">
          <MailCheck className="size-[18px]" aria-hidden="true" />
        </div>

        <h1
          ref={confirmationHeading}
          tabIndex={-1}
          className="mt-5 text-[1.4rem] leading-tight font-semibold tracking-[-0.02em] text-foreground focus-visible:outline-none"
        >
          Check your email
        </h1>
        <p className="mt-2 text-[13px] leading-5 text-muted-foreground">
          If an account matches{" "}
          <span className="font-medium text-foreground">
            {sent.maskedEmail}
          </span>
          , we&apos;ve sent password recovery instructions to it.
        </p>
        <p className="mt-3 text-[13px] leading-5 text-muted-foreground">
          Open the email and follow the instructions to choose a new password.
          If it does not arrive, check your spam folder or resend it below.
        </p>

        <div className="mt-5 rounded-lg border border-border bg-surface-sunken p-3.5 text-[11px] leading-4 text-muted-foreground">
          For your security, we do not confirm whether an email address is
          registered. Recovery instructions are only sent to a matching work
          address.
        </div>

        {resendError ? (
          <div className="mt-5">
            <AuthErrorAlert
              error={resendError}
              onDismiss={() => setResendError(null)}
            />
          </div>
        ) : null}

        {resendStatus === "sent" ? (
          <p
            className="mt-5 text-[12px] text-success"
            role="status"
            aria-live="polite"
          >
            Recovery instructions have been sent again.
          </p>
        ) : null}

        <Button
          type="button"
          variant="secondary"
          className={resendStatus === "sent" ? "mt-2 w-full" : "mt-5 w-full"}
          onClick={resend}
          disabled={isSending}
          aria-busy={isSending}
        >
          {isSending ? (
            <>
              <Spinner />
              Resending…
            </>
          ) : (
            <>
              <RefreshCw className="size-4" aria-hidden="true" />
              Resend recovery email
            </>
          )}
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

        {showDemoCredentials ? (
          <div className="mt-5 rounded-lg border border-dashed border-border-strong bg-surface-sunken p-3.5">
            <p className="text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
              Prototype recovery
            </p>
            <p className="mt-1.5 text-[11px] leading-4 text-muted-foreground">
              Simulate the email action to review the reset screen. Development
              only.
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <Button asChild variant="secondary" size="sm">
                <Link
                  href={`/reset-password?token=${MOCK_RECOVERY_TOKEN}`}
                >
                  Open valid link
                </Link>
              </Button>
              <Button asChild variant="ghost" size="sm">
                <Link
                  href={`/reset-password?token=${MOCK_EXPIRED_RECOVERY_TOKEN}`}
                >
                  Open expired link
                </Link>
              </Button>
            </div>
          </div>
        ) : null}
      </>
    );
  }

  return (
    <>
      <AuthScreenHeader
        badge="Password recovery"
        badgeIcon={KeyRound}
        title="Forgot your password?"
        description="Enter your registered work email and we'll send password recovery instructions."
      />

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
        <FormField id="email" label="Work email" error={errors.email?.message}>
          <Input
            id="email"
            type="email"
            inputMode="email"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="name@payrep.ng"
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.email) || undefined}
            aria-describedby={fieldDescribedBy("email", {
              error: errors.email?.message,
            })}
            {...register("email")}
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
              Sending…
            </>
          ) : (
            "Send recovery instructions"
          )}
        </Button>

        <p className="sr-only" role="status" aria-live="polite">
          {isSubmitting ? "Sending recovery instructions." : ""}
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
