"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

const Select = React.forwardRef<
  HTMLSelectElement,
  React.ComponentProps<"select">
>(function Select({ className, children, disabled, ...props }, ref) {
  return (
    <div className="relative">
      <select
        ref={ref}
        disabled={disabled}
        className={cn(
          "h-10 w-full appearance-none rounded-md border border-input bg-card pr-9 pl-3 text-sm text-foreground shadow-xs",
          "transition-[color,background-color,border-color,box-shadow] duration-150",
          "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/20 focus-visible:outline-none",
          "disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60",
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
    </div>
  );
});

export { Select };
