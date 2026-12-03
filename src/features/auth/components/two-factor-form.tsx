"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft } from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";

import { AuthScreenHeader } from "@/components/auth/auth-screen-header";
import { OtpInput } from "@/components/forms/otp-input";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { authAdapter, MOCK_TOTP_CODE } from "@/features/auth/adapters";
import {
  AuthErrorAlert,
  AuthSuccessAlert,
} from "@/features/auth/components/auth-alerts";
import { AuthenticatorIllustration } from "@/features/auth/components/authenticator-illustration";
import { showDemoCredentials } from "@/features/auth/config";
import { usePendingTwoFactor } from "@/features/auth/hooks/use-pending-two-factor";
import { useHydrated } from "@/hooks/use-hydrated";
import { clearPendingTwoFactor } from "@/features/auth/lib/pending-two-factor";
import { savePrototypeSession } from "@/features/auth/lib/prototype-session";
import {
  twoFactorSchema,
  type TwoFactorValues,
} from "@/features/auth/schemas/recovery";
import type { AuthError } from "@/features/auth/types";
import { cn } from "@/lib/utils";

const REDIRECT_DELAY_MS = 700;

export function TwoFactorForm() {
  const router = useRouter();
  const hydrated = useHydrated();
  const pending = usePendingTwoFactor();
  const [serverError, setServerError] = useState<AuthError | null>(null);
  const [verified, setVerified] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const redirectTimer = useRef<number | null>(null);
  const verificationInFlight = useRef(false);

  const form = useForm<TwoFactorValues>({
    resolver: zodResolver(twoFactorSchema),
    defaultValues: { code: "" },
    mode: "onSubmit",
  });

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = form;

  const code = useWatch({ control, name: "code" }) ?? "";
  const isCodeComplete = /^\d{6}$/.test(code);
  const busy = isSubmitting || verifying || verified;
  const idleDisabled = !busy && !isCodeComplete;

  useEffect(() => {
    if (hydrated && !pending && !verified) {
      router.replace("/sign-in");
    }
  }, [hydrated, pending, verified, router]);

  useEffect(() => {
    return () => {
      if (redirectTimer.current) {
        window.clearTimeout(redirectTimer.current);
      }
    };
  }, []);

  function focusCode() {
    document.getElementById("code-0")?.focus();
  }

  /**
   * Single guarded submission path for both automatic completion and the
   * manual Verify button. The ref is set synchronously, so a paste + button
   * click (or any double event) cannot issue two verification requests.
   */
  async function attemptVerification(rawCode: string) {
    if (verificationInFlight.current || verified) return;

    const parsed = twoFactorSchema.safeParse({ code: rawCode });
    if (!parsed.success) {
      setError("code", {
        type: "validate",
        message:
          parsed.error.issues[0]?.message ??
          "Enter the 6-digit verification code.",
      });
      window.requestAnimationFrame(focusCode);
      return;
    }

    if (!pending) return;

    verificationInFlight.current = true;
    setVerifying(true);
    setServerError(null);

    try {
      const result = await authAdapter.verifyTwoFactor({
        challengeId: pending.challenge.id,
        code: parsed.data.code,
        remember: pending.remember,
      });

      if (!result.ok) {
        if (result.error.fieldErrors?.code) {
          setError("code", {
            type: "server",
            message: result.error.fieldErrors.code,
          });
        }
        setServerError(result.error);
        return;
      }

      savePrototypeSession(result.session, pending.remember);
      setVerified(true);

      redirectTimer.current = window.setTimeout(() => {
        clearPendingTwoFactor();
        router.replace("/overview");
      }, REDIRECT_DELAY_MS);
    } catch {
      setServerError({
        code: "unexpected",
        message: "We couldn't verify that code. Please try again.",
      });
    } finally {
      verificationInFlight.current = false;
      setVerifying(false);
    }
  }

  function onManualSubmit(values: TwoFactorValues) {
    void attemptVerification(values.code);
  }

  function handleAutoComplete(completeCode: string) {
    void attemptVerification(completeCode);
  }

  function backToSignIn() {
    clearPendingTwoFactor();
    router.replace("/sign-in");
  }

  if (!hydrated || !pending) {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-center">
        <Spinner className="size-5 text-muted-foreground" />
        <p
          className="mt-3 text-[13px] text-muted-foreground"
          role="status"
          aria-live="polite"
        >
          {hydrated ? "Returning to sign in…" : "Preparing verification…"}
        </p>
      </div>
    );
  }

  return (
    <>
      <AuthenticatorIllustration />

      <AuthScreenHeader
        title="Verify your identity"
        description="Open Google Authenticator on your registered device and enter the six-digit verification code to continue."
      />

      {serverError ? (
        <AuthErrorAlert
          error={serverError}
          onDismiss={() => {
            setServerError(null);
            focusCode();
          }}
        />
      ) : null}

      {verified ? (
        <AuthSuccessAlert
          title="Identity verified"
          message="Taking you to your workspace…"
        />
      ) : null}

      <form
        noValidate
        onSubmit={(event) => {
          void handleSubmit(onManualSubmit, () => {
            window.requestAnimationFrame(focusCode);
          })(event);
        }}
        aria-busy={busy}
      >
        <Controller
          control={control}
          name="code"
          render={({ field }) => (
            <OtpInput
              id="code"
              label="Verification code"
              value={field.value}
              onChange={field.onChange}
              onComplete={handleAutoComplete}
              disabled={busy}
              invalid={Boolean(errors.code)}
              error={errors.code?.message}
              hint="Enter the current code from your authenticator app."
              autoFocus
            />
          )}
        />

        <Button
          type="submit"
          size="lg"
          className={cn(
            "mt-6 w-full disabled:opacity-100",
            idleDisabled &&
              "disabled:border-border disabled:bg-muted disabled:text-muted-foreground disabled:shadow-none",
          )}
          disabled={busy || !isCodeComplete}
          aria-disabled={busy || !isCodeComplete}
          aria-busy={isSubmitting || verifying}
        >
          {isSubmitting || verifying ? (
            <>
              <Spinner />
              Verifying…
            </>
          ) : verified ? (
            "Verified"
          ) : (
            "Verify code"
          )}
        </Button>
      </form>

      <p className="sr-only" role="status" aria-live="polite">
        {isSubmitting || verifying
          ? "Verifying your code, please wait."
          : verified
            ? "Identity verified. Redirecting to your workspace."
            : ""}
      </p>

      <div className="mt-6 border-t border-border pt-5 text-center">
        <button
          type="button"
          onClick={backToSignIn}
          disabled={busy}
          className="inline-flex items-center gap-1.5 rounded-sm text-[13px] font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-none disabled:pointer-events-none disabled:opacity-60"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Back to sign in
        </button>
      </div>

      {showDemoCredentials ? (
        <div className="mt-5 rounded-lg border border-dashed border-border-strong bg-surface-sunken px-3.5 py-2.5">
          <p className="text-[11px] leading-4 text-muted-foreground">
            <span className="font-semibold tracking-wide uppercase">
              Prototype
            </span>{" "}
            — use code{" "}
            <span className="font-mono font-medium text-foreground">
              {MOCK_TOTP_CODE}
            </span>
            . Verification submits automatically. No real authenticator is
            involved.
          </p>
        </div>
      ) : null}
    </>
  );
}
