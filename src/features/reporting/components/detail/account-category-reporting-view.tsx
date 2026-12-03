"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  CircleCheck,
  CircleSlash,
  CreditCard,
  Info,
  Layers3,
  WalletCards,
} from "lucide-react";

import { PageHeader } from "@/components/shell/page-header";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { InteractiveBarChart } from "@/components/charts/interactive-bar-chart";
import { reportingAdapter } from "@/features/reporting/adapters";
import { AccountRecordsTable } from "@/features/reporting/components/detail/account-records-table";
import { AccountStatusVisual } from "@/features/reporting/components/detail/account-status-visual";
import { ReportingDateFilter } from "@/features/reporting/components/shared/date-filter";
import { ReportingDetailSkeleton } from "@/features/reporting/components/shared/detail-skeleton";
import { ReportingMetricCard } from "@/features/reporting/components/shared/metric-card";
import { getAccountCategoryConfig } from "@/features/reporting/config/categories";
import {
  computeAccountCategoryActivitySummary,
  computeAccountCategoryInventory,
  type AccountActivityType,
} from "@/features/reporting/lib/analytics";
import {
  formatCurrencyTotals,
  formatPercent,
  formatShortDate,
  getDefaultReportingRange,
} from "@/features/reporting/lib/format";
import type {
  AccountCategoryId,
  ReportingSnapshot,
} from "@/features/reporting/types";

