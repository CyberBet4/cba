"use client";

import { FlaskConical } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  MOCK_DEMO_CREDENTIALS,
  MOCK_TOTP_CODE,
} from "@/features/auth/adapters";

/**
 * Development-only review aid. It is never rendered in a production build and
 * must not exist in a production authentication screen.
 */
export function DemoCredentials({
  onFill,
  disabled,
}: {
  onFill: () => void;
  disabled?: boolean;
}) {
  return (
    <div className="mt-6 border-t border-border pt-5">
      <div className="rounded-lg border border-dashed border-border-strong bg-surface-sunken p-3.5">
        <div className="flex items-center justify-between gap-3">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
            <FlaskConical className="size-3.5" aria-hidden="true" />
            Prototype access
          </p>
          <span className="rounded-full border border-border bg-card px-2 py-0.5 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
            Mock
          </span>
        </div>

        <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-[11px]">
          <dt className="text-muted-foreground">Email</dt>
          <dd className="truncate font-mono text-foreground select-all">
            {MOCK_DEMO_CREDENTIALS.email}
          </dd>
          <dt className="text-muted-foreground">Password</dt>
          <dd className="font-mono text-foreground select-all">
            {MOCK_DEMO_CREDENTIALS.password}
          </dd>
          <dt className="text-muted-foreground">2FA code</dt>
          <dd className="font-mono text-foreground select-all">
            {MOCK_TOTP_CODE}
          </dd>
        </dl>

        <p className="mt-2 text-[11px] leading-4 text-muted-foreground">
          Continue with the code above on the verification screen. Local mock
          only — no real authentication is performed.
        </p>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={onFill}
          disabled={disabled}
          className="mt-3 w-full"
        >
          Use demo credentials
        </Button>

        <p className="mt-2 text-[11px] leading-4 text-muted-foreground">
          Development build only. The code is simulated.
        </p>
      </div>
    </div>
  );
}
