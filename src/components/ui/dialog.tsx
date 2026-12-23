"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";

import { cn } from "@/lib/utils";

const Dialog = DialogPrimitive.Root;
const DialogTrigger = DialogPrimitive.Trigger;
const DialogClose = DialogPrimitive.Close;

/**
 * Keeps a conditionally rendered dialog mounted while its exit animation runs.
 * Call `requestClose()` from Cancel/close actions, or an optional callback to
 * run once the drawer/modal has finished animating out.
 */
export function useAnimatedDialogClose(
  onClose: () => void,
  durationMs = 180,
) {
  const [open, setOpen] = React.useState(true);
  const timerRef = React.useRef<number | null>(null);
  const onCloseRef = React.useRef(onClose);

  React.useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  React.useEffect(
    () => () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    },
    [],
  );

  const requestClose = React.useCallback(
    (afterClose?: () => void) => {
      setOpen(false);
      if (timerRef.current !== null) return;
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        (afterClose ?? onCloseRef.current)();
      }, durationMs);
    },
    [durationMs],
  );

  const onOpenChange = React.useCallback(
    (next: boolean) => {
      if (next) {
        if (timerRef.current !== null) {
          window.clearTimeout(timerRef.current);
          timerRef.current = null;
        }
        setOpen(true);
      } else {
        requestClose();
      }
    },
    [requestClose],
  );

  return { open, requestClose, onOpenChange };
}

export type DialogMotion =
  | "modal"
  | "drawer-right"
  | "drawer-left"
  | "none";

function DialogContent({
  className,
  children,
  showCloseButton = true,
  motion = "modal",
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  showCloseButton?: boolean;
  motion?: DialogMotion;
}) {
  const motionClass =
    motion === "modal"
      ? "cba-dialog-content"
      : motion === "drawer-right"
        ? "cba-drawer-right"
        : motion === "drawer-left"
          ? "cba-drawer-left"
          : undefined;

  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay
        data-slot="dialog-overlay"
        className={cn(
          "cba-dialog-overlay fixed inset-0 bg-navy-950/55 backdrop-blur-[2px]",
          motion === "drawer-right" ? "z-40" : "z-[45]",
        )}
      />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        className={cn(
          "fixed top-1/2 left-1/2 z-50 max-h-[85vh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border border-border bg-card p-6 shadow-lg focus:outline-none",
          motionClass,
          className,
        )}
        {...props}
      >
        {children}
        {showCloseButton ? (
          <DialogPrimitive.Close
            aria-label="Close dialog"
            className="absolute top-4 right-4 inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/20 focus-visible:outline-none"
          >
            <X className="size-4" aria-hidden="true" />
          </DialogPrimitive.Close>
        ) : null}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

function DialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn(
        "text-[17px] leading-6 font-semibold tracking-[-0.01em] text-foreground",
        className,
      )}
      {...props}
    />
  );
}

function DialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn("mt-1 text-[12px] leading-5 text-muted-foreground", className)}
      {...props}
    />
  );
}

export {
  Dialog,
  DialogTrigger,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogDescription,
};
