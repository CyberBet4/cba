"use client";

import { useMemo } from "react";
import { ArrowRight, Landmark, PiggyBank, ReceiptText } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatDate, formatDateTime } from "@/features/reporting/lib/format";
import {
  Field,
  MetricCard,
  SectionCard,
  StatusBadge,
  transactionTone,
} from "@/features/customer-details/components/shared";
import { MobileAppInfoCard } from "@/features/customer-details/components/mobile-app-info";
import {
  formatNaira,
  formatTitleCase,
} from "@/features/customer-details/lib/format";
import {
  groupCurrencyEntries,
  summarizeSavings,
} from "@/features/customer-details/lib/savings";
import { buildUnifiedTransactions } from "@/features/customer-details/lib/transactions";
import type {
  Customer,
  CustomerDetailsData,
  UnifiedTransaction,
} from "@/features/customer-details/types";

export function OverviewTab({
  customer,
  data,
  customerId,
  onGoToTab,
  onOpenTransaction,
}: {
  customer: Customer;
  data: CustomerDetailsData;
  customerId: string;
  onGoToTab: (tab: "accounts" | "transactions" | "savings") => void;
  onOpenTransaction: (transaction: UnifiedTransaction) => void;
}) {
  const summary = useMemo(() => summarizeSavings(data), [data]);
  const recentTransactions = useMemo(
    () => buildUnifiedTransactions(data).slice(0, 5),
    [data],
  );

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label={`Main Balance (${customer.currency})`}
          value={formatNaira(customer.mainBalance, customer.currency)}
          hint="Available in the customer's main account"
          testId="overview-main-balance"
        />
        <MetricCard
          label="Total Savings"
          value={
            groupCurrencyEntries(summary.totalBalanceByCurrency).length === 0
              ? "—"
              : groupCurrencyEntries(summary.totalBalanceByCurrency)
                  .map(([currency, total]) => formatNaira(total, currency))
                  .join(" · ")
          }
          hint="Savings balances only; failed contributions excluded"
          testId="overview-total-savings"
        />
        <MetricCard
          label="Active Savings Subscriptions"
          value={summary.activeSubscriptions}
          hint={`${data.subscriptions.length} total subscription${data.subscriptions.length === 1 ? "" : "s"}`}
          testId="overview-active-subscriptions"
        />
        <MetricCard
          label="Posted Interest"
          value={
            groupCurrencyEntries(summary.postedInterestByCurrency).length === 0
              ? formatNaira(0, customer.currency)
              : groupCurrencyEntries(summary.postedInterestByCurrency)
                  .map(([currency, total]) => formatNaira(total, currency))
                  .join(" · ")
          }
          hint="Excludes accrued interest not yet posted"
          testId="overview-posted-interest"
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <SectionCard
          title="Customer overview"
          description="Proposed Customer Details experience. All data is illustrative."
          action={
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => onGoToTab("accounts")}
            >
              View accounts
            </Button>
          }
        >
          <dl className="grid gap-3 sm:grid-cols-2">
            <Field label="Customer name">{customer.name}</Field>
            <Field label="Customer ID">{customer.id}</Field>
            <Field label="Account type">{customer.accountType}</Field>
            <Field label="Customer status">{customer.status}</Field>
            <Field label="Account number">
              <span className="tabular-nums">{customer.accountNumber}</span>
            </Field>
            <Field label="Phone">{customer.phone}</Field>
            <Field label="Email">{customer.email}</Field>
            <Field label="Registered date">
              {formatDate(customer.registeredAt)}
            </Field>
            <Field label="Customer tier">Tier {customer.tier}</Field>
            <Field label="Primary currency">{customer.currency}</Field>
          </dl>
        </SectionCard>

        <SectionCard
          title="Savings snapshot"
          description="Balances, posted interest and accrued interest are kept separate."
          action={
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => onGoToTab("savings")}
            >
              <PiggyBank className="size-3.5" aria-hidden="true" />
              Open Savings
            </Button>
          }
        >
          {data.subscriptions.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border bg-surface-sunken px-4 py-6 text-center">
              <p className="text-[12px] font-medium text-foreground">
                No savings subscriptions yet
              </p>
              <p className="mt-1 text-[10px] leading-4 text-muted-foreground">
                Start a Target Savings, Safebox or Spend &amp; Save
                subscription from the Savings tab.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {data.subscriptions.map((subscription) => (
                <div
                  key={subscription.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-medium text-foreground">
                      {subscription.productName}
                    </p>
                    <p className="mt-0.5 truncate text-[9px] text-muted-foreground">
                      {destinationLabel(subscription)} · {subscription.accountId}
                    </p>
                  </div>
                  <p className="shrink-0 text-[11px] font-medium tabular-nums text-foreground">
                    {formatNaira(
                      subscriptionBalanceForRow(subscription, data),
                      subscription.currency,
                    )}
                  </p>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>

      <SectionCard
        title="Recent transactions"
        description="Banking and savings activity combined for presentation only."
        action={
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => onGoToTab("transactions")}
          >
            <ReceiptText className="size-3.5" aria-hidden="true" />
            View all transactions
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Button>
        }
      >
        {recentTransactions.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-surface-sunken px-4 py-6 text-center">
            <Landmark
              className="mx-auto size-4 text-muted-foreground"
              aria-hidden="true"
            />
            <p className="mt-2 text-[12px] font-medium text-foreground">
              No transactions recorded
            </p>
            <p className="mt-1 text-[10px] leading-4 text-muted-foreground">
              This customer has no banking or savings transactions in the
              illustrative dataset.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {recentTransactions.map((transaction) => (
              <li key={`${transaction.category}-${transaction.reference}`}>
                <button
                  type="button"
                  onClick={() => onOpenTransaction(transaction)}
                  className="flex w-full items-center justify-between gap-3 py-2.5 text-left transition-colors hover:bg-surface-sunken focus-visible:ring-[2px] focus-visible:ring-ring/20 focus-visible:outline-none"
                >
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-foreground">
                      {transaction.type}
                      <span className="text-[9px] font-normal text-muted-foreground">
                        · {transaction.category === "savings" ? "Savings" : "Banking"} ·{" "}
                        {transaction.reference}
                      </span>
                    </p>
                    <p className="mt-0.5 truncate text-[10px] text-muted-foreground">
                      {formatDateTime(transaction.date)} · {transaction.narration}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-[11px] font-medium tabular-nums text-foreground">
                      {transaction.direction === "credit" ? "+" : "−"}
                      {formatNaira(transaction.amount, transaction.currency)}
                    </span>
                    <StatusBadge tone={transactionTone(transaction.status)}>
                      {formatTitleCase(transaction.status)}
                    </StatusBadge>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      <MobileAppInfoCard customerId={customerId} />
    </div>
  );
}

function destinationLabel(subscription: CustomerDetailsData["subscriptions"][number]) {
  if (subscription.productType === "target") return subscription.targetName;
  if (subscription.productType === "spend-save") return "Spend & Save Wallet";
  return "Safebox";
}

function subscriptionBalanceForRow(
  subscription: CustomerDetailsData["subscriptions"][number],
  data: CustomerDetailsData,
) {
  if (subscription.productType === "target") return subscription.amountSaved;
  if (subscription.productType === "safebox") return subscription.currentBalance;
  return data.savingsTransactions
    .filter(
      (transaction) =>
        transaction.subscriptionId === subscription.id &&
        transaction.type === "Savings Deduction" &&
        transaction.status === "successful",
    )
    .reduce((sum, transaction) => sum + transaction.amount, 0);
}
