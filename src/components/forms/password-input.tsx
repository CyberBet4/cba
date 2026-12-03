"use client";

import * as React from "react";
import { Eye, EyeOff } from "lucide-react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export type PasswordInputProps = React.ComponentProps<"input"> & {
  /** Used in the visibility toggle's accessible name, e.g. "new password". */
  toggleLabel?: string;
};

/**
 * Password control with an accessible visibility toggle.
 * The toggle never submits the surrounding form.
 */
const PasswordInput = React.forwardRef<HTMLInputElement, PasswordInputProps>(
  function PasswordInput(
    { className, disabled, id, toggleLabel = "password", ...props },
    ref,
  ) {
    const [visible, setVisible] = React.useState(false);

    return (
      <div className="relative">
        <Input
          ref={ref}
          id={id}
          type={visible ? "text" : "password"}
          disabled={disabled}
          className={cn("pr-11", className)}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          disabled={disabled}
          aria-label={`${visible ? "Hide" : "Show"} ${toggleLabel}`}
          aria-pressed={visible}
          aria-controls={id}
          title={`${visible ? "Hide" : "Show"} ${toggleLabel}`}
          className={cn(
            "absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-md text-muted-foreground",
            "transition-colors hover:text-foreground",
            "focus-visible:ring-[3px] focus-visible:ring-ring/20 focus-visible:outline-none",
            "disabled:pointer-events-none disabled:opacity-60",
          )}
        >
          {visible ? (
            <EyeOff className="size-4" aria-hidden="true" />
          ) : (
            <Eye className="size-4" aria-hidden="true" />
          )}
        </button>
      </div>
    );
  },
);

export { PasswordInput };
