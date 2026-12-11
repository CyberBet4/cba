"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BadgeCheck,
  BadgeDollarSign,
  CreditCard,
  Layers3,
  Users,
  WalletCards,
} from "lucide-react";

import { PageHeader } from "@/components/shell/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DashboardActivityCard } from "@/features/overview/components/dashboard-activity-card";
import { DashboardDateRangePicker } from "@/features/overview/components/dashboard-date-range-picker";
import {
  DashboardAccountOverview,
  DashboardChannelPerformance,
  DashboardDisputeResolution,
} from "@/features/overview/components/dashboard-widgets";
import { computeDashboardActivity } from "@/features/overview/lib/dashboard-analytics";
import { reportingAdapter } from "@/features/reporting/adapters";
import { ReportingMetricCard } from "@/features/reporting/components/shared/metric-card";
import { ReportingPieBreakdown } from "@/features/reporting/components/shared/pie-breakdown";
import { ReportingStatusBreakdown } from "@/features/reporting/components/shared/status-breakdown";
import { ComparisonIndicator } from "@/features/reporting/components/shared/comparison-indicator";
import {
  computeAccountSummary,
  computeCustomerSummary,
  computeDisputeSummary,
} from "@/features/reporting/lib/analytics";
import {
  formatCurrencyTotals,
  getDefaultReportingRange,
} from "@/features/reporting/lib/format";
import {
  comparableCurrencyTotals,
  getComparisonPeriod,
  percentageChange,
} from "@/features/reporting/lib/period";
import type { ReportingSnapshot } from "@/features/reporting/types";
import { transactionReportsAdapter } from "@/features/transaction-reports/adapters";
import {
  aggregateFinancials,
  computeOverview,
  computeSourceMetrics,
  computeStatusDistribution,
} from "@/features/transaction-reports/lib/analytics";
import { getDefaultTransactionFilters } from "@/features/transaction-reports/lib/format";
import type {
  TransactionFilters,
  TransactionReportData,
} from "@/features/transaction-reports/types";

