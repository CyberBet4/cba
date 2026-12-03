"use client";

import * as React from "react";

import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface OtpInputProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Called when the final digit is entered or a complete code is inserted. */
  onComplete?: (value: string) => void;
  length?: number;
  disabled?: boolean;
  invalid?: boolean;
  error?: string;
  hint?: string;
  autoFocus?: boolean;
}

/**
 * Segmented six-digit code input.
 *
 * Missing positions are held as spaces internally so editing one box never
 * shifts the digits that follow it. A complete paste fills from the beginning.
 */
export function OtpInput({
  id,
  label,
  value,
  onChange,
  onComplete,
  length = 6,
  disabled,
  invalid,
  error,
  hint,
  autoFocus,
}: OtpInputProps) {
  const inputRefs = React.useRef<Array<HTMLInputElement | null>>([]);

  const digits = React.useMemo(
    () =>
      Array.from({ length }, (_, index) => {
        const char = value[index];
        return char && char !== " " ? char : "";
      }),
    [value, length],
  );

  const messageId = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  const commit = (
    nextDigits: string[],
    focusIndex?: number,
    forceComplete = false,
  ) => {
    const next = nextDigits
      .map((digit) => digit || " ")
      .join("")
      .replace(/\s+$/, "");
    const wasComplete = value.length === length && !value.includes(" ");
    const isComplete = next.length === length && !next.includes(" ");

    onChange(next);

    if (focusIndex !== undefined) {
      const target = Math.min(Math.max(focusIndex, 0), length - 1);
      inputRefs.current[target]?.focus();
      inputRefs.current[target]?.select();
    }

    // Auto-verify when the code first becomes complete, or whenever a full
    // code is pasted/autofilled. Editing one digit of a rejected complete code
    // must not retrigger verification on every keystroke.
    if (isComplete && (!wasComplete || forceComplete)) {
      onComplete?.(next);
    }
  };

  const setDigit = (index: number, rawValue: string) => {
    const cleaned = rawValue.replace(/\D/g, "");
    if (!cleaned) {
      const next = [...digits];
      next[index] = "";
      commit(next);
      return;
    }

    if (cleaned.length > 1) {
      const fillFromStart = cleaned.length === length;
      const start = fillFromStart ? 0 : index;
      const next = [...digits];

      for (let offset = 0; offset < cleaned.length; offset += 1) {
        const target = start + offset;
        if (target >= length) break;
        next[target] = cleaned[offset];
      }

      commit(next, Math.min(start + cleaned.length, length - 1), true);
      return;
    }

    const next = [...digits];
    next[index] = cleaned;
    commit(next, Math.min(index + 1, length - 1));
  };

  const handlePaste = (
    index: number,
    event: React.ClipboardEvent<HTMLInputElement>,
  ) => {
    const cleaned = event.clipboardData.getData("text").replace(/\D/g, "");
    if (!cleaned) return;

    event.preventDefault();
    const start = cleaned.length >= length ? 0 : index;
    const next = [...digits];

    for (let offset = 0; offset < cleaned.length; offset += 1) {
      const target = start + offset;
      if (target >= length) break;
      next[target] = cleaned[offset];
    }

    commit(next, Math.min(start + cleaned.length, length - 1), true);
  };

  const handleKeyDown = (
    index: number,
    event: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (event.key === "Backspace") {
      if (digits[index]) {
        event.preventDefault();
        const next = [...digits];
        next[index] = "";
        commit(next, index);
        return;
      }

      if (index > 0) {
        event.preventDefault();
        const next = [...digits];
        next[index - 1] = "";
        commit(next, index - 1);
      }
      return;
    }

    if (event.key === "Delete") {
      event.preventDefault();
      const next = [...digits];
      next[index] = "";
      commit(next, index);
      return;
    }

    if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      inputRefs.current[index - 1]?.focus();
      inputRefs.current[index - 1]?.select();
    }

    if (event.key === "ArrowRight" && index < length - 1) {
      event.preventDefault();
      inputRefs.current[index + 1]?.focus();
      inputRefs.current[index + 1]?.select();
    }

    if (event.key === "Home") {
      event.preventDefault();
      inputRefs.current[0]?.focus();
      inputRefs.current[0]?.select();
    }

    if (event.key === "End") {
      event.preventDefault();
      inputRefs.current[length - 1]?.focus();
      inputRefs.current[length - 1]?.select();
    }
  };

  return (
    <div className="space-y-1.5">
      <Label htmlFor={`${id}-0`} id={`${id}-label`}>
        {label}
      </Label>

      <div
        role="group"
        aria-labelledby={`${id}-label`}
        aria-describedby={messageId}
        className="grid w-full max-w-[20rem] grid-cols-6 gap-1.5 sm:gap-2"
      >
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(element) => {
              inputRefs.current[index] = element;
            }}
            id={`${id}-${index}`}
            value={digit}
            onChange={(event) => setDigit(index, event.target.value)}
            onKeyDown={(event) => handleKeyDown(index, event)}
            onPaste={(event) => handlePaste(index, event)}
            onFocus={(event) => event.currentTarget.select()}
            autoFocus={autoFocus && index === 0}
            disabled={disabled}
            inputMode="numeric"
            autoComplete={index === 0 ? "one-time-code" : "off"}
            pattern="[0-9]*"
            aria-label={`Digit ${index + 1} of ${length}`}
            aria-invalid={invalid || undefined}
            aria-describedby={messageId}
            className={cn(
              "h-12 w-full min-w-0 rounded-md border border-input bg-card text-center text-lg font-medium tabular-nums text-foreground shadow-xs",
              "transition-[color,background-color,border-color,box-shadow] duration-150",
              "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/20 focus-visible:outline-none",
              "disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60",
              invalid &&
                "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/15",
            )}
          />
        ))}
      </div>

      {error ? (
        <p id={`${id}-error`} className="text-xs leading-5 font-medium text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs leading-5 text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
