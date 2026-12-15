"use client";

import type { ReactNode } from "react";
import {
  ArrowRight,
  CalendarClock,
  CircleDollarSign,
  PiggyBank,
  Plus,
  Target,
  Wallet,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatDate } from "@/features/reporting/lib/format";
import {
  EmptyState,
  MetricCard,
  SectionCard,
  StatusBadge,
} from "@/features/customer-details/components/shared";
import {
  formatFrequency,
  formatNaira,
  formatPercentValue,
  formatTitleCase,
} from "@/features/customer-details/lib/format";
import {
  groupCurrencyEntries,
  interestTotalsForSubscription,
  isSafeboxSubscription,
  isSpendSaveSubscription,
  isTargetSubscription,
  spendSaveTotalsForSubscription,
  subscriptionStatusLabel,
  subscriptionStatusTone,
  summarizeSavings,
  targetOutstanding,
  targetProgress,
} from "@/features/customer-details/lib/savings";
import type {
  Customer,
  CustomerDetailsData,
  SafeboxSubscription,
  SavingsSubscription,
  SpendSaveSubscription,
  TargetSavingsSubscription,
} from "@/features/customer-details/types";

function Detail({
  label,
  value,
  emphasis,
}: {
  label: string;
  value: ReactNode;
  emphasis?: boolean;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-[8px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
        {label}
      </dt>
      <dd
        className={
          emphasis
            ? "mt-0.5 text-[11px] font-semibold break-words tabular-nums text-foreground"
            : "mt-0.5 text-[11px] break-words text-foreground"
        }
      >
        {value}
      </dd>
    </div>
  );
}

function SubscriptionCard({
  subscription,
  data,
  onOpen,
}: {
  subscription: SavingsSubscription;
  data: CustomerDetailsData;
  onOpen: () => void;
}) {
  const interest =
    isTargetSubscription(subscription) || isSafeboxSubscription(subscription)
      ? interestTotalsForSubscription(data.interestRecords, subscription.id)
      : null;

  return (
    <article
      className="rounded-xl border border-border bg-card p-4 shadow-xs"
      data-testid={`savings-subscription-${subscription.id}`}
      data-product-type={subscription.productType}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-sunken text-muted-foreground">
            {isTargetSubscription(subscription) ? (
              <Target className="size-4" aria-hidden="true" />
            ) : isSafeboxSubscription(subscription) ? (
              <Wallet className="size-4" aria-hidden="true" />
            ) : (
              <CircleDollarSign className="size-4" aria-hidden="true" />
            )}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h4 className="text-[12px] font-semibold text-foreground">
                {subscription.productName}
              </h4>
              <StatusBadge tone="outline">
                {subscription.productType === "target"
                  ? "Target Savings"
                  : subscription.productType === "safebox"
                    ? "Safebox Savings"
                    : "Spend & Save"}
              </StatusBadge>
            </div>
            <p className="mt-0.5 text-[9px] text-muted-foreground">
              Account / subscription ID:{" "}
              <span className="tabular-nums">{subscription.accountId}</span>
              {isTargetSubscription(subscription)
                ? ` · ${subscription.targetName} (${subscription.targetCategory})`
                : ""}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <StatusBadge tone={subscriptionStatusTone(subscription)}>
            {subscriptionStatusLabel(subscription)}
          </StatusBadge>
        </div>
      </div>

      {isTargetSubscription(subscription) ? (
        <TargetBody
          subscription={subscription}
          interest={interest!}
          currency={subscription.currency}
        />
      ) : null}
      {isSafeboxSubscription(subscription) ? (
        <SafeboxBody
          subscription={subscription}
          interest={interest!}
          currency={subscription.currency}
        />
      ) : null}
      {isSpendSaveSubscription(subscription) ? (
        <SpendSaveBody subscription={subscription} data={data} />
      ) : null}

      {subscription.status === "disabled" ? (
        <p
          className="mt-3 rounded-md border border-border bg-surface-sunken px-2.5 py-1.5 text-[9px] text-muted-foreground"
          data-testid={`disabled-return-note-${subscription.id}`}
        >
          Disabled —{" "}
          {subscription.returnedAmount !== undefined
            ? `${formatNaira(subscription.returnedAmount, subscription.currency)} returned to Main Balance`
            : "remaining balance returned to Main Balance"}
          {subscription.disableFeeAmount !== undefined &&
          subscription.disableFeeAmount > 0
            ? ` after a ${formatNaira(subscription.disableFeeAmount, subscription.currency)} fee`
            : ""}
          . Previous transactions and interest records are preserved.
        </p>
      ) : null}

      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
        <p className="min-w-0 flex-1 truncate text-[9px] text-muted-foreground">
          Funding source: {subscription.fundingSource}
        </p>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={onOpen}
          data-testid={`open-subscription-${subscription.id}`}
        >
          View details
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Button>
      </div>
    </article>
  );
}

function TargetBody({
  subscription,
  interest,
  currency,
}: {
  subscription: TargetSavingsSubscription;
  interest: { accruedUnposted: number; posted: number };
  currency: string;
}) {
  const progress = targetProgress(subscription);
  return (
    <div className="mt-3.5 space-y-3">
      <div>
        <div className="flex items-center justify-between gap-2 text-[10px]">
          <span className="font-medium text-foreground">Savings progress</span>
          <span className="tabular-nums text-muted-foreground">
            {formatPercentValue(progress)} completed
          </span>
        </div>
        <div
          className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress)}
          aria-label={`${subscription.targetName} savings progress`}
          data-testid={`savings-progress-${subscription.id}`}
        >
          <div
            className="h-full rounded-full bg-success"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="mt-1 text-[9px] text-muted-foreground">
          {formatNaira(subscription.amountSaved, currency)} of{" "}
          {formatNaira(subscription.targetAmount, currency)} target ·{" "}
          {formatNaira(targetOutstanding(subscription), currency)} outstanding
        </p>
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 sm:grid-cols-3 xl:grid-cols-4">
        <Detail
          label="Total amount saved"
          value={formatNaira(subscription.amountSaved, currency)}
          emphasis
        />
        <Detail
          label="Target amount"
          value={formatNaira(subscription.targetAmount, currency)}
        />
        <Detail
          label="Outstanding"
          value={formatNaira(targetOutstanding(subscription), currency)}
        />
        <Detail
          label="Target category"
          value={subscription.targetCategory}
        />
        <Detail
          label="Contribution frequency"
          value={formatFrequency(subscription.frequency)}
        />
        <Detail
          label="Suggested contribution"
          value={formatNaira(subscription.suggestedContribution, currency)}
        />
        <Detail
          label="Accrued interest (unposted)"
          value={formatNaira(interest.accruedUnposted, currency)}
        />
        <Detail
          label="Posted interest"
          value={formatNaira(interest.posted, currency)}
        />
        <Detail
          label="Start date"
          value={formatDate(`${subscription.startDate}T00:00:00`)}
        />
        <Detail
          label="Maturity date"
          value={formatDate(`${subscription.maturityDate}T00:00:00`)}
        />
        <Detail
          label="Auto-contribution"
          value={subscription.autoContribution ? "Enabled" : "Disabled"}
        />
        <Detail label="Account status" value={formatTitleCase(subscription.status)} />
      </dl>
    </div>
  );
}

