"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  CreditCard,
  Layers3,
  Package,
  RefreshCw,
  TriangleAlert,
  UserRoundCheck,
  Users,
  WalletCards,
} from "lucide-react";

import { PageHeader } from "@/components/shell/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { reportingAdapter } from "@/features/reporting/adapters";
import { TRANSACTION_CHANNELS } from "@/features/reporting/config/categories";
import {
  computeAccountSummary,
  computeAllChannelSummaries,
  computeCustomerSummary,
  computeDisputeSummary,
  computeProductSummary,
  computeStatusDistribution,
  computeTellerSummary,
  computeTierRequestSummary,
  dailyTransactionSeries,
  filterTransactions,
  type BreakdownItem,
} from "@/features/reporting/lib/analytics";
import {
  formatCurrencyTotals,
  formatDateTime,
  formatPercent,
  getDefaultReportingRange,
} from "@/features/reporting/lib/format";
import {
  comparableCurrencyTotals,
  getComparisonPeriod,
  percentageChange,
} from "@/features/reporting/lib/period";
import { AccountStatusVisual } from "@/features/reporting/components/detail/account-status-visual";
import { ReportingBarBreakdown } from "@/features/reporting/components/shared/bar-breakdown";
import { ChannelLabel } from "@/features/reporting/components/shared/channel-label";
import { ComparisonIndicator } from "@/features/reporting/components/shared/comparison-indicator";
import { ReportingDateFilter } from "@/features/reporting/components/shared/date-filter";
import { ReportingMetricCard } from "@/features/reporting/components/shared/metric-card";
import { ReportingPieBreakdown } from "@/features/reporting/components/shared/pie-breakdown";
import { ReportsSectionTabs } from "@/features/reporting/components/shared/reports-section-tabs";
import { ReportingStatusBreakdown } from "@/features/reporting/components/shared/status-breakdown";
import { ReportingTrendChart } from "@/features/reporting/components/shared/trend-chart";
import type { ReportingSnapshot } from "@/features/reporting/types";
import { cn } from "@/lib/utils";

function rangeQuery(
  range: { dateFrom: string; dateTo: string },
  extra?: Record<string, string>,
) {
  const params = new URLSearchParams({
    from: range.dateFrom,
    to: range.dateTo,
    ...extra,
  });
  return params.toString();
}

