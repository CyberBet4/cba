"use client";

import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  DisableSavingsDialog,
  PauseResumeDialog,
} from "@/features/customer-details/components/account-control-dialogs";
import {
  EmptyState,
  Field,
  InlineNotice,
  SectionCard,
  SideDrawer,
  StatusBadge,
  transactionTone,
} from "@/features/customer-details/components/shared";
import {
  formatFrequency,
  formatNaira,
  formatPercentValue,
  formatTitleCase,
} from "@/features/customer-details/lib/format";
import {
  calculateDisableOutcome,
  interestPayoutLabel,
  savingsBookStatusTone,
  savingsProductTypeLabel,
  subscriptionFundingMethod,
  targetProgress,
  runningBalanceByTransaction,
} from "@/features/customer-details/lib/savings";
import { formatDate, formatDateTime } from "@/features/reporting/lib/format";
import type { SavingsBookRecord } from "@/features/investments/lib/savings-book";

function contributionFrequencyLabel(record: SavingsBookRecord) {
  const subscription = record.subscription;
  if (subscription.productType === "spend-save") {
    return "Per eligible transaction";
  }
  return formatFrequency(subscription.frequency);
}

function contributionRuleLabel(record: SavingsBookRecord) {
  const subscription = record.subscription;
  if (subscription.productType === "target") {
    return `${formatNaira(subscription.suggestedContribution, subscription.currency)} suggested per ${formatFrequency(subscription.frequency).toLowerCase()}`;
  }
  if (subscription.productType === "safebox") {
    return `${formatNaira(subscription.fixedAmount, subscription.currency)} per ${formatFrequency(subscription.frequency).toLowerCase()}`;
  }
  return subscription.method === "percentage"
    ? `${subscription.percentage}% of eligible spend`
    : `${formatNaira(subscription.fixedAmount ?? 0, subscription.currency)} per eligible transaction`;
}