function SafeboxBody({
  subscription,
  interest,
  currency,
}: {
  subscription: SafeboxSubscription;
  interest: { accruedUnposted: number; posted: number };
  currency: string;
}) {
  return (
    <dl className="mt-3.5 grid grid-cols-2 gap-x-4 gap-y-2.5 sm:grid-cols-3 xl:grid-cols-4">
      <Detail
        label="Current balance"
        value={formatNaira(subscription.currentBalance, currency)}
        emphasis
      />
      <Detail
        label="Total deposits (principal)"
        value={formatNaira(subscription.totalSaved, currency)}
      />
      <Detail
        label="Fixed savings amount"
        value={formatNaira(subscription.fixedAmount, currency)}
      />
      <Detail
        label="Savings frequency"
        value={formatFrequency(subscription.frequency)}
      />
      <Detail label="Auto-deposit time" value={subscription.autoDepositTime} />
      <Detail
        label="Next deposit date"
        value={
          subscription.status === "enabled" && subscription.nextDepositDate
            ? formatDate(`${subscription.nextDepositDate}T00:00:00`)
            : subscription.status === "paused"
              ? "Paused"
              : "None scheduled"
        }
      />
      <Detail
        label="Interest accrued (unposted)"
        value={formatNaira(interest.accruedUnposted, currency)}
      />
      <Detail
        label="Interest posted"
        value={formatNaira(interest.posted, currency)}
      />
      <Detail label="Account status" value={formatTitleCase(subscription.status)} />
      <Detail label="Funding source" value={subscription.fundingSource} />
    </dl>
  );
}

function SpendSaveBody({
  subscription,
  data,
}: {
  subscription: SpendSaveSubscription;
  data: CustomerDetailsData;
}) {
  const currency = subscription.currency;
  const totals = spendSaveTotalsForSubscription(
    data.savingsTransactions,
    subscription.id,
  );
  return (
    <dl className="mt-3.5 grid grid-cols-2 gap-x-4 gap-y-2.5 sm:grid-cols-3 xl:grid-cols-4">
      <Detail
        label="Total amount saved"
        value={formatNaira(totals.totalSaved, currency)}
        emphasis
      />
      <Detail
        label="Savings method"
        value={
          subscription.method === "percentage"
            ? "Percentage-Based"
            : "Fixed Amount"
        }
      />
      <Detail
        label={
          subscription.method === "percentage"
            ? "Savings percentage"
            : "Fixed savings amount"
        }
        value={
          subscription.method === "percentage"
            ? `${subscription.percentage}%`
            : formatNaira(subscription.fixedAmount ?? 0, currency)
        }
      />
      <Detail
        label="Successful deductions"
        value={totals.successfulCount}
      />
      <Detail label="Failed deductions" value={totals.failedCount} />
      <Detail
        label="Destination savings wallet"
        value={subscription.destinationWallet}
      />
      <Detail
        label="Subscription status"
        value={formatTitleCase(subscription.status)}
      />
      <Detail
        label="Activation date"
        value={formatDate(subscription.activatedAt)}
      />
    </dl>
  );
}

