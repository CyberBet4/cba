import { CheckCircle2, Circle } from "lucide-react";

import {
  passwordRequirements,
  PASSWORD_MIN_LENGTH,
} from "@/features/auth/lib/password-policy";
import { cn } from "@/lib/utils";

/**
 * Live feedback for the documented prototype policy. Each item uses both an
 * icon and text so state is not communicated by colour alone.
 */
export function PasswordRequirements({ password }: { password: string }) {
  const metCount = passwordRequirements.filter((requirement) =>
    requirement.test(password),
  ).length;

  return (
    <div className="rounded-lg border border-border bg-surface-sunken p-3">
      <p className="text-[11px] font-medium text-foreground">
        Password requirements
      </p>
      <ul className="mt-2 grid gap-x-4 gap-y-1.5 text-[11px] leading-4 sm:grid-cols-2">
        {passwordRequirements.map((requirement) => {
          const met = requirement.test(password);

          return (
            <li
              key={requirement.id}
              className={cn(
                "flex items-start gap-1.5",
                met ? "text-success" : "text-muted-foreground",
              )}
            >
              {met ? (
                <CheckCircle2
                  className="mt-px size-3 shrink-0"
                  aria-hidden="true"
                />
              ) : (
                <Circle
                  className="mt-px size-3 shrink-0"
                  aria-hidden="true"
                />
              )}
              <span>
                {requirement.id === "length"
                  ? `At least ${PASSWORD_MIN_LENGTH} characters`
                  : requirement.label}
                <span className="sr-only">
                  {met ? " — requirement met" : " — not met"}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
      <p className="sr-only" role="status" aria-live="polite">
        {metCount} of {passwordRequirements.length} password requirements met.
      </p>
    </div>
  );
}
