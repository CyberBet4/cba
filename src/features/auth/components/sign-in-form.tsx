"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { LockKeyhole } from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";

import { PasswordInput } from "@/components/forms/password-input";
import {
  FormField,
  fieldDescribedBy,
} from "@/components/forms/form-field";
import { AuthScreenHeader } from "@/components/auth/auth-screen-header";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { authAdapter, MOCK_DEMO_CREDENTIALS } from "@/features/auth/adapters";
import {
  AuthErrorAlert,
  AuthSuccessAlert,
} from "@/features/auth/components/auth-alerts";
import { DemoCredentials } from "@/features/auth/components/demo-credentials";
import { showDemoCredentials } from "@/features/auth/config";
import { savePrototypeSession } from "@/features/auth/lib/prototype-session";
import { savePendingTwoFactor } from "@/features/auth/lib/pending-two-factor";
import {
  signInSchema,
  type SignInValues,
} from "@/features/auth/schemas/sign-in";
import type { AuthError } from "@/features/auth/types";
import { cn } from "@/lib/utils";

const REDIRECT_DELAY_MS = 700;

export function SignInForm() {
  const router = useRouter();
  const [serverError, setServerError] = useState<AuthError | null>(null);
  const [signedIn, setSignedIn] = useState(false);
  const redirectTimer = useRef<number | null>(null);
  const submitButtonRef = useRef<HTMLButtonElement>(null);
  const submitInFlight = useRef(false);

  const form = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "", remember: false },
    mode: "onTouched",
    reValidateMode: "onChange",
  });

  const {
    register,
    handleSubmit,
    control,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = form;

  const emailValue = useWatch({ control, name: "email" }) ?? "";
  const passwordValue = useWatch({ control, name: "password" }) ?? "";
  const credentialsValid = signInSchema.safeParse({
    email: emailValue,
    password: passwordValue,
    remember: false,
  }).success;
  const busy = isSubmitting || signedIn;
  const submitDisabled = busy || !credentialsValid;
  const idleDisabled = !busy && !credentialsValid;

  useEffect(() => {
    return () => {
      if (redirectTimer.current) {
        window.clearTimeout(redirectTimer.current);
      }
    };
  }, []);

  async function onSubmit(values: SignInValues) {
    if (submitInFlight.current) return;

    submitInFlight.current = true;
    setServerError(null);

    try {
      const result = await authAdapter.signIn(values);

      if (!result.ok) {
        const fieldErrors = result.error.fieldErrors;
        if (fieldErrors) {
          for (const [field, message] of Object.entries(fieldErrors)) {
            if (!message) continue;
            setError(field as keyof SignInValues, {
              type: "server",
              message,
            });
          }
        }

        setServerError(result.error);
        return;
      }

      if (result.status === "two-factor-required") {
        savePendingTwoFactor({
          challenge: result.challenge,
          remember: values.remember,
        });
        router.push("/two-factor");
        return;
      }

      savePrototypeSession(result.session, values.remember);
      setSignedIn(true);
      redirectTimer.current = window.setTimeout(() => {
        router.replace("/overview");
      }, REDIRECT_DELAY_MS);
    } catch {
      setServerError({
        code: "unexpected",
        message:
          "Something went wrong while signing you in. Please try again.",
      });
    } finally {
      submitInFlight.current = false;
    }
  }

  function fillDemoCredentials() {
    setServerError(null);
    setValue("email", MOCK_DEMO_CREDENTIALS.email, {
      shouldDirty: true,
      shouldValidate: false,
    });
    setValue("password", MOCK_DEMO_CREDENTIALS.password, {
      shouldDirty: true,
      shouldValidate: false,
    });
    form.clearErrors(["email", "password"]);
  }

  return (
    <>
      <AuthScreenHeader
        badge="Internal access"
        badgeIcon={LockKeyhole}
        title="Sign in to CBA"
        description="Use your PayRep staff credentials to access the core banking workspace."
      />

      {serverError ? (
        <AuthErrorAlert
          error={serverError}
          onDismiss={() => {
            setServerError(null);
            submitButtonRef.current?.focus();
          }}
        />
      ) : null}

      {signedIn ? (
        <AuthSuccessAlert message="Credentials verified. Taking you to your workspace…" />
      ) : null}

      <form
        noValidate
        onSubmit={(event) => {
          void handleSubmit(onSubmit)(event);
        }}
        aria-busy={busy}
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
            disabled={busy}
            aria-invalid={Boolean(errors.email) || undefined}
            aria-describedby={fieldDescribedBy("email", {
              error: errors.email?.message,
            })}
            {...register("email")}
          />
        </FormField>

        <FormField
          id="password"
          label="Password"
          error={errors.password?.message}
          hint="At least 8 characters."
          action={
            <Link
              href="/forgot-password"
              className="rounded-sm text-[13px] font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-none"
            >
              Forgot password?
            </Link>
          }
        >
          <PasswordInput
            id="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            disabled={busy}
            aria-invalid={Boolean(errors.password) || undefined}
            aria-describedby={fieldDescribedBy("password", {
              error: errors.password?.message,
              hint: "At least 8 characters.",
            })}
            {...register("password")}
          />
        </FormField>

        <div className="flex items-center gap-2.5">
          <Controller
            control={control}
            name="remember"
            render={({ field }) => (
              <Checkbox
                id="remember"
                ref={field.ref}
                checked={field.value}
                onCheckedChange={(checked) => field.onChange(checked === true)}
                onBlur={field.onBlur}
                disabled={busy}
              />
            )}
          />
          <Label
            htmlFor="remember"
            className="cursor-pointer text-[13px] font-normal text-muted-foreground select-none"
          >
            Keep me signed in on this device
          </Label>
        </div>

        <Button
          ref={submitButtonRef}
          type="submit"
          size="lg"
          className={cn(
            "w-full disabled:opacity-100",
            idleDisabled &&
              "disabled:border-border disabled:bg-muted disabled:text-muted-foreground disabled:shadow-none",
          )}
          disabled={submitDisabled}
          aria-disabled={submitDisabled}
          aria-busy={isSubmitting}
        >
          {isSubmitting ? (
            <>
              <Spinner />
              Signing in…
            </>
          ) : signedIn ? (
            "Signed in"
          ) : (
            "Sign in"
          )}
        </Button>

        <p className="sr-only" role="status" aria-live="polite">
          {isSubmitting
            ? "Signing in, please wait."
            : signedIn
              ? "Signed in. Redirecting to your workspace."
              : ""}
        </p>
      </form>

      {showDemoCredentials ? (
        <DemoCredentials onFill={fillDemoCredentials} disabled={busy} />
      ) : null}
    </>
  );
}