function DashboardSkeleton() {
  return (
    <div className="space-y-6" data-testid="dashboard-loading" aria-busy="true">
      <p className="sr-only" role="status">
        Loading dashboard.
      </p>
      <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <Card key={index}>
            <CardContent className="p-4">
              <div className="h-2.5 w-24 max-w-full animate-pulse rounded bg-muted" />
              <div className="mt-3 h-7 w-32 max-w-full animate-pulse rounded bg-muted" />
              <div className="mt-2 h-2.5 w-40 max-w-full animate-pulse rounded bg-muted" />
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <div className="h-4 w-40 max-w-full animate-pulse rounded bg-muted" />
          </CardHeader>
          <CardContent>
            <div className="h-64 animate-pulse rounded bg-muted" />
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="h-4 w-32 max-w-full animate-pulse rounded bg-muted" />
          </CardHeader>
          <CardContent>
            <div className="h-40 animate-pulse rounded bg-muted" />
          </CardContent>
        </Card>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <Card key={`row-${index}`}>
            <CardHeader>
              <div className="h-4 w-36 max-w-full animate-pulse rounded bg-muted" />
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

export function OverviewView() {
  const defaults = getDefaultReportingRange();
  const [range, setRange] = useState({
    dateFrom: defaults.dateFrom,
    dateTo: defaults.dateTo,
  });
  const [snapshot, setSnapshot] = useState<ReportingSnapshot | null>(null);
  const [report, setReport] = useState<TransactionReportData | null>(null);
  const [previousReport, setPreviousReport] =
    useState<TransactionReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const period = getComparisonPeriod(range.dateFrom, range.dateTo);
    const baseFilters = getDefaultTransactionFilters();
    const currentFilters: TransactionFilters = {
      ...baseFilters,
      dateFrom: range.dateFrom,
      dateTo: range.dateTo,
    };
    const previousFilters: TransactionFilters | null = period
      ? {
          ...baseFilters,
          dateFrom: period.previousFrom,
          dateTo: period.previousTo,
        }
      : null;

    Promise.all([
      reportingAdapter.getSnapshot(),
      transactionReportsAdapter.getReport(currentFilters),
      previousFilters
        ? transactionReportsAdapter.getReport(previousFilters)
        : Promise.resolve(null),
    ])
      .then(([nextSnapshot, nextReport, previous]) => {
        if (!active) return;
        setSnapshot(nextSnapshot);
        setReport(nextReport);
        setPreviousReport(previous);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError(
          "We couldn't load the platform dashboard. The prototype reporting service is unavailable.",
        );
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [range.dateFrom, range.dateTo]);

  const data = useMemo(() => {
    if (!snapshot || !report) return null;

    const period = getComparisonPeriod(range.dateFrom, range.dateTo);
    const current = report.transactions;
    const previous = previousReport?.transactions ?? [];
    const overview = computeOverview(current);
    const previousOverview = computeOverview(previous);
    const financials = aggregateFinancials(current);
    const previousFinancials = previousReport
      ? aggregateFinancials(previous)
      : null;
    const channels = computeSourceMetrics(current);
    const status = computeStatusDistribution(current);
    const customers = computeCustomerSummary(
      snapshot.customers,
      snapshot.tierRequests,
      range.dateFrom,
      range.dateTo,
    );
    const previousCustomers = period
      ? computeCustomerSummary(
          snapshot.customers,
          snapshot.tierRequests,
          period.previousFrom,
          period.previousTo,
        )
      : null;
    const accounts = computeAccountSummary(
      snapshot.accounts,
      range.dateFrom,
      range.dateTo,
    );
    const previousAccounts = period
      ? computeAccountSummary(
          snapshot.accounts,
          period.previousFrom,
          period.previousTo,
        )
      : null;
    const disputes = computeDisputeSummary(
      snapshot.disputes,
      range.dateFrom,
      range.dateTo,
    );
    const successRate =
      overview.total === 0 ? null : (overview.successful / overview.total) * 100;
    const resolutionRate =
      disputes.total === 0 ? 0 : (disputes.resolved / disputes.total) * 100;
    const query = `?from=${range.dateFrom}&to=${range.dateTo}`;
    const activity = computeDashboardActivity(
      current,
      range.dateFrom,
      range.dateTo,
      period?.days ?? 30,
    );
    const valueComparison = comparableCurrencyTotals(
      overview.totals,
      previousOverview.totals,
    );
    const commissionComparison = previousFinancials
      ? comparableCurrencyTotals(
          financials.commissions.totals,
          previousFinancials.commissions.totals,
        )
      : null;

    return {
      period,
      query,
      overview,
      successRate,
      financials,
      channels,
      status,
      customers,
      previousCustomers,
      accounts,
      previousAccounts,
      disputes,
      resolutionRate,
      activity,
      changes: {
        transactions: percentageChange(overview.total, previousOverview.total),
        successful: percentageChange(
          overview.successful,
          previousOverview.successful,
        ),
        value: valueComparison
          ? percentageChange(
              valueComparison.currentMinor,
              valueComparison.previousMinor,
            )
          : null,
        customers: previousCustomers
          ? percentageChange(
              customers.newCustomers,
              previousCustomers.newCustomers,
            )
          : null,
        accounts: previousAccounts
          ? percentageChange(accounts.created, previousAccounts.created)
          : null,
        commissions: commissionComparison
          ? percentageChange(
              commissionComparison.currentMinor,
              commissionComparison.previousMinor,
            )
          : null,
      },
    };
  }, [snapshot, report, previousReport, range.dateFrom, range.dateTo]);

  function applyRange(next: { dateFrom: string; dateTo: string }) {
    setLoading(true);
    setError(null);
    setRange(next);
  }

  const transactionReportHref = data
    ? `/reports/transactions/overview${data.query}`
    : "/reports/transactions/overview";
  const customersReportHref = data
    ? `/reports/customers${data.query}`
    : "/reports/customers";
  const accountsReportHref = data
    ? `/reports/accounts${data.query}`
    : "/reports/accounts";
  const disputesReportHref = data
    ? `/reports/disputes${data.query}`
    : "/reports/disputes";
  const transactionsReportHref = data
    ? `/reports/transactions${data.query}`
    : "/reports/transactions";

  return (
    <div className="space-y-6" data-testid="executive-dashboard">
      <PageHeader
        title="Dashboard"
        description="Platform-wide performance overview"
        actions={
          <>
            <Badge variant="warning">Illustrative data</Badge>
            <DashboardDateRangePicker
              dateFrom={range.dateFrom}
              dateTo={range.dateTo}
              onApply={applyRange}
              disabled={loading}
            />
          </>
        }
      />

      {loading ? <DashboardSkeleton /> : null}

      {!loading && error ? (
        <Card className="max-w-2xl" role="alert">
          <CardHeader>
            <CardTitle>Unable to load the dashboard</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-[12px] leading-5 text-muted-foreground">
              {error}
            </p>
          </CardContent>
        </Card>
      ) : null}

      {!loading && !error && data ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
            <ReportingMetricCard
              title="Total Transactions"
              value={data.overview.total.toLocaleString("en-GB")}
              support="Selected period activity"
              icon={Layers3}
              href={transactionReportHref}
              testId="dashboard-kpi-transactions"
              dataValue={data.overview.total}
              compact
              badge={
                <ComparisonIndicator
                  change={data.changes.transactions}
                  kind="percent"
                  testId="dashboard-kpi-transactions-change"
                />
              }
            />
            <ReportingMetricCard
              title="Successful Transactions"
              value={data.overview.successful.toLocaleString("en-GB")}
              support={
                data.successRate === null
                  ? "No transactions in period"
                  : `${data.successRate.toFixed(1)}% success rate`
              }
              icon={BadgeCheck}
              href={transactionReportHref}
              testId="dashboard-kpi-successful"
              dataValue={data.overview.successful}
              compact
              badge={
                <ComparisonIndicator
                  change={data.changes.successful}
                  kind="percent"
                  testId="dashboard-kpi-successful-change"
                />
              }
            />
            <ReportingMetricCard
              title="Total Transaction Value"
              value={formatCurrencyTotals(data.overview.totals)}
              support="Processed amount; not revenue"
              icon={WalletCards}
              href={transactionReportHref}
              testId="dashboard-kpi-value"
              compact
              badge={
                <ComparisonIndicator
                  change={data.changes.value}
                  kind="percent"
                  testId="dashboard-kpi-value-change"
                />
              }
            />
            <ReportingMetricCard
              title="Total Customers"
              value={data.customers.registered.toLocaleString("en-GB")}
              support={`${data.customers.newCustomers.toLocaleString(
                "en-GB",
              )} new this period`}
              icon={Users}
              href={customersReportHref}
              testId="dashboard-kpi-customers"
              dataValue={data.customers.registered}
              compact
              badge={
                <ComparisonIndicator
                  change={data.changes.customers}
                  kind="percent"
                  testId="dashboard-kpi-customers-change"
                />
              }
            />
            <ReportingMetricCard
              title="Total Accounts"
              value={data.accounts.total.toLocaleString("en-GB")}
              support={`${data.accounts.created.toLocaleString(
                "en-GB",
              )} created this period`}
              icon={CreditCard}
              href={accountsReportHref}
              testId="dashboard-kpi-accounts"
              dataValue={data.accounts.total}
              compact
              badge={
                <ComparisonIndicator
                  change={data.changes.accounts}
                  kind="percent"
                  testId="dashboard-kpi-accounts-change"
                />
              }
            />
            <ReportingMetricCard
              title="Total Commissions"
              value={formatCurrencyTotals(data.financials.commissions.totals)}
              support="Period commission; not revenue"
              icon={BadgeDollarSign}
              href={transactionReportHref}
              testId="dashboard-kpi-commissions"
              compact
              badge={
                <ComparisonIndicator
                  change={data.changes.commissions}
                  kind="percent"
                  testId="dashboard-kpi-commissions-change"
                />
              }
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-5">
            <div className="min-w-0 lg:col-span-3">
              <DashboardActivityCard
                points={data.activity.points}
                granularity={data.activity.granularity}
                href={transactionReportHref}
              />
            </div>
            <div className="min-w-0 lg:col-span-2">
              <ReportingStatusBreakdown
                distribution={data.status}
                title="Transaction status"
                description="Status distribution for the selected period."
                testId="dashboard-transaction-status"
                variant="pie"
                href={transactionReportHref}
              />
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <DashboardChannelPerformance
              channels={data.channels}
              hrefForSource={(sourceId) =>
                `/reports/transactions/${sourceId}${data.query}`
              }
              reportHref={transactionsReportHref}
            />
            <ReportingPieBreakdown
              title="Customer overview"
              description="Registered and onboarding customer snapshot."
              items={[
                {
                  id: "registered",
                  label: "Registered",
                  count: data.customers.registered,
                },
                {
                  id: "onboarding",
                  label: "Onboarding",
                  count: data.customers.onboarding,
                },
              ]}
              colors={{
                registered: "var(--foreground)",
                onboarding: "var(--muted-foreground)",
              }}
              testId="dashboard-customers"
              unitLabel="customers"
              hrefForItem={(item) =>
                `${customersReportHref}&state=${item.id}`
              }
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <DashboardAccountOverview
              accounts={data.accounts}
              href={accountsReportHref}
            />
            <DashboardDisputeResolution
              total={data.disputes.total}
              open={data.disputes.open}
              resolved={data.disputes.resolved}
              resolutionRate={data.resolutionRate}
              href={disputesReportHref}
            />
          </div>
        </>
      ) : null}
    </div>
  );
}
