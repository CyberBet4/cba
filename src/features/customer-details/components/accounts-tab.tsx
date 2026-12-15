"use client";

import { ArrowRight, Landmark, PiggyBank } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatDate } from "@/features/reporting/lib/format";
import {
  EmptyState,
  Field,
  SectionCard,
  StatusBadge,
} from "@/features/customer-details/components/shared";
import { formatNaira } from "@/features/customer-details/lib/format";
import {
  interestTotalsForSubscription,
  isSafeboxSubscription,
  isSpendSaveSubscription,
  isTargetSubscription,
  spendSaveTotalsForSubscription,
  subscriptionBalance,
  subscriptionStatusLabel,
  subscriptionStatusTone,
  subscriptionTypeLabel,
} from "@/features/customer-details/lib/savings";
import type {
  Customer,
  CustomerDetailsData,
} from "@/features/customer-details/types";

export function AccountsTab({
  customer,
  data,
  onGoToTab,
  onOpenSubscription,
}: {
  customer: Customer;
  data: CustomerDetailsData;
  onGoToTab: (tab: "transactions") => void;
  onOpenSubscription: (subscriptionId: string) => void;
}) {
  return (
    <div className="space-y-5">
      <SectionCard
        title="Main account"
        description="Primary transactional account used to fund savings subscriptions."
        action={
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => onGoToTab("transactions")}
          >
            View transactions
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Button>
        }
        testId="main-account-card"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex size-9 items-center justify-center rounded-lg border border-border bg-surface-sunken text-muted-foreground">
              <Landmark className="size-4" aria-hidden="true" />
            </span>
            <div>
              <p className="flex flex-wrap items-center gap-2 text-[12px] font-semibold text-foreground">
                {customer.accountType} Main Account
                <StatusBadge tone={customer.status === "Active" ? "success" : "warning"}>
                  {customer.status}
                </StatusBadge>
              </p>
              <p className="mt-0.5 text-[10px] text-muted-foreground">
                Account number{" "}
                <span className="tabular-nums">{customer.accountNumber}</span>
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
              Available balance
            </p>
            <p className="mt-0.5 text-base font-semibold tabular-nums text-foreground">
              {formatNaira(customer.mainBalance, customer.currency)}
            </p>
          </div>
        </div>
        <dl className="mt-4 grid gap-3 border-t border-border pt-3 sm:grid-cols-3">
          <Field label="Account type">{customer.accountType}</Field>
          <Field label="Currency">{customer.currency}</Field>
          <Field label="Customer since">
            {formatDate(customer.registeredAt)}
          </Field>
        </dl>
      </SectionCard>

      <SectionCard
        title="Savings accounts"
        description="Target Savings, Safebox and Spend & Save subscriptions owned by this customer."
        action={
          <StatusBadge tone="outline">
            {data.subscriptions.length} subscription
            {data.subscriptions.length === 1 ? "" : "s"}
          </StatusBadge>
        }
        testId="accounts-savings-list"
      >
        {data.subscriptions.length === 0 ? (
          <EmptyState
            title="No savings accounts"
            description="This customer does not have any Target Savings, Safebox or Spend & Save subscriptions in the illustrative dataset."
            action={
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => onGoToTab("transactions")}
              >
                View transactions
              </Button>
            }
            testId="accounts-empty-savings"
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-[11px]">
              <thead>
                <tr className="border-b border-border text-[9px] tracking-[0.06em] text-muted-foreground uppercase">
                  <th className="py-2 pr-3 font-medium">Product</th>
                  <th className="py-2 pr-3 font-medium">Account ID</th>
                  <th className="py-2 pr-3 font-medium">Interest (accrued / posted)</th>
                  <th className="py-2 pr-3 text-right font-medium">Balance</th>
                  <th className="py-2 pr-3 font-medium">Status</th>
                  <th className="py-2 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.subscriptions.map((subscription) => {
                  const balance = subscriptionBalance(
                    subscription,
                    data.savingsTransactions,
                  );
                  const detail =
                    isTargetSubscription(subscription)
                      ? `${subscription.targetName} · ${formatNaira(subscription.targetAmount, subscription.currency)} target`
                      : isSafeboxSubscription(subscription)
                        ? `${formatNaira(subscription.fixedAmount, subscription.currency)} ${subscription.frequency}`
                        : isSpendSaveSubscription(subscription)
                          ? `${subscription.method === "percentage" ? `${subscription.percentage}%` : formatNaira(subscription.fixedAmount ?? 0, subscription.currency)} · ${spendSaveTotalsForSubscription(data.savingsTransactions, subscription.id).successfulCount} successful deductions`
                          : "";
                  const interest =
                    isTargetSubscription(subscription) ||
                    isSafeboxSubscription(subscription)
                      ? interestTotalsForSubscription(
                          data.interestRecords,
                          subscription.id,
                        )
                      : null;
                  return (
                    <tr key={subscription.id} data-testid={`account-row-${subscription.id}`}>
                      <td className="py-2.5 pr-3 align-top">
                        <p className="font-medium text-foreground">
                          {subscription.productName}
                        </p>
                        <p className="mt-0.5 text-[9px] text-muted-foreground">
                          {subscriptionTypeLabel(subscription.productType)} · {detail}
                        </p>
                      </td>
                      <td className="py-2.5 pr-3 align-top text-muted-foreground">
                        {subscription.accountId}
                        <p className="mt-0.5 text-[9px]">
                          Opened {formatDate(subscription.openedAt)}
                        </p>
                      </td>
                      <td className="py-2.5 pr-3 align-top text-muted-foreground">
                        {interest
                          ? `Accrued ${formatNaira(interest.accruedUnposted, subscription.currency)} · Posted ${formatNaira(interest.posted, subscription.currency)}`
                          : "—"}
                      </td>
                      <td className="py-2.5 pr-3 text-right align-top font-medium tabular-nums text-foreground">
                        {formatNaira(balance, subscription.currency)}
                      </td>
                      <td className="py-2.5 pr-3 align-top">
                        <StatusBadge tone={subscriptionStatusTone(subscription)}>
                          {subscriptionStatusLabel(subscription)}
                        </StatusBadge>
                      </td>
                      <td className="py-2.5 text-right align-top">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => onOpenSubscription(subscription.id)}
                        >
                          <PiggyBank className="size-3.5" aria-hidden="true" />
                          View
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