export function SavingsBookDetailDrawer({
  record,
  onClose,
  onPause,
  onResume,
  onDisable,
}: {
  record: SavingsBookRecord;
  onClose: () => void;
  onPause: (record: SavingsBookRecord, reason: string) => void;
  onResume: (record: SavingsBookRecord, reason: string) => void;
  onDisable: (record: SavingsBookRecord, reason: string) => void;
}) {
  const [pauseAction, setPauseAction] = useState<"pause" | "resume" | null>(
    null,
  );
  const [disableOpen, setDisableOpen] = useState(false);
  const { customer, subscription, data, product } = record;

  const transactions = useMemo(
    () =>
      data.savingsTransactions
        .filter((transaction) => transaction.subscriptionId === subscription.id)
        .sort(
          (left, right) =>
            new Date(right.date).getTime() - new Date(left.date).getTime(),
        ),
    [data.savingsTransactions, subscription.id],
  );
  const runningBalances = useMemo(
    () =>
      runningBalanceByTransaction(
        data.savingsTransactions,
        subscription.id,
        subscription.productType,
      ),
    [data.savingsTransactions, subscription.id, subscription.productType],
  );
  const disableOutcome = calculateDisableOutcome(
    subscription,
    data.interestRecords,
    data.savingsTransactions,
  );
  const canPause = record.status === "active";
  const canResume = record.status === "paused";
  const canDisable = canPause || canResume;
  const isTarget = subscription.productType === "target";
  const progress = isTarget ? targetProgress(subscription) : 0;

  return (
    <>
      <SideDrawer
        title={subscription.productName}
        description={`${customer.name} · ${subscription.accountId}`}
        onClose={onClose}
        testId="savings-book-detail-drawer"
        contentTestId="savings-book-detail-content"
        footer={(requestClose) => (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[9px] text-muted-foreground">
              Illustrative savings account · prototype data only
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
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone={savingsBookStatusTone(subscription)}>
              {record.statusLabel}
            </StatusBadge>
            <StatusBadge tone="outline">
              {savingsProductTypeLabel(subscription.productType)}
            </StatusBadge>
            <span className="text-[9px] text-muted-foreground">
              {product?.code ?? subscription.productId}
            </span>
          </div>

          <SectionCard title="Overview">
            <dl className="grid gap-3 sm:grid-cols-2">
              <Field label="Customer">{customer.name}</Field>
              <Field label="Customer ID">{customer.id}</Field>
              <Field label="Savings account">
                <span className="tabular-nums">{subscription.accountId}</span>
              </Field>
              <Field label="Savings product">
                {subscription.productName}
              </Field>
              <Field label="Account status">{record.statusLabel}</Field>
              <Field label="Current savings balance">
                <span className="font-semibold tabular-nums">
                  {formatNaira(record.balance, subscription.currency)}
                </span>
              </Field>
              {isTarget ? (
                <>
                  <Field label="Target amount">
                    {formatNaira(
                      subscription.targetAmount,
                      subscription.currency,
                    )}
                  </Field>
                  <Field label="Progress towards target">
                    <span className="font-medium tabular-nums">
                      {formatPercentValue(progress)}
                    </span>
                  </Field>
                </>
              ) : null}
              <Field label="Date subscribed">
                {formatDate(subscription.openedAt)}
              </Field>
              <Field label="Funding method">
                {subscriptionFundingMethod(subscription) === "automatic"
                  ? "Automatic"
                  : "Manual"}
              </Field>
              <Field label="Contribution frequency">
                {contributionFrequencyLabel(record)}
              </Field>
              <Field label="Contribution rule">
                {contributionRuleLabel(record)}
              </Field>
              <Field label="Contributions">
                <span className="tabular-nums">
                  {formatNaira(record.contributions, subscription.currency)}
                </span>
              </Field>
              <Field label="Withdrawals">
                <span className="tabular-nums">
                  {formatNaira(record.withdrawals, subscription.currency)}
                </span>
              </Field>
            </dl>
            {isTarget ? (
              <div className="mt-3">
                <div
                  className="h-2 w-full overflow-hidden rounded-full bg-muted"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(progress)}
                  aria-label={`${subscription.targetName} savings progress`}
                  data-testid="savings-book-progress"
                >
                  <div
                    className="h-full rounded-full bg-success"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <p className="mt-1 text-[9px] text-muted-foreground">
                  {formatNaira(subscription.amountSaved, subscription.currency)}{" "}
                  of{" "}
                  {formatNaira(subscription.targetAmount, subscription.currency)}{" "}
                  target
                </p>
              </div>
            ) : null}
          </SectionCard>

          <SectionCard
            title="Contributions and deductions"
            description="Savings movements with the resulting balance after each posted transaction."
            testId="savings-book-transactions"
          >
            {transactions.length === 0 ? (
              <EmptyState
                title="No savings movements"
                description="No contributions or deductions have been recorded for this account yet."
                testId="savings-book-transactions-empty"
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-[10px]">
                  <thead>
                    <tr className="border-b border-border text-[9px] tracking-[0.05em] text-muted-foreground uppercase">
                      <th className="py-2 pr-3 font-medium">Date and time</th>
                      <th className="py-2 pr-3 font-medium">Transaction type</th>
                      <th className="py-2 pr-3 font-medium">Description</th>
                      <th className="py-2 pr-3 text-right font-medium">Amount</th>
                      <th className="py-2 pr-3 text-right font-medium">Balance</th>
                      <th className="py-2 pr-3 font-medium">Status</th>
                      <th className="py-2 font-medium">Reference</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {transactions.map((transaction) => {
                      const balance = runningBalances.get(transaction.id);
                      const positive = transaction.direction === "credit";
                      return (
                        <tr
                          key={transaction.id}
                          data-testid={`savings-book-transaction-${transaction.id}`}
                        >
                          <td className="py-2 pr-3 align-top whitespace-nowrap text-muted-foreground">
                            {formatDateTime(transaction.date)}
                          </td>
                          <td className="py-2 pr-3 align-top font-medium text-foreground">
                            {transaction.type}
                          </td>
                          <td className="py-2 pr-3 align-top text-muted-foreground">
                            {transaction.narration}
                          </td>
                          <td
                            className={
                              positive
                                ? "py-2 pr-3 text-right align-top tabular-nums whitespace-nowrap text-success"
                                : "py-2 pr-3 text-right align-top tabular-nums whitespace-nowrap text-destructive"
                            }
                          >
                            {positive ? "+" : "−"}
                            {formatNaira(
                              transaction.amount,
                              transaction.currency,
                            )}
                          </td>
                          <td className="py-2 pr-3 text-right align-top tabular-nums whitespace-nowrap text-foreground">
                            {balance !== undefined
                              ? formatNaira(balance, transaction.currency)
                              : "—"}
                          </td>
                          <td className="py-2 pr-3 align-top">
                            <StatusBadge tone={transactionTone(transaction.status)}>
                              {formatTitleCase(transaction.status)}
                            </StatusBadge>
                          </td>
                          <td className="py-2 align-top tabular-nums text-muted-foreground">
                            {transaction.reference}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </SectionCard>

          <SectionCard title="Product rules">
            <dl className="grid gap-3 sm:grid-cols-2">
              <Field label="Interest rate">
                {product ? `${product.interestRate}% p.a.` : "Unavailable"}
              </Field>
              <Field label="Interest payout">
                {product ? interestPayoutLabel(product.interestPayout) : "—"}
              </Field>
              <Field label="Funding source">
                {subscription.fundingSource}
              </Field>
              <Field label="Withdrawal policy" className="sm:col-span-2">
                {product?.withdrawalConditions ?? "Unavailable"}
              </Field>
            </dl>
          </SectionCard>

          <SectionCard
            title="Account actions"
            description="Pause stops future contributions and deductions while keeping the balance. Disable closes the subscription and returns the remaining balance to Main Balance."
            testId="savings-book-actions"
          >
            {record.status === "disabled" ? (
              <div className="space-y-2">
                <InlineNotice>
                  This savings account is disabled. The remaining balance was
                  returned to the customer&apos;s Main Balance and historical
                  records remain available.
                </InlineNotice>
                <dl className="grid gap-2 sm:grid-cols-3">
                  <Field label="Amount returned">
                    {subscription.returnedAmount !== undefined
                      ? formatNaira(
                          subscription.returnedAmount,
                          subscription.currency,
                        )
                      : "—"}
                  </Field>
                  <Field label="Fee applied">
                    {subscription.disableFeeAmount !== undefined
                      ? formatNaira(
                          subscription.disableFeeAmount,
                          subscription.currency,
                        )
                      : "None"}
                  </Field>
                  <Field label="Disabled at">
                    {subscription.disabledAt
                      ? formatDateTime(subscription.disabledAt)
                      : "—"}
                  </Field>
                </dl>
              </div>
            ) : record.status === "completed" ? (
              <InlineNotice>
                This savings account is completed. No further contributions or
                deductions are scheduled; historical records remain available.
              </InlineNotice>
            ) : (
              <div className="space-y-2.5">
                {canResume ? (
                  <InlineNotice tone="warning">
                    This account is paused. Contributions and deductions are
                    stopped while the existing balance remains in the account.
                    {subscription.pauseReason
                      ? ` Reason: ${subscription.pauseReason}`
                      : ""}
                  </InlineNotice>
                ) : null}
                <div className="flex flex-wrap items-center gap-2">
                  {canPause ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => setPauseAction("pause")}
                      data-testid="savings-book-pause"
                    >
                      Pause
                    </Button>
                  ) : null}
                  {canResume ? (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setPauseAction("resume")}
                      data-testid="savings-book-resume"
                    >
                      Resume
                    </Button>
                  ) : null}
                  {canDisable ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      onClick={() => setDisableOpen(true)}
                      data-testid="savings-book-disable"
                    >
                      Disable
                    </Button>
                  ) : null}
                </div>
                <p className="text-[9px] leading-4 text-muted-foreground">
                  Disabling returns{" "}
                  {formatNaira(
                    disableOutcome.returnAmount,
                    subscription.currency,
                  )}{" "}
                  to Main Balance after applicable fees or interest forfeiture.
                </p>
              </div>
            )}
          </SectionCard>
        </div>
      </SideDrawer>

      {pauseAction ? (
        <PauseResumeDialog
          subscription={subscription}
          action={pauseAction}
          onCancel={() => setPauseAction(null)}
          onSubmit={(reason) => {
            if (pauseAction === "pause") onPause(record, reason);
            else onResume(record, reason);
            setPauseAction(null);
          }}
        />
      ) : null}

      {disableOpen ? (
        <DisableSavingsDialog
          subscription={subscription}
          customer={customer}
          outcome={disableOutcome}
          onCancel={() => setDisableOpen(false)}
          onConfirm={(reason) => {
            onDisable(record, reason);
            setDisableOpen(false);
          }}
        />
      ) : null}
    </>
  );
}