function ActivityTypeBreakdown({
  types,
  total,
  testId,
}: {
  types: AccountActivityType[];
  total: number;
  testId: string;
}) {
  if (types.length === 0) {
    return (
      <p className="py-8 text-center text-[12px] text-muted-foreground">
        No transaction activity for this category in the selected period.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-border/70">
      {types.map((type) => (
        <li
          key={type.id}
          data-testid={`${testId}-${type.id}`}
          data-count={type.count}
          className="py-2.5 first:pt-0 last:pb-0"
        >
          <div className="flex items-start justify-between gap-3">
            <p className="text-[11px] font-medium text-foreground">
              {type.label}
            </p>
            <p className="shrink-0 text-[10px] tabular-nums text-muted-foreground">
              {formatPercent(type.count, total)} of transactions
            </p>
          </div>
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[10px] tabular-nums text-muted-foreground">
            <span>{type.count.toLocaleString("en-GB")} transactions</span>
            <span className="font-medium text-foreground">
              {formatCurrencyTotals(type.totals)}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
            <span
              aria-hidden="true"
              className="block h-full rounded-full bg-primary"
              style={{
                width:
                  type.count === 0
                    ? "0%"
                    : `${Math.max(2, (type.count / Math.max(total, 1)) * 100)}%`,
              }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function AccountCategoryReportingView({
  category,
  initialRange,
}: {
  category: AccountCategoryId;
  initialRange?: { dateFrom?: string; dateTo?: string };
}) {
  const config = getAccountCategoryConfig(category)!;
  const defaults = getDefaultReportingRange();
  const [range, setRange] = useState({
    dateFrom: initialRange?.dateFrom ?? defaults.dateFrom,
    dateTo: initialRange?.dateTo ?? defaults.dateTo,
  });
  const [snapshot, setSnapshot] = useState<ReportingSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
        setError("The prototype reporting service is unavailable.");
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const data = useMemo(() => {
    if (!snapshot) return null;

    const accounts = snapshot.accounts.filter(
      (account) => account.category === category,
    );
    const inventory = computeAccountCategoryInventory(
      snapshot.accounts,
      category,
    );
    const activity = computeAccountCategoryActivitySummary(
      snapshot.accounts,
      snapshot.transactions,
      category,
      range.dateFrom,
      range.dateTo,
    );

    return {
      accounts,
      inventory,
      activity,
      allAccounts: snapshot.accounts.length,
      share:
        snapshot.accounts.length === 0
          ? 0
          : (accounts.length / snapshot.accounts.length) * 100,
    };
  }, [snapshot, range, category]);

  const trendGroups =
    data?.activity.trend.map((point) => ({
      key: point.date,
      label: point.label,
      values: [
        {
          seriesId: "transactions",
          value: point.count,
          tooltipLines: [`Value: ${formatCurrencyTotals(point.totals)}`],
        },
      ],
    })) ?? [];

  return (
    <div className="space-y-6" data-testid={`account-category-report-${category}`}>
      <Link
        href={`/reports?from=${range.dateFrom}&to=${range.dateTo}`}
        className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        Back to Platform Overview
      </Link>

      <PageHeader
        title={config.label}
        description={`${config.description} Account inventory is a current snapshot; transaction activity is scoped to the selected reporting period. Illustrative prototype data; operational account workflows remain unchanged.`}
        actions={<Badge variant="warning">Illustrative data</Badge>}
      />

      <div className="flex items-start gap-2 rounded-lg border border-border bg-surface-sunken px-4 py-2.5">
        <Info className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <p className="text-[11px] leading-4 text-muted-foreground">
          Account totals and statuses are a current inventory snapshot. The
          reporting period applies only to transaction activity, trends and
          transaction-type breakdowns below. No balances or account value are
          shown.
        </p>
      </div>

      {loading ? <ReportingDetailSkeleton /> : null}

      {!loading && error ? (
        <Card className="max-w-2xl" role="alert">
          <CardHeader>
            <CardTitle>Unable to load {config.label} reporting</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-[12px] text-muted-foreground">{error}</p>
          </CardContent>
        </Card>
      ) : null}

      {!loading && !error && data ? (
        <>
          <section
            aria-labelledby="account-overview-heading"
            className="space-y-3"
          >
            <div>
              <h2
                id="account-overview-heading"
                className="text-base font-semibold tracking-[-0.01em] text-foreground"
              >
                Account overview
              </h2>
              <p className="mt-1 text-[12px] text-muted-foreground">
                Current inventory snapshot for {config.label.toLowerCase()}.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <ReportingMetricCard
                title="Total Accounts"
                value={data.inventory.total.toLocaleString("en-GB")}
                support="Current snapshot"
                icon={CreditCard}
                testId="account-category-detail-total"
                dataValue={data.inventory.total}
              />
              <ReportingMetricCard
                title="Active Accounts"
                value={data.inventory.active.toLocaleString("en-GB")}
                support="Current snapshot"
                icon={CircleCheck}
                testId="account-category-detail-active"
                dataValue={data.inventory.active}
              />
              <ReportingMetricCard
                title="Inactive Accounts"
                value={data.inventory.inactive.toLocaleString("en-GB")}
                support="Current snapshot"
                icon={CircleSlash}
                testId="account-category-detail-inactive"
                dataValue={data.inventory.inactive}
              />
            </div>

            <div className="grid gap-4 lg:grid-cols-3">
              <AccountStatusVisual
                active={data.inventory.active}
                inactive={data.inventory.inactive}
                description={`Current status split for ${config.label.toLowerCase()}.`}
                testId="account-category-status"
              />

              <Card
                className="lg:col-span-2"
                data-testid="account-category-context"
              >
                <CardHeader className="pb-3">
                  <CardTitle>Category context</CardTitle>
                  <CardDescription>
                    This category against the current account inventory.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                      <p className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                        Share of accounts
                      </p>
                      <p className="mt-1 text-xl font-semibold tabular-nums text-foreground">
                        {data.share.toFixed(1)}%
                      </p>
                    </div>
                    <div>
                      <p className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                        All accounts
                      </p>
                      <p className="mt-1 text-xl font-semibold tabular-nums text-foreground">
                        {data.allAccounts.toLocaleString("en-GB")}
                      </p>
                    </div>
                    <div>
                      <p className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                        Category active share
                      </p>
                      <p className="mt-1 text-xl font-semibold tabular-nums text-foreground">
                        {data.inventory.total === 0
                          ? "0%"
                          : `${(
                              (data.inventory.active / data.inventory.total) *
                              100
                            ).toFixed(1)}%`}
                      </p>
                    </div>
                  </div>
                  <p className="mt-4 border-t border-border pt-3 text-[10px] leading-4 text-muted-foreground">
                    Account balances, total account value and account-management
                    actions are deliberately excluded from reporting.
                  </p>
                </CardContent>
              </Card>
            </div>
          </section>

          <section
            aria-labelledby="transaction-activity-heading"
            className="space-y-3"
          >
            <div>
              <h2
                id="transaction-activity-heading"
                className="text-base font-semibold tracking-[-0.01em] text-foreground"
              >
                Transaction activity
              </h2>
              <p className="mt-1 text-[12px] text-muted-foreground">
                Transactions linked to {config.label.toLowerCase()} through the
                existing account number data. Activity uses the selected
                reporting period.
              </p>
            </div>

            <ReportingDateFilter
              dateFrom={range.dateFrom}
              dateTo={range.dateTo}
              onApply={setRange}
              loading={loading}
            />

            <div className="grid gap-3 sm:grid-cols-3">
              <ReportingMetricCard
                title="Total Transactions"
                value={data.activity.total.toLocaleString("en-GB")}
                support="All statuses in selected period"
                icon={Activity}
                testId="account-category-activity-total"
                dataValue={data.activity.total}
              />
              <ReportingMetricCard
                title="Transaction Volume"
                value={formatCurrencyTotals(data.activity.totals)}
                support="Processed amount; not revenue"
                icon={WalletCards}
                testId="account-category-activity-volume"
                compact
              />
              <ReportingMetricCard
                title="Accounts with Activity"
                value={data.activity.accountsWithActivity.toLocaleString("en-GB")}
                support={`Of ${data.inventory.total.toLocaleString("en-GB")} current category accounts`}
                icon={Layers3}
                testId="account-category-activity-accounts"
                dataValue={data.activity.accountsWithActivity}
              />
            </div>

            <Card data-testid="account-category-activity-chart-card">
              <CardHeader className="pb-2">
                <CardTitle>Transaction activity over time</CardTitle>
                <CardDescription>
                  Daily transaction count for {config.label.toLowerCase()}. Hover
                  or focus a bar for the exact count and value.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[10px] text-muted-foreground">
                  <p>
                    {data.activity.total.toLocaleString("en-GB")} transactions
                    from {formatShortDate(range.dateFrom)} to{" "}
                    {formatShortDate(range.dateTo)}
                  </p>
                  <p>Bars: transaction count</p>
                </div>
                <div className="rounded-lg border border-border bg-surface-sunken/60 px-2 py-3 sm:px-3">
                  <InteractiveBarChart
                    groups={trendGroups}
                    series={[
                      {
                        id: "transactions",
                        label: "Transactions",
                        color: "var(--primary)",
                      },
                    ]}
                    formatValue={(value) =>
                      `${value.toLocaleString("en-GB")} transactions`
                    }
                    formatAxis={(value) =>
                      Math.round(value).toLocaleString("en-GB")
                    }
                    ariaLabel={`${config.label} transaction count from ${formatShortDate(range.dateFrom)} to ${formatShortDate(range.dateTo)}.`}
                    height={240}
                    testId="account-category-activity-chart"
                    emptyMessage="No transactions for this category in the selected period."
                  />
                </div>

                <div className="sr-only">
                  <table>
                    <caption>
                      {config.label} daily transaction activity
                    </caption>
                    <thead>
                      <tr>
                        <th scope="col">Date</th>
                        <th scope="col">Transactions</th>
                        <th scope="col">Value</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.activity.trend.map((point) => (
                        <tr key={point.date}>
                          <th scope="row">{point.label}</th>
                          <td>{point.count}</td>
                          <td>{formatCurrencyTotals(point.totals)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            <Card data-testid="account-category-activity-types">
              <CardHeader className="pb-3">
                <CardTitle>Activity breakdown by transaction type</CardTitle>
                <CardDescription>
                  Count and processed volume for the transaction types present
                  in the selected period. No unsupported types are added.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ActivityTypeBreakdown
                  types={data.activity.types}
                  total={data.activity.total}
                  testId="account-category-activity-type"
                />
              </CardContent>
            </Card>
          </section>

          <section aria-labelledby="account-records-heading" className="space-y-3">
            <div>
              <h2
                id="account-records-heading"
                className="text-base font-semibold tracking-[-0.01em] text-foreground"
              >
                Account records
              </h2>
              <p className="mt-1 text-[12px] text-muted-foreground">
                Current {config.label.toLowerCase()} records. Record details are
                read-only; no account-management actions are available here.
              </p>
            </div>

            <AccountRecordsTable
              accounts={data.accounts}
              lockedCategory={category}
              title={`${config.label} records`}
              description={`Read-only current ${config.label.toLowerCase()} records. Account numbers are masked.`}
              testId="account-category-records"
            />
          </section>
        </>
      ) : null}
    </div>
  );
}
