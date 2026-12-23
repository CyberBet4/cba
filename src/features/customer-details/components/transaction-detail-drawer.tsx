"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Field,
  InlineNotice,
  SectionCard,
  SideDrawer,
  StatusBadge,
  transactionTone,
} from "@/features/customer-details/components/shared";
import { formatDateTime } from "@/features/reporting/lib/format";
import { formatNaira, formatTitleCase } from "@/features/customer-details/lib/format";
import type {
  CustomerDetailsData,
  UnifiedTransaction,
} from "@/features/customer-details/types";

export function TransactionDetailDrawer({
  transaction,
  data,
  onClose,
}: {
  transaction: UnifiedTransaction;
  data: CustomerDetailsData;
  onClose: () => void;
}) {
  const savings = transaction.savings;
  const originalBanking = savings?.originalTransactionRef
    ? data.bankingTransactions.find(
        (entry) => entry.reference === savings.originalTransactionRef,
      )
    : undefined;
  const linkedDeductions =
    transaction.category === "banking"
      ? data.savingsTransactions.filter(
          (entry) => entry.originalTransactionRef === transaction.reference,
        )
      : [];

  return (
    <SideDrawer
      title="Transaction details"
      description={`${transaction.reference} · ${transaction.category === "savings" ? "Savings transaction" : "Banking transaction"}`}
      onClose={onClose}
      testId="transaction-detail-drawer"
      footer={(requestClose) => (
        <div className="flex items-center justify-between gap-2">
          <p className="text-[9px] text-muted-foreground">
            Illustrative transaction record · not a live ledger
          </p>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={requestClose}
          >
            Close
          </Button>
        </div>
      )}
    >
      <div className="space-y-4">
        <div className="rounded-xl border border-border bg-surface-sunken px-4 py-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                Amount
              </p>
              <p
                className="mt-1 text-xl font-semibold tabular-nums text-foreground"
                data-testid="transaction-detail-amount"
              >
                {transaction.direction === "credit" ? "+" : "−"}
                {formatNaira(transaction.amount, transaction.currency)}
              </p>
              <p className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-muted-foreground">
                <Badge
                  variant={
                    transaction.category === "savings"
                      ? "secondary"
                      : "outline"
                  }
                >
                  {transaction.category === "savings"
                    ? "Savings transaction"
                    : "Banking transaction"}
                </Badge>
                <StatusBadge tone={transactionTone(transaction.status)}>
                  {formatTitleCase(transaction.status)}
                </StatusBadge>
              </p>
            </div>
            <div className="text-right">
              <p className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                Transaction reference
              </p>
              <p className="mt-1 text-[11px] font-medium tabular-nums text-foreground">
                {transaction.reference}
              </p>
              <p className="mt-1 text-[10px] text-muted-foreground">
                {formatDateTime(transaction.date)}
              </p>
            </div>
          </div>
        </div>

        <SectionCard
          title="Transaction information"
          description="Common fields across banking and savings records."
          testId="transaction-detail-info"
        >
          <dl className="grid gap-3 sm:grid-cols-2">
            <Field label="Transaction reference">
              {transaction.reference}
            </Field>
            <Field label="Transaction type">{transaction.type}</Field>
            <Field label="Amount">
              {formatNaira(transaction.amount, transaction.currency)}
            </Field>
            <Field label="Transaction status">
              <StatusBadge tone={transactionTone(transaction.status)}>
                {formatTitleCase(transaction.status)}
              </StatusBadge>
            </Field>
            <Field label="Transaction date and time">
              {formatDateTime(transaction.date)}
            </Field>
            <Field label="Channel">
              {transaction.channel ?? "Not applicable"}
            </Field>
            <Field label="Debit account">{transaction.debitAccount}</Field>
            <Field label="Credit account">{transaction.creditAccount}</Field>
            <Field label="Narration" className="sm:col-span-2">
              {transaction.narration}
            </Field>
            {transaction.failureReason ? (
              <Field label="Failure reason" className="sm:col-span-2">
                <span className="text-destructive">
                  {transaction.failureReason}
                </span>
              </Field>
            ) : null}
            {savings?.feeAmount !== undefined ? (
              <Field label="Applicable fee on return">
                {formatNaira(savings.feeAmount, transaction.currency)}
                {savings.feeNote ? ` · ${savings.feeNote}` : ""}
              </Field>
            ) : null}
            {savings?.feeAmount !== undefined ? (
              <Field label="Net amount returned">
                {formatNaira(savings.amount, transaction.currency)}
              </Field>
            ) : null}
          </dl>
        </SectionCard>

        {savings &&
        (savings.originalTransactionRef ||
          savings.savingsMethod ||
          savings.savingsDeductionAmount !== undefined) ? (
          <SectionCard
            title="Spend & Save deduction trace"
            description="Links this savings deduction back to the original banking transaction."
            testId="transaction-savings-trace"
          >
            <dl className="grid gap-3 sm:grid-cols-2">
              <Field label="Original transaction reference">
                {savings.originalTransactionRef ?? "Unavailable"}
              </Field>
              <Field label="Original transaction amount">
                {savings.originalTransactionAmount !== undefined
                  ? formatNaira(
                      savings.originalTransactionAmount,
                      transaction.currency,
                    )
                  : "Unavailable"}
              </Field>
              <Field label="Original transaction status">
                {originalBanking ? (
                  <span>
                    <StatusBadge tone={transactionTone(originalBanking.status)}>
                      {formatTitleCase(originalBanking.status)}
                    </StatusBadge>{" "}
                    <span className="text-muted-foreground">
                      ({originalBanking.type})
                    </span>
                  </span>
                ) : (
                  "Not found in banking records"
                )}
              </Field>
              {originalBanking ? (
                <>
                  <Field label="Original narration">
                    {originalBanking.narration}
                  </Field>
                  <Field label="Original transaction date">
                    {formatDateTime(originalBanking.date)}
                    {originalBanking.channel
                      ? ` · ${originalBanking.channel}`
                      : ""}
                  </Field>
                </>
              ) : null}
              <Field label="Savings method">
                {savings.savingsMethod === "percentage"
                  ? "Percentage-Based"
                  : savings.savingsMethod === "fixed"
                    ? "Fixed Amount"
                    : "Unavailable"}
              </Field>
              <Field
                label={
                  savings.savingsMethod === "percentage"
                    ? "Savings percentage"
                    : "Fixed savings amount"
                }
              >
                {savings.savingsMethod === "percentage"
                  ? savings.savingsPercentage !== undefined
                    ? `${savings.savingsPercentage}%`
                    : "Unavailable"
                  : savings.savingsFixedAmount !== undefined
                    ? formatNaira(
                        savings.savingsFixedAmount,
                        transaction.currency,
                      )
                    : "Unavailable"}
              </Field>
              <Field label="Savings deduction amount">
                {savings.savingsDeductionAmount !== undefined
                  ? formatNaira(
                      savings.savingsDeductionAmount,
                      transaction.currency,
                    )
                  : "Unavailable"}
              </Field>
              <Field label="Source Main Balance">
                {savings.sourceAccount}
              </Field>
              <Field label="Destination Savings Wallet">
                {savings.destinationAccount}
              </Field>
            </dl>
            {transaction.status === "failed" ? (
              <div className="mt-3">
                <InlineNotice tone="warning">
                  This deduction attempt failed and did not increase the savings
                  balance. The original banking transaction remains successful
                  and is not reversed.
                </InlineNotice>
              </div>
            ) : null}
          </SectionCard>
        ) : null}

        {savings &&
        (savings.interestRate !== undefined ||
          savings.interestPeriod !== undefined) ? (
          <SectionCard
            title="Interest details"
            description="Interest posting context for this credit."
            testId="transaction-interest-details"
          >
            <dl className="grid gap-3 sm:grid-cols-2">
              <Field label="Interest rate applied">
                {savings.interestRate !== undefined
                  ? `${savings.interestRate}% p.a.`
                  : "Unavailable"}
              </Field>
              <Field label="Calculation period">
                {savings.interestPeriod ?? "Unavailable"}
              </Field>
              <Field label="Interest amount posted">
                {formatNaira(savings.amount, transaction.currency)}
              </Field>
              <Field label="Posting date">
                {formatDateTime(savings.date)}
              </Field>
            </dl>
          </SectionCard>
        ) : null}

        {savings &&
        ["Penalty", "Breaking Fee"].includes(savings.type) ? (
          <InlineNotice>
            This {savings.type.toLowerCase()} is a separate financial record and
            is not part of the savings contribution or deposit amount.
          </InlineNotice>
        ) : null}

        {transaction.category === "banking" && linkedDeductions.length > 0 ? (
          <SectionCard
            title="Linked Spend & Save deductions"
            description="Savings deductions attempted against this banking transaction. Failed attempts do not reverse it."
            testId="transaction-linked-deductions"
          >
            <div className="space-y-2">
              {linkedDeductions.map((deduction) => (
                <div
                  key={deduction.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2"
                >
                  <div>
                    <p className="text-[10px] font-medium text-foreground">
                      {deduction.reference} · {deduction.type}
                    </p>
                    {deduction.failureReason ? (
                      <p className="mt-0.5 text-[9px] text-destructive">
                        {deduction.failureReason}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-medium tabular-nums text-foreground">
                      {formatNaira(deduction.amount, deduction.currency)}
                    </span>
                    <StatusBadge tone={transactionTone(deduction.status)}>
                      {formatTitleCase(deduction.status)}
                    </StatusBadge>
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>
        ) : null}
      </div>
    </SideDrawer>
  );
}
