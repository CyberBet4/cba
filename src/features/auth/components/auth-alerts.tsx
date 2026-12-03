"use client";

import { useEffect, useRef } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  Link2Off,
  LockKeyhole,
  ShieldAlert,
  WifiOff,
  X,
} from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import type { AuthError, AuthErrorCode } from "@/features/auth/types";
import { cn } from "@/lib/utils";

const ERROR_TITLES: Record<AuthErrorCode, string> = {
  invalid_credentials: "Unable to sign in",
  account_locked: "Account locked",
  network_error: "Service unavailable",
  unexpected: "Something went wrong",
  invalid_code: "Verification failed",
  code_expired: "Code expired",
  invalid_token: "Invalid recovery link",
  token_expired: "Recovery link expired",
  weak_password: "Password not accepted",
};

const ERROR_ICONS: Record<AuthErrorCode, typeof AlertCircle> = {
  invalid_credentials: AlertCircle,
  account_locked: LockKeyhole,
  network_error: WifiOff,
  unexpected: AlertCircle,
  invalid_code: ShieldAlert,
  code_expired: Clock3,
  invalid_token: Link2Off,
  token_expired: Clock3,
  weak_password: AlertCircle,
};

/**
 * Form-level authentication failure. Focus moves to the alert when a new
 * failure arrives so keyboard and screen-reader users are not stranded.
 */
export function AuthErrorAlert({
  error,
  onDismiss,
}: {
  error: AuthError;
  onDismiss?: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const Icon = ERROR_ICONS[error.code] ?? AlertCircle;

  useEffect(() => {
    ref.current?.focus();
  }, [error]);

  return (
    <Alert
      ref={ref}
      tabIndex={-1}
      variant="error"
      className="mb-5 items-start pr-10 focus-visible:outline-none"
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <AlertTitle>{ERROR_TITLES[error.code]}</AlertTitle>
        <AlertDescription>{error.message}</AlertDescription>
      </div>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss error"
          className={cn(
            "absolute top-2 right-2 flex size-6 items-center justify-center rounded-sm text-destructive/70",
            "transition-colors hover:bg-destructive/10 hover:text-destructive",
            "focus-visible:ring-[3px] focus-visible:ring-destructive/20 focus-visible:outline-none",
          )}
        >
          <X className="size-3.5" aria-hidden="true" />
        </button>
      ) : null}
    </Alert>
  );
}

export function AuthSuccessAlert({
  message,
  title = "Signed in",
}: {
  message: string;
  title?: string;
}) {
  return (
    <Alert variant="success" role="status" className="mb-5 items-start">
      <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <AlertTitle>{title}</AlertTitle>
        <AlertDescription>{message}</AlertDescription>
      </div>
    </Alert>
  );
}
