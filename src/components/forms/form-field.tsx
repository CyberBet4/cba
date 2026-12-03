import * as React from "react";

import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface FormFieldProps {
  /** Must match the id of the form control rendered as a child. */
  id: string;
  label: string;
  /** Optional element aligned to the end of the label row (e.g. a text link). */
  action?: React.ReactNode;
  /** Client or server-side validation message for this field. */
  error?: string;
  /** Persistent guidance rendered below the control when there is no error. */
  hint?: string;
  className?: string;
  children: React.ReactNode;
}

/**
 * Shared field scaffold: label row, control slot, and message slot.
 * The control is responsible for `aria-invalid` and `aria-describedby`
 * pointing at the generated message ids.
 */
function FormField({
  id,
  label,
  action,
  error,
  hint,
  className,
  children,
}: FormFieldProps) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <Label htmlFor={id}>{label}</Label>
        {action}
      </div>
      {children}
      {error ? (
        <p
          id={`${id}-error`}
          className="text-xs leading-5 font-medium text-destructive"
        >
          {error}
        </p>
      ) : hint ? (
        <p
          id={`${id}-hint`}
          className="text-xs leading-5 text-muted-foreground"
        >
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** Builds the `aria-describedby` value for a form control inside FormField. */
function fieldDescribedBy(id: string, options?: { hint?: string; error?: string }) {
  if (options?.error) return `${id}-error`;
  if (options?.hint) return `${id}-hint`;
  return undefined;
}

export { FormField, fieldDescribedBy };