function reportHref(
  path: string,
  range: { dateFrom: string; dateTo: string },
  extra?: Record<string, string>,
) {
  return `${path}?${rangeQuery(range, extra)}`;
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6" data-testid="reporting-loading" aria-busy="true">
      <p className="sr-only" role="status">
        Loading reporting dashboard.
      </p>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Card key={index}>
            <CardContent className="p-4">
              <div className="h-2.5 w-24 animate-pulse rounded bg-muted" />
              <div className="mt-3 h-7 w-32 animate-pulse rounded bg-muted" />
              <div className="mt-2 h-2.5 w-40 animate-pulse rounded bg-muted" />
            </CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader>
          <div className="h-4 w-40 animate-pulse rounded bg-muted" />
        </CardHeader>
        <CardContent>
          <div className="h-56 animate-pulse rounded bg-muted" />
        </CardContent>
      </Card>
      <div className="grid gap-4 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <Card key={index}>
            <CardHeader>
              <div className="h-4 w-32 animate-pulse rounded bg-muted" />
            </CardHeader>
            <CardContent>
              <div className="h-36 animate-pulse rounded bg-muted" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function ReportingDashboardView({
  initialRange,
}: {
  initialRange?: { dateFrom?: string; dateTo?: string };
}) {
  const defaults = getDefaultReportingRange();
  const [range, setRange] = useState({
    dateFrom: initialRange?.dateFrom ?? defaults.dateFrom,
    dateTo: initialRange?.dateTo ?? defaults.dateTo,
  });
  const [snapshot, setSnapshot] = useState<ReportingSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    let active = true;

    reportingAdapter
      .getSnapshot()
      .then((next) => {
        if (!active) return;
        setSnapshot(next);
        setError(null);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setSnapshot(null);
        setError(
          "We couldn't load reporting data. The prototype reporting service is unavailable.",
        );
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadToken]);

  const data = useMemo(() => {
    if (!snapshot) return null;
    const period = getComparisonPeriod(range.dateFrom, range.dateTo);
    const previousRange = period
      ? { dateFrom: period.previousFrom, dateTo: period.previousTo }
      : range;

    const currentTransactions = filterTransactions(
      snapshot.transactions,
      range.dateFrom,
      range.dateTo,
    );
    const previousTransactions = filterTransactions(
      snapshot.transactions,
      previousRange.dateFrom,
      previousRange.dateTo,
    );
    const channelSummaries = computeAllChannelSummaries(
      snapshot.transactions,
      range.dateFrom,
      range.dateTo,
    );
    const previousChannelSummaries = computeAllChannelSummaries(
      snapshot.transactions,
      previousRange.dateFrom,
      previousRange.dateTo,
    );
    const transactionTotals = currentTransactions.reduce(
      (accumulator, transaction) => {
        accumulator[transaction.amount.currency] =
          (accumulator[transaction.amount.currency] ?? 0) +
          transaction.amount.minor;
        return accumulator;
      },
      {} as Record<string, number>,
    );
    const previousTransactionTotals = previousTransactions.reduce(
      (accumulator, transaction) => {
        accumulator[transaction.amount.currency] =
          (accumulator[transaction.amount.currency] ?? 0) +
          transaction.amount.minor;
        return accumulator;
      },
      {} as Record<string, number>,
    );
    const valueComparison = comparableCurrencyTotals(
      transactionTotals,
      previousTransactionTotals,
    );

    return {
      period,
      previousRange,
      currentTransactions,
      channelSummaries,
      previousChannelSummaries,
      transactionTotals,
      totalVolumeChange: percentageChange(
        currentTransactions.length,
        previousTransactions.length,
      ),
      totalValueChange: valueComparison
        ? percentageChange(
            valueComparison.currentMinor,
            valueComparison.previousMinor,
          )
        : null,
      trend: dailyTransactionSeries(
        currentTransactions,
        range.dateFrom,
        range.dateTo,
      ),
      status: computeStatusDistribution(currentTransactions),
      disputes: computeDisputeSummary(
        snapshot.disputes,
        range.dateFrom,
        range.dateTo,
      ),
      customers: computeCustomerSummary(
        snapshot.customers,
        snapshot.tierRequests,
        range.dateFrom,
        range.dateTo,
      ),
      tierRequests: computeTierRequestSummary(
        snapshot.tierRequests,
        range.dateFrom,
        range.dateTo,
      ),
      accounts: computeAccountSummary(
        snapshot.accounts,
        range.dateFrom,
        range.dateTo,
      ),
      products: computeProductSummary(snapshot.products),
      teller: computeTellerSummary(
        snapshot.transactions,
        range.dateFrom,
        range.dateTo,
      ),
      failures: channelSummaries.map((channel) => ({
        id: channel.channel,
        label: channel.label,
        count: channel.failed,
        rate: channel.failedRate,
      })),
      registeredCustomers: snapshot.customers.filter(
        (customer) => customer.state === "registered",
      ).length,
      onboardingCustomers: snapshot.customers.filter(
        (customer) => customer.state === "onboarding",
      ).length,
    };
  }, [snapshot, range]);

  const period = data?.period ?? getComparisonPeriod(range.dateFrom, range.dateTo);
  const channelValueItems: BreakdownItem[] =
    data?.channelSummaries.map((channel) => ({
      id: channel.channel,
      label: TRANSACTION_CHANNELS.find((entry) => entry.id === channel.channel)
        ?.shortLabel ?? channel.channel,
      count: channel.count,
      totals: channel.totals,
    })) ?? [];
  const failureItems: BreakdownItem[] =
    data?.failures.map((failure) => ({
      id: failure.id,
      label: `${TRANSACTION_CHANNELS.find((entry) => entry.id === failure.id)?.shortLabel ?? failure.id} · ${
        failure.rate === null ? "—" : `${failure.rate.toFixed(1)}%`
      }`,
      count: failure.count,
    })) ?? [];
  const disputeChannelItems: BreakdownItem[] =
    data?.disputes.byChannel ?? [];
  const disputeStatusItems: BreakdownItem[] =
    data?.disputes.byStatus ?? [];
  const customerStateItems: BreakdownItem[] =
    data?.customers.stateBreakdown ?? [];
  const tierStatusItems: BreakdownItem[] =
    data?.customers.tierStatus ?? [];
  const tierChannelItems: BreakdownItem[] =
    data?.customers.tierChannels ?? [];
  const accountCategoryItems: BreakdownItem[] =
    data?.accounts.byCategory ?? [];
  const accountChannelItems: BreakdownItem[] =
    data?.accounts.byChannel ?? [];
  const productTypeItems: BreakdownItem[] = data?.products.byType ?? [];

  return (
    <div className="space-y-6" data-testid="reporting-dashboard">
      <PageHeader
        title="Reports"
        description="Overview of activity across the CBA platform. Illustrative prototype data; no live CBA systems are queried."
        actions={
          <>
            <Badge variant="warning">Illustrative data</Badge>
            {snapshot ? (
              <span className="text-[10px] text-muted-foreground">
                Last updated {formatDateTime(snapshot.generatedAt)}
              </span>
            ) : null}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setLoading(true);
                setReloadToken((current) => current + 1);
              }}
              disabled={loading}
            >
              <RefreshCw
                className={cn("size-3.5", loading && "animate-spin")}
                aria-hidden="true"
              />
              Refresh
            </Button>
          </>
        }
      />

      <ReportsSectionTabs activeTab="overview" />

      <ReportingDateFilter
        dateFrom={range.dateFrom}
        dateTo={range.dateTo}
        onApply={setRange}
        loading={loading}
      />

      {loading ? <DashboardSkeleton /> : null}

      {!loading && error ? (
        <Card className="max-w-2xl" role="alert">
          <CardHeader>
            <div className="flex items-center gap-2">
              <TriangleAlert
                className="size-4 text-destructive"
                aria-hidden="true"
              />
              <CardTitle>Unable to load reporting data</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-[12px] leading-5 text-muted-foreground">{error}</p>
            <Button
              type="button"
              variant="secondary"
              className="mt-4"
              onClick={() => {
                setLoading(true);
                setReloadToken((current) => current + 1);
              }}
            >
              <RefreshCw className="size-4" aria-hidden="true" />
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {!loading && !error && data && period ? (
        <>
          <section aria-labelledby="platform-overview-heading" className="space-y-3">
            <div>
              <h2
                id="platform-overview-heading"
                className="text-base font-semibold tracking-[-0.01em] text-foreground"
              >
                Platform overview
              </h2>
              <p className="mt-1 text-[12px] text-muted-foreground">
                Activity in {period.currentLabel}. Customer and account counts
                are current snapshots.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <ReportingMetricCard
                title="Total Transactions"
                value={data.currentTransactions.length.toLocaleString("en-GB")}
                support="Selected period activity"
                icon={Layers3}
                href={reportHref("/reports/transactions/overview", range)}
                badge={
                  <ComparisonIndicator
                    change={data.totalVolumeChange}
                    kind="percent"
                    testId="dashboard-total-transactions-change"
                  />
                }
                testId="dashboard-metric-transactions"
                dataValue={data.currentTransactions.length}
              />
              <ReportingMetricCard
                title="Total Transaction Value"
                value={formatCurrencyTotals(data.transactionTotals)}
                support="Processed amount; not revenue"
                icon={WalletCards}
                href={reportHref("/reports/transactions/overview", range)}
                badge={
                  <ComparisonIndicator
                    change={data.totalValueChange}
                    kind="percent"
                    testId="dashboard-total-value-change"
                  />
                }
                testId="dashboard-metric-value"
              />
              <ReportingMetricCard
                title="Registered Customers"
                value={data.registeredCustomers.toLocaleString("en-GB")}
                support="Current snapshot; excludes onboarding"
                icon={Users}
                href={reportHref("/reports/customers", range)}
                testId="dashboard-metric-customers"
                dataValue={data.registeredCustomers}
              />
              <ReportingMetricCard
                title="Total Accounts"
                value={data.accounts.total.toLocaleString("en-GB")}
                support="Current snapshot; customers may hold several"
                icon={CreditCard}
                href={reportHref("/reports/accounts", range)}
                testId="dashboard-metric-accounts"
                dataValue={data.accounts.total}
              />
            </div>
          </section>

          <section aria-labelledby="transaction-performance-heading" className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2
                  id="transaction-performance-heading"
                  className="text-base font-semibold tracking-[-0.01em] text-foreground"
                >
                  Transaction performance
                </h2>
                <p className="mt-1 text-[12px] text-muted-foreground">
                  Five channels, with period comparison and confirmed status
                  measures.
                </p>
              </div>
              <Link
                href={reportHref("/reports/transactions/overview", range)}
                className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground hover:text-foreground"
              >
                Transaction overview
                <ArrowRight className="size-3" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
              {data.channelSummaries.map((channel) => {
                const previous = data.previousChannelSummaries.find(
                  (entry) => entry.channel === channel.channel,
                );
                const change = previous
                  ? percentageChange(channel.count, previous.count)
                  : null;
                return (
                  <Link
                    key={channel.channel}
                    href={reportHref(
                      `/reports/transactions/channels/${channel.channel}`,
                      range,
                    )}
                    data-testid={`dashboard-channel-${channel.channel}`}
                    className="group rounded-xl focus-visible:ring-[3px] focus-visible:ring-ring/20 focus-visible:outline-none"
                  >
                    <Card className="h-full transition-colors group-hover:border-primary/40 group-hover:bg-muted/20">
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between gap-2">
                          <ChannelLabel channel={channel.channel} short />
                          <ComparisonIndicator
                            change={change}
                            kind="percent"
                            testId={`dashboard-channel-${channel.channel}-change`}
                          />
                        </div>
                        <p className="mt-3 text-lg font-semibold tracking-[-0.02em] tabular-nums text-foreground">
                          {channel.count.toLocaleString("en-GB")}
                        </p>
                        <p className="text-[9px] text-muted-foreground">
                          transactions
                        </p>
                        <p className="mt-2 text-[10px] font-medium tabular-nums text-foreground">
                          {formatCurrencyTotals(channel.totals)}
                        </p>
                        <p className="mt-1 text-[9px] text-muted-foreground">
                          {channel.count === 0
                            ? "No success rate"
                            : `${formatPercent(channel.successful, channel.count)} success`}
                        </p>
                      </CardContent>
                    </Card>
                  </Link>
                );
              })}
            </div>

            <div className="grid gap-4 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <ReportingTrendChart
                  data={data.trend}
                  title="Transaction trends"
                  description="Volume and value over the selected reporting period."
                  testId="dashboard-transaction-trend"
                />
              </div>
              <ReportingStatusBreakdown
                distribution={data.status}
                title="Transaction status"
                description="All channels share the prototype's normalised status model."
                testId="dashboard-transaction-status"
                variant="pie"
              />
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <ReportingBarBreakdown
                title="Transaction value by channel"
                description="Processed amount by channel; currencies are never combined."
                items={channelValueItems}
                mode="value"
                testId="dashboard-channel-value"
                hrefForItem={(item) =>
                  reportHref(`/reports/transactions/channels/${item.id}`, range)
                }
              />
              <ReportingBarBreakdown
                title="Failures by channel"
                description="Failed count and failure rate; open a channel for investigation."
                items={failureItems}
                mode="count"
                testId="dashboard-channel-failures"
                hrefForItem={(item) =>
                  `${reportHref(
                    `/reports/transactions/channels/${item.id}`,
                    range,
                    { status: "failed" },
                  )}#failure-analysis`
                }
                accent="primary"
              />
            </div>
          </section>

          <section aria-labelledby="disputes-overview-heading" className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2
                  id="disputes-overview-heading"
                  className="text-base font-semibold tracking-[-0.01em] text-foreground"
                >
                  Disputes
                </h2>
                <p className="mt-1 text-[12px] text-muted-foreground">
                  Dispute activity in the selected period. Status model is
                  illustrative pending QA.
                </p>
              </div>
              <Link
                href={reportHref("/reports/disputes", range)}
                className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground hover:text-foreground"
              >
                Dispute report
                <ArrowRight className="size-3" aria-hidden="true" />
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {[
                ["Total Disputes", data.disputes.total, undefined],
                ["Open Disputes", data.disputes.open, "open"],
                ["Resolved Disputes", data.disputes.resolved, "resolved"],
                ["Pending Disputes", data.disputes.pending, "pending"],
              ].map(([label, value, status]) => (
                <ReportingMetricCard
                  key={String(label)}
                  title={String(label)}
                  value={Number(value).toLocaleString("en-GB")}
                  support="Selected period"
                  icon={TriangleAlert}
                  href={reportHref(
                    "/reports/disputes",
                    range,
                    status ? { status: String(status) } : undefined,
                  )}
                  testId={`dashboard-dispute-${String(status ?? "total")}`}
                  dataValue={Number(value)}
                />
              ))}
            </div>
            <div className="grid gap-4 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <ReportingTrendChart
                  data={data.disputes.trend}
                  title="Disputes over time"
                  description="Disputes raised per day."
                  allowValue={false}
                  unitLabel="disputes"
                  showValueSummary={false}
                  testId="dashboard-dispute-trend"
                />
              </div>
              <ReportingBarBreakdown
                title="Disputes by channel"
                description="Open the dispute report filtered by channel."
                items={disputeChannelItems}
                testId="dashboard-dispute-channel"
                hrefForItem={(item) =>
                  reportHref("/reports/disputes", range, { channel: item.id })
                }
              />
            </div>
            <ReportingBarBreakdown
              title="Disputes by status"
              description="Status distribution for disputes raised in the period."
              items={disputeStatusItems}
              testId="dashboard-dispute-status"
              hrefForItem={(item) =>
                reportHref("/reports/disputes", range, { status: item.id })
              }
            />
          </section>

          <section aria-labelledby="customers-overview-heading" className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2
                  id="customers-overview-heading"
                  className="text-base font-semibold tracking-[-0.01em] text-foreground"
                >
                  Customers
                </h2>
                <p className="mt-1 text-[12px] text-muted-foreground">
                  Registered and onboarding customers are kept distinct.
                </p>
              </div>
              <Link
                href={reportHref("/reports/customers", range)}
                className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground hover:text-foreground"
              >
                Customer report
                <ArrowRight className="size-3" aria-hidden="true" />
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <ReportingMetricCard
                title="Registered Customers"
                value={data.customers.registered.toLocaleString("en-GB")}
                support="Current snapshot"
                icon={UserRoundCheck}
                href={reportHref("/reports/customers", range, {
                  state: "registered",
                })}
                testId="dashboard-customer-registered"
              />
              <ReportingMetricCard
                title="Currently Onboarding"
                value={data.customers.onboarding.toLocaleString("en-GB")}
                support="Current snapshot; not registered"
                icon={Users}
                href={reportHref("/reports/customers", range, {
                  state: "onboarding",
                })}
                testId="dashboard-customer-onboarding"
              />
              <ReportingMetricCard
                title="New Customers"
                value={data.customers.newCustomers.toLocaleString("en-GB")}
                support="Registered within the period"
                icon={Users}
                href={reportHref("/reports/customers", range)}
                testId="dashboard-customer-new"
              />
              <ReportingMetricCard
                title="Tier Upgrade Requests"
                value={data.customers.tierRequests.toLocaleString("en-GB")}
                support="Submitted within the period"
                icon={ArrowUpRight}
                href={reportHref("/reports/tier-upgrades", range)}
                testId="dashboard-tier-requests"
              />
            </div>
            <div className="grid gap-4 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <ReportingTrendChart
                  data={data.customers.registrationTrend}
                  title="New registrations"
                  description="Registered customers created per day."
                  allowValue={false}
                  unitLabel="new customers"
                  showValueSummary={false}
                  testId="dashboard-customer-trend"
                />
              </div>
              <ReportingPieBreakdown
                title="Registered vs onboarding"
                description="Current customer-state snapshot."
                items={customerStateItems}
                colors={{
                  registered: "var(--foreground)",
                  onboarding: "var(--muted-foreground)",
                }}
                testId="dashboard-customer-state"
                unitLabel="customers"
                hrefForItem={(item) =>
                  reportHref("/reports/customers", range, { state: item.id })
                }
              />
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <ReportingBarBreakdown
                title="Tier requests by status"
                description="Illustrative request status model."
                items={tierStatusItems}
                testId="dashboard-tier-status"
                hrefForItem={(item) =>
                  reportHref("/reports/tier-upgrades", range, {
                    status: item.id,
                  })
                }
              />
              <ReportingBarBreakdown
                title="Tier requests by channel"
                description="Originating channel for requests in the period."
                items={tierChannelItems}
                testId="dashboard-tier-channel"
                hrefForItem={(item) =>
                  reportHref("/reports/tier-upgrades", range, {
                    channel: item.id,
                  })
                }
              />
            </div>
          </section>

          <section aria-labelledby="accounts-overview-heading" className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2
                  id="accounts-overview-heading"
                  className="text-base font-semibold tracking-[-0.01em] text-foreground"
                >
                  Accounts
                </h2>
                <p className="mt-1 text-[12px] text-muted-foreground">
                  Account inventory is a current snapshot; accounts created is
                  period activity.
                </p>
              </div>
              <Link
                href={reportHref("/reports/accounts", range)}
                className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground hover:text-foreground"
              >
                Account report
                <ArrowRight className="size-3" aria-hidden="true" />
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <ReportingMetricCard
                title="Total Accounts"
                value={data.accounts.total.toLocaleString("en-GB")}
                support="Current snapshot"
                icon={CreditCard}
                href={reportHref("/reports/accounts", range)}
                testId="dashboard-account-total"
              />
              <ReportingMetricCard
                title="Active Accounts"
                value={data.accounts.active.toLocaleString("en-GB")}
                support="Current snapshot"
                icon={CreditCard}
                href={reportHref("/reports/accounts", range, {
                  status: "active",
                })}
                testId="dashboard-account-active"
              />
              <ReportingMetricCard
                title="Inactive Accounts"
                value={data.accounts.inactive.toLocaleString("en-GB")}
                support="Current snapshot"
                icon={CreditCard}
                href={reportHref("/reports/accounts", range, {
                  status: "inactive",
                })}
                testId="dashboard-account-inactive"
              />
              <ReportingMetricCard
                title="Accounts Created"
                value={data.accounts.created.toLocaleString("en-GB")}
                support="Created within the period"
                icon={Layers3}
                href={reportHref("/reports/accounts", range)}
                testId="dashboard-account-created"
              />
            </div>
            <div className="grid gap-4 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <ReportingTrendChart
                  data={data.accounts.createdTrend}
                  title="Accounts created"
                  description="New accounts per day in the selected period."
                  allowValue={false}
                  unitLabel="accounts"
                  showValueSummary={false}
                  testId="dashboard-account-trend"
                />
              </div>
              <AccountStatusVisual
                active={data.accounts.active}
                inactive={data.accounts.inactive}
                title="Active vs inactive"
                description="Current account inventory."
                testId="dashboard-account-status"
                hrefForItem={(status) =>
                  reportHref("/reports/accounts", range, { status })
                }
              />
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <ReportingBarBreakdown
                title="Accounts by category"
                description="Current inventory by reporting category."
                items={accountCategoryItems}
                testId="dashboard-account-category"
                hrefForItem={(item) =>
                  reportHref(`/reports/accounts/${item.id}`, range)
                }
              />
              <ReportingBarBreakdown
                title="Accounts by opening channel"
                description="Only where the account record exposes a channel."
                items={accountChannelItems}
                testId="dashboard-account-channel"
                hrefForItem={(item) =>
                  reportHref("/reports/accounts", range, { channel: item.id })
                }
              />
            </div>
          </section>

          <section aria-labelledby="products-overview-heading" className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2
                  id="products-overview-heading"
                  className="text-base font-semibold tracking-[-0.01em] text-foreground"
                >
                  Products
                </h2>
                <p className="mt-1 text-[12px] text-muted-foreground">
                  Current product snapshot. Product configuration is not period
                  activity.
                </p>
              </div>
              <Link
                href="/reports/products"
                className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground hover:text-foreground"
              >
                Product report
                <ArrowRight className="size-3" aria-hidden="true" />
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {[
                ["Total Products", data.products.total],
                ["Active Products", data.products.active],
                ["Inactive Products", data.products.inactive],
                ["Default Products", data.products.default],
              ].map(([label, value]) => (
                <ReportingMetricCard
                  key={String(label)}
                  title={String(label)}
                  value={Number(value).toLocaleString("en-GB")}
                  support="Current snapshot"
                  icon={Package}
                  href="/reports/products"
                  compact
                  testId={`dashboard-product-${String(label).toLowerCase().replaceAll(" ", "-")}`}
                  dataValue={Number(value)}
                />
              ))}
            </div>
            <ReportingBarBreakdown
              title="Products by type"
              description="Current product inventory by type."
              items={productTypeItems}
              testId="dashboard-product-type"
              hrefForItem={(item) => `/reports/products?type=${item.id}`}
            />
          </section>

          <section aria-labelledby="teller-overview-heading" className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2
                  id="teller-overview-heading"
                  className="text-base font-semibold tracking-[-0.01em] text-foreground"
                >
                  Teller operations
                </h2>
                <p className="mt-1 text-[12px] text-muted-foreground">
                  A breakdown of Teller Transactions, not an additional channel.
                </p>
              </div>
              <Link
                href={reportHref("/reports/teller-operations", range)}
                className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground hover:text-foreground"
              >
                Teller operations report
                <ArrowRight className="size-3" aria-hidden="true" />
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {data.teller.operations.map((operation) => (
                <Link
                  key={operation.id}
                  href={reportHref("/reports/teller-operations", range, {
                    operation: operation.id,
                  })}
                  data-testid={`dashboard-teller-${operation.id}`}
                  className="group rounded-xl focus-visible:ring-[3px] focus-visible:ring-ring/20 focus-visible:outline-none"
                >
                  <Card className="h-full transition-colors group-hover:border-primary/40 group-hover:bg-muted/20">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[10px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                          {operation.label}
                        </p>
                        <Building2
                          className="size-3.5 text-muted-foreground"
                          aria-hidden="true"
                        />
                      </div>
                      <p className="mt-2 text-lg font-semibold tabular-nums text-foreground">
                        {operation.count.toLocaleString("en-GB")}
                      </p>
                      <p className="mt-1 text-[10px] tabular-nums text-muted-foreground">
                        {formatCurrencyTotals(operation.totals)}
                      </p>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
            <div className="grid gap-4 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <ReportingTrendChart
                  data={data.teller.trend}
                  title="Teller transaction trends"
                  description="Teller volume and value in the selected period."
                  testId="dashboard-teller-trend"
                />
              </div>
              <ReportingBarBreakdown
                title="Operation distribution"
                description="Count by teller operation type."
                items={data.teller.operations.map((operation) => ({
                  id: operation.id,
                  label: operation.label,
                  count: operation.count,
                  totals: operation.totals,
                }))}
                testId="dashboard-teller-distribution"
                hrefForItem={(item) =>
                  reportHref("/reports/teller-operations", range, {
                    operation: item.id,
                  })
                }
              />
            </div>
          </section>
        </>
      ) : null}
    </div>
  );
}