export function SavingsTab({
  customer,
  data,
  onSubscribe,
  onSelectSubscription,
  onGoToTransactions,
}: {
  customer: Customer;
  data: CustomerDetailsData;
  onSubscribe: () => void;
  onSelectSubscription: (subscriptionId: string) => void;
  onGoToTransactions: () => void;
}) {
  const summary = summarizeSavings(data);
  const totalSavingsEntries = groupCurrencyEntries(
    summary.totalBalanceByCurrency,
  );
  const totalSavings = totalSavingsEntries
    .map(([currency, total]) => formatNaira(total, currency))
    .join(" · ");
  const postedEntries = groupCurrencyEntries(summary.postedInterestByCurrency);
  const accruedEntries = groupCurrencyEntries(
    summary.accruedUnpostedByCurrency,
  );
  const totalInterest =
    postedEntries.length > 0
      ? postedEntries
          .map(([currency, total]) => formatNaira(total, currency))
          .join(" · ")
      : formatNaira(0, customer.currency);
  const accruedHint =
    accruedEntries.length > 0
      ? `Accrued, not yet posted: ${accruedEntries
          .map(([currency, total]) => formatNaira(total, currency))
          .join(" · ")}`
      : "Accrued, not yet posted: none";

  return (
    <div className="space-y-5" data-testid="savings-tab">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Total Savings"
          value={totalSavings || "—"}
          hint={`Current savings balances across ${data.subscriptions.length} subscription${data.subscriptions.length === 1 ? "" : "s"}. Excludes failed contributions and unposted interest.`}
          testId="savings-total"
        />
        <MetricCard
          label="Active Savings Subscriptions"
          value={summary.activeSubscriptions}
          hint={`${data.subscriptions.length} total subscription${data.subscriptions.length === 1 ? "" : "s"} on this customer`}
          testId="savings-active-count"
        />
        <MetricCard
          label="Total Interest Earned"
          value={totalInterest}
          hint={`Posted interest only. ${accruedHint}.`}
          testId="savings-interest"
        />
        <MetricCard
          label="Failed Contributions"
          value={summary.failedContributions}
          tone={summary.failedContributions > 0 ? "destructive" : "default"}
          hint="Failed contributions and deductions are never added to savings balances."
          testId="savings-failed-count"
        />
      </div>

      <SectionCard
        title="Savings subscriptions"
        description="All Target Savings, Safebox Savings and Spend & Save subscriptions owned by this customer."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={onGoToTransactions}
            >
              View transactions
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={onSubscribe}
              data-testid="subscribe-to-savings"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              Subscribe to Savings
            </Button>
          </div>
        }
        testId="savings-subscriptions-section"
      >
        {data.subscriptions.length === 0 ? (
          <EmptyState
            title="No savings subscriptions"
            description="This customer is not subscribed to any savings product yet. Subscribe them to an active Target Savings, Safebox or Spend & Save product to get started."
            action={
              <Button
                type="button"
                size="sm"
                onClick={onSubscribe}
                data-testid="empty-subscribe-to-savings"
              >
                <PiggyBank className="size-3.5" aria-hidden="true" />
                Subscribe to Savings
              </Button>
            }
            testId="savings-empty-state"
          />
        ) : (
          <div className="space-y-3" data-testid="savings-subscriptions-list">
            {data.subscriptions.map((subscription) => (
              <SubscriptionCard
                key={subscription.id}
                subscription={subscription}
                data={data}
                onOpen={() => onSelectSubscription(subscription.id)}
              />
            ))}
          </div>
        )}
      </SectionCard>

      <div className="flex items-start gap-2 rounded-lg border border-border bg-surface-sunken px-3 py-2.5 text-[10px] leading-4 text-muted-foreground">
        <CalendarClock
          className="mt-0.5 size-3.5 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
        <p>
          Figures are illustrative prototype data. Totals are grouped by
          currency and never combined across currencies. Target Savings and
          Safebox interest is shown as accrued (unposted) versus posted; Spend
          &amp; Save savings totals are derived only from successful deductions.
        </p>
      </div>
      <span className="sr-only" data-testid="savings-currency">
        {customer.currency}
      </span>
    </div>
  );
}
