import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const alertVariants = cva(
  "relative flex w-full items-start gap-3 rounded-lg border px-3.5 py-3 text-sm",
  {
    variants: {
      variant: {
        error:
          "border-destructive-border bg-destructive-soft text-destructive [&_svg]:text-destructive",
        success:
          "border-success-border bg-success-soft text-success [&_svg]:text-success",
        warning:
          "border-warning-border bg-warning-soft text-warning [&_svg]:text-warning",
        info: "border-border bg-muted text-foreground [&_svg]:text-muted-foreground",
      },
    },
    defaultVariants: {
      variant: "info",
    },
  },
);

export interface AlertProps
  extends React.ComponentProps<"div">,
    VariantProps<typeof alertVariants> {}

function Alert({ className, variant, ...props }: AlertProps) {
  return (
    <div
      data-slot="alert"
      role="alert"
      className={cn(alertVariants({ variant }), className)}
      {...props}
    />
  );
}

function AlertTitle({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="alert-title"
      className={cn("text-[13px] leading-5 font-semibold", className)}
      {...props}
    />
  );
}

function AlertDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="alert-description"
      className={cn("text-[13px] leading-5 [&_p]:leading-5", className)}
      {...props}
    />
  );
}

export { Alert, AlertTitle, AlertDescription, alertVariants };
