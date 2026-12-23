"use client";

import type { ReactNode } from "react";
import { X } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  useAnimatedDialogClose,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export type StatusTone = "success" | "warning" | "destructive" | "muted" | "outline";

export function StatusBadge({
  tone,
  children,
}: {
  tone: StatusTone;
  children: ReactNode;
}) {
  if (tone === "success") return <Badge variant="success">{children}</Badge>;
  if (tone === "warning") return <Badge variant="warning">{children}</Badge>;
  if (tone === "destructive")
    return <Badge variant="destructive">{children}</Badge>;
  if (tone === "outline") return <Badge variant="outline">{children}</Badge>;
  return <Badge variant="muted">{children}</Badge>;
}

export function transactionTone(
  status: string,
): StatusTone {
  if (status === "successful" || status === "paid" || status === "active")
    return "success";
  if (status === "pending" || status === "scheduled") return "warning";
  if (status === "failed") return "destructive";
  return "muted";
}

export function MetricCard({
  label,
  value,
  hint,
  testId,
  tone = "default",
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  testId?: string;
  tone?: "default" | "warning" | "success" | "destructive";
}) {
  return (
    <div
      className="rounded-xl border border-border bg-card p-4 shadow-xs"
      data-testid={testId}
    >
      <p className="text-[9px] font-medium tracking-[0.08em] text-muted-foreground uppercase">
        {label}
      </p>
      <div
        className={cn(
          "mt-1.5 text-lg leading-6 font-semibold tracking-[-0.02em] tabular-nums break-words text-foreground",
          tone === "warning" && "text-warning",
          tone === "success" && "text-success",
          tone === "destructive" && "text-destructive",
        )}
      >
        {value}
      </div>
      {hint ? (
        <p className="mt-1 text-[10px] leading-4 text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

export function Field({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("min-w-0", className)}>
      <dt className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
        {label}
      </dt>
      <dd className="mt-1 text-[11px] leading-4 break-words text-foreground">
        {children}
      </dd>
    </div>
  );
}

export function SectionCard({
  title,
  description,
  action,
  children,
  testId,
  className,
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  testId?: string;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-xl border border-border bg-card shadow-xs",
        className,
      )}
      data-testid={testId}
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <h3 className="text-[12px] font-semibold tracking-[-0.01em] text-foreground">
            {title}
          </h3>
          {description ? (
            <p className="mt-0.5 text-[10px] leading-4 text-muted-foreground">
              {description}
            </p>
          ) : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}

export function EmptyState({
  title,
  description,
  action,
  testId,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  testId?: string;
}) {
  return (
    <div
      className="rounded-lg border border-dashed border-border bg-surface-sunken px-4 py-8 text-center"
      data-testid={testId}
    >
      <p className="text-[12px] font-medium text-foreground">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-[10px] leading-4 text-muted-foreground">
        {description}
      </p>
      {action ? <div className="mt-3 flex justify-center">{action}</div> : null}
    </div>
  );
}

export function SideDrawer({
  title,
  description,
  onClose,
  children,
  footer,
  testId,
  contentTestId,
}: {
  title: string;
  description?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode | ((requestClose: () => void) => ReactNode);
  testId?: string;
  contentTestId?: string;
}) {
  const dialog = useAnimatedDialogClose(onClose, 235);
  return (
    <Dialog open={dialog.open} onOpenChange={dialog.onOpenChange}>
      <DialogContent
        showCloseButton={false}
        motion="drawer-right"
        className="fixed inset-y-0 right-0 left-auto top-0 z-40 h-full max-h-none w-full max-w-full translate-x-0 translate-y-0 overflow-hidden rounded-none border-y-0 border-r-0 border-l border-border p-0 sm:w-[620px] lg:w-[720px]"
        data-testid={testId}
      >
        <div className="flex h-full flex-col" data-testid={contentTestId}>
          <header className="flex shrink-0 items-start justify-between gap-3 border-b border-border px-5 py-4">
            <div className="min-w-0">
              <DialogTitle className="truncate">{title}</DialogTitle>
              {description ? (
                <DialogDescription className="mt-0.5 truncate">
                  {description}
                </DialogDescription>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => dialog.requestClose()}
              aria-label="Close details"
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/20 focus-visible:outline-none"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
            {children}
          </div>
          {footer ? (
            <footer className="shrink-0 border-t border-border bg-card px-5 py-3.5">
              {typeof footer === "function"
                ? footer(() => dialog.requestClose())
                : footer}
            </footer>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function InlineNotice({
  tone = "muted",
  children,
  testId,
}: {
  tone?: "muted" | "warning" | "success" | "destructive";
  children: ReactNode;
  testId?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-lg border px-3 py-2.5 text-[10px] leading-4",
        tone === "muted" &&
          "border-border bg-surface-sunken text-muted-foreground",
        tone === "warning" &&
          "border-warning-border bg-warning-soft text-warning",
        tone === "success" &&
          "border-success-border bg-success-soft text-success",
        tone === "destructive" &&
          "border-destructive-border bg-destructive-soft text-destructive",
      )}
      data-testid={testId}
    >
      {children}
    </div>
  );
}

export const inputClass =
  "h-9 w-full rounded-md border border-input bg-card px-2.5 text-[12px] text-foreground shadow-xs placeholder:text-[11px] placeholder:text-muted-foreground/85 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/20 focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60";

export const textareaClass =
  "min-h-24 w-full rounded-md border border-input bg-card px-3 py-2 text-[12px] text-foreground shadow-xs placeholder:text-muted-foreground/85 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/20 focus-visible:outline-none";
