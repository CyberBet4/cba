"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  useAnimatedDialogClose,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  formatNaira,
  formatTitleCase,
} from "@/features/customer-details/lib/format";
import { subscriptionTypeLabel } from "@/features/customer-details/lib/savings";
import type { DisableOutcome } from "@/features/customer-details/lib/savings";
import type {
  Customer,
  SavingsSubscription,
} from "@/features/customer-details/types";
import { textareaClass } from "@/features/customer-details/components/shared";

export function PauseResumeDialog({
  subscription,
  action,
  onCancel,
  onSubmit,
}: {
  subscription: SavingsSubscription;
  action: "pause" | "resume";
  onCancel: () => void;
  onSubmit: (reason: string) => void;
}) {
  const [reason, setReason] = useState("");
  const isPause = action === "pause";
  const typeLabel = subscriptionTypeLabel(subscription.productType);
  const dialog = useAnimatedDialogClose(onCancel);

  return (
    <Dialog open={dialog.open} onOpenChange={dialog.onOpenChange}>
      <DialogContent data-testid="pause-savings-dialog">
        <DialogTitle>
          {isPause ? `Pause ${typeLabel}?` : `Resume ${typeLabel}?`}
        </DialogTitle>
        <DialogDescription>
          {isPause
            ? `Future automatic contributions and deductions for ${subscription.accountId} will stop. The existing savings balance stays in the account and no funds are returned to Main Balance. All previous transactions and interest records are preserved.`
            : `Automatic contributions or deductions for ${subscription.accountId} will restart according to the configured schedule or savings rule.`}
        </DialogDescription>

        <div className="mt-3 rounded-lg border border-border bg-surface-sunken px-3 py-2.5 text-[10px]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-medium text-foreground">
              {subscription.productName}
            </span>
            <span className="tabular-nums text-muted-foreground">
              {subscription.accountId}
            </span>
          </div>
          <p className="mt-1 text-muted-foreground">
            Current status: {formatTitleCase(subscription.status)}
            {isPause ? "" : " · paused account"}
          </p>
        </div>

        <div className="mt-4 space-y-1.5">
          <Label htmlFor="pause-reason">
            {isPause ? "Reason for pausing" : "Reason for resuming (optional)"}
          </Label>
          <textarea
            id="pause-reason"
            data-testid="pause-reason"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder={
              isPause
                ? "e.g. Customer requested a temporary stop on deductions."
                : "Optional internal note."
            }
            className={textareaClass}
          />
          {isPause && reason.trim().length === 0 ? (
            <p className="text-[10px] text-muted-foreground">
              A reason is required and will be recorded in the activity log.
            </p>
          ) : null}
        </div>

        <div className="mt-5 flex justify-end gap-2 border-t border-border pt-4">
          <Button
            type="button"
            variant="secondary"
            onClick={() => dialog.requestClose()}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() =>
              dialog.requestClose(() => onSubmit(reason.trim()))
            }
            disabled={isPause && reason.trim().length === 0}
            data-testid="confirm-pause-action"
          >
            {isPause ? "Pause Savings" : "Resume Savings"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function DisableSavingsDialog({
  subscription,
  customer,
  outcome,
  onCancel,
  onConfirm,
}: {
  subscription: SavingsSubscription;
  customer: Customer;
  outcome: DisableOutcome;
  onCancel: () => void;
  onConfirm: (reason: string) => void;
}) {
  const [reason, setReason] = useState("");
  const typeLabel = subscriptionTypeLabel(subscription.productType);
  const dialog = useAnimatedDialogClose(onCancel);

  return (
    <Dialog open={dialog.open} onOpenChange={dialog.onOpenChange}>
      <DialogContent
        className="max-w-xl"
        data-testid="disable-savings-dialog"
      >
        <DialogTitle>Disable {typeLabel}?</DialogTitle>
        <DialogDescription>
          This terminates the subscription, returns the remaining withdrawable
          balance to the customer&apos;s Main Balance and stops all future
          contributions or deductions. Historical savings transactions, interest
          records and administrative actions are preserved.
        </DialogDescription>

        <div className="mt-4 space-y-2.5 rounded-lg border border-border px-3 py-3">
          <div className="grid gap-2.5 sm:grid-cols-2">
            <div>
              <p className="text-[9px] tracking-[0.05em] text-muted-foreground uppercase">
                Customer
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-foreground">
                {customer.name}
              </p>
              <p className="text-[9px] text-muted-foreground">
                {customer.accountNumber}
              </p>
            </div>
            <div>
              <p className="text-[9px] tracking-[0.05em] text-muted-foreground uppercase">
                Savings product
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-foreground">
                {subscription.productName}
              </p>
              <p className="text-[9px] text-muted-foreground">{typeLabel}</p>
            </div>
            <div>
              <p className="text-[9px] tracking-[0.05em] text-muted-foreground uppercase">
                Savings account / subscription ID
              </p>
              <p className="mt-0.5 text-[11px] font-medium tabular-nums text-foreground">
                {subscription.accountId}
              </p>
            </div>
            <div>
              <p className="text-[9px] tracking-[0.05em] text-muted-foreground uppercase">
                Destination
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-foreground">
                Customer&apos;s Main Balance
              </p>
              <p className="text-[9px] text-muted-foreground">
                {customer.accountNumber}
              </p>
            </div>
          </div>

          <div className="space-y-1.5 border-t border-border pt-2.5 text-[10px]">
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">
                Current savings balance
              </span>
              <span className="font-medium tabular-nums text-foreground">
                {formatNaira(outcome.grossBalance, outcome.currency)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">
                {outcome.feeLabel ?? "Applicable fee or penalty"}
              </span>
              <span
                className="font-medium tabular-nums text-foreground"
                data-testid="disable-fee-amount"
              >
                {outcome.feeAmount > 0
                  ? `− ${formatNaira(outcome.feeAmount, outcome.currency)}`
                  : "None configured"}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">
                Interest forfeiture
              </span>
              <span
                className="font-medium tabular-nums text-foreground"
                data-testid="disable-forfeiture-amount"
              >
                {outcome.forfeitedInterest > 0
                  ? `− ${formatNaira(outcome.forfeitedInterest, outcome.currency)}`
                  : "Not applicable"}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-border pt-1.5">
              <span className="font-medium text-foreground">
                Expected amount returned
              </span>
              <span
                className="text-[13px] font-semibold tabular-nums text-foreground"
                data-testid="disable-return-amount"
              >
                {formatNaira(outcome.returnAmount, outcome.currency)}
              </span>
            </div>
          </div>

          <div className="border-t border-border pt-2 text-[9px] leading-4 text-muted-foreground">
            {outcome.notes.map((note) => (
              <p key={note}>• {note}</p>
            ))}
          </div>
        </div>

        <div className="mt-3 space-y-1.5">
          <Label htmlFor="disable-reason">Internal note (optional)</Label>
          <textarea
            id="disable-reason"
            data-testid="disable-reason"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Reason for disabling this savings account."
            className={textareaClass}
          />
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
          <p className="max-w-xs text-[9px] leading-4 text-muted-foreground">
            A return transaction will appear in the customer&apos;s unified
            transaction history. This does not delete the savings account or its
            history.
          </p>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => dialog.requestClose()}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() =>
                dialog.requestClose(() => onConfirm(reason.trim()))
              }
              data-testid="confirm-disable-account"
            >
              Confirm Disable
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
