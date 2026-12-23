"use client";

import { useState } from "react";

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { SourceLabel } from "@/features/transaction-reports/components/source-label";
import { StatusBadge } from "@/features/transaction-reports/components/status-badge";
import { getServiceConfig } from "@/features/transaction-reports/config/sources";
import { getFailureReason } from "@/features/transaction-reports/lib/failure";
import {
  formatCurrency,
  formatDateTime,
  maskAccount,
} from "@/features/transaction-reports/lib/format";
import type { TransactionRecord } from "@/features/transaction-reports/types";

function DetailRow({
  label,
  children,
  mono,
}: {
  label: string;
  children: React.ReactNode;
  mono?: boolean;
}) {
  return (
    <div>
      <dt className="text-[10px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
        {label}
      </dt>
      <dd
        className={
          mono
            ? "mt-0.5 font-mono text-[11px] break-all text-foreground"
            : "mt-0.5 text-[12px] text-foreground"
        }
      >
        {children}
      </dd>
    </div>
  );
}

export function TransactionDetailsDialog({
  transaction,
  onOpenChange,
}: {
  transaction: TransactionRecord | null;
  onOpenChange: (open: boolean) => void;
}) {
  const [shownTransactionId, setShownTransactionId] = useState(
    transaction?.id ?? null,
  );
  const [dialogOpen, setDialogOpen] = useState(transaction !== null);

  if (transaction && transaction.id !== shownTransactionId) {
    setShownTransactionId(transaction.id);
    setDialogOpen(true);
  }

  function handleOpenChange(open: boolean) {
    if (open) {
      setDialogOpen(true);
      onOpenChange(true);
      return;
    }
    setDialogOpen(false);
    window.setTimeout(() => onOpenChange(false), 175);
  }

  const financialRows: Array<[string, number]> = transaction?.financials
    ? (
        [
          ["Revenue", transaction.financials.revenueMinor],
          ["Commission", transaction.financials.commissionMinor],
          ["Fee", transaction.financials.feeMinor],
          ["Provider cost", transaction.financials.providerCostMinor],
        ] as Array<[string, number | undefined]>
      ).filter((entry): entry is [string, number] => entry[1] !== undefined)
    : [];

  return (
    <Dialog open={dialogOpen} onOpenChange={handleOpenChange}>
      {transaction ? (
        <DialogContent data-testid="transaction-details">
          <DialogTitle>Transaction details</DialogTitle>
          <DialogDescription>
            Source record and CBA identifiers. Read-only inspection.
          </DialogDescription>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <SourceLabel sourceId={transaction.sourceId} />
            <StatusBadge status={transaction.status} />
          </div>

          <div className="mt-4 rounded-lg border border-border bg-surface-sunken p-4">
            <p className="text-[10px] font-medium tracking-[0.08em] text-muted-foreground uppercase">
              Amount
            </p>
            <p className="mt-1 text-xl font-semibold tracking-[-0.02em] tabular-nums text-foreground">
              {formatCurrency(
                transaction.amount.minor,
                transaction.amount.currency,
              )}
            </p>
          </div>

          <dl className="mt-5 grid gap-4 sm:grid-cols-2">
            <DetailRow label="Source reference" mono>
              {transaction.sourceReference}
            </DetailRow>
            <DetailRow label="Internal ID" mono>
              {transaction.id}
            </DetailRow>
            <DetailRow label="Date and time">
              {formatDateTime(transaction.timestamp)}
            </DetailRow>
            <DetailRow label="Transaction type">
              {transaction.type}
            </DetailRow>
            <DetailRow label="Service or activity">
              {getServiceConfig(transaction.serviceId).label}
            </DetailRow>
            {getFailureReason(transaction) ? (
              <DetailRow label="Failure reason">
                {getFailureReason(transaction)}
              </DetailRow>
            ) : null}
            <DetailRow label="Customer">
              {transaction.customerName}
            </DetailRow>
            <DetailRow label="Account">
              {maskAccount(transaction.accountNumber)}
            </DetailRow>
            <DetailRow label="Currency">
              {transaction.amount.currency}
            </DetailRow>
            <DetailRow label="Customer identifier" mono>
              {transaction.customerId}
            </DetailRow>
            <div className="sm:col-span-2">
              <DetailRow label="Description">
                {transaction.description}
              </DetailRow>
            </div>
          </dl>

          {financialRows.length > 0 ? (
            <div className="mt-5 border-t border-border pt-4">
              <p className="text-[10px] font-medium tracking-[0.08em] text-muted-foreground uppercase">
                Transaction financials · illustrative
              </p>
              <dl className="mt-2 grid gap-3 sm:grid-cols-2">
                {financialRows.map(([label, value]) => (
                  <DetailRow key={label} label={label}>
                    {formatCurrency(value, transaction.amount.currency)}
                  </DetailRow>
                ))}
              </dl>
              <p className="mt-2 text-[10px] text-muted-foreground">
                Financial values are separate from the transaction amount.
                Missing values are unavailable, not zero.
              </p>
            </div>
          ) : null}

          {Object.keys(transaction.metadata).length > 0 ? (
            <div className="mt-5 border-t border-border pt-4">
              <p className="text-[10px] font-medium tracking-[0.08em] text-muted-foreground uppercase">
                Source metadata
              </p>
              <dl className="mt-2 grid gap-3 sm:grid-cols-2">
                {Object.entries(transaction.metadata).map(([key, value]) => (
                  <DetailRow key={key} label={key}>
                    {value}
                  </DetailRow>
                ))}
              </dl>
            </div>
          ) : null}

          <div className="mt-6 flex justify-end border-t border-border pt-4">
            <DialogClose asChild>
              <Button type="button" variant="secondary">
                Close
              </Button>
            </DialogClose>
          </div>
        </DialogContent>
      ) : null}
    </Dialog>
  );
}
