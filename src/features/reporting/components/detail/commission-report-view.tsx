"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BadgeDollarSign,
  CalendarRange,
  TrendingDown,
  TrendingUp,
  Trophy,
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
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { InteractiveBarChart } from "@/components/charts/interactive-bar-chart";
import { reportingAdapter } from "@/features/reporting/adapters";
import { ACCOUNT_CATEGORIES, TRANSACTION_CHANNELS } from "@/features/reporting/config/categories";
import { ReportingDateFilter } from "@/features/reporting/components/shared/date-filter";
import { ReportingDetailSkeleton } from "@/features/reporting/components/shared/detail-skeleton";
import { ReportingMetricCard } from "@/features/reporting/components/shared/metric-card";
import { ReportingRecordsTable } from "@/features/reporting/components/shared/records-table";
import { ReportsSectionTabs } from "@/features/reporting/components/shared/reports-section-tabs";
import { ComparisonIndicator } from "@/features/reporting/components/shared/comparison-indicator";
import {
  computeCommissionReportSummary,
  type CommissionRecordRow,
  type CommissionTrendGranularity,
} from "@/features/reporting/lib/analytics";
import {
  formatCurrency,
  formatCurrencyTotals,
  formatDate,
  formatShortDate,
  getDefaultReportingRange,
  maskAccount,
} from "@/features/reporting/lib/format";
import type {
  AccountCategoryId,
  ReportingSnapshot,
  TransactionChannelId,
} from "@/features/reporting/types";

const GRANULARITY_LABEL: Record<CommissionTrendGranularity, string> = {
  daily: "Daily",
  weekly: "Weekly",
  monthly: "Monthly",
};

function compactCurrency(minor: number, currency: string) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(minor / 100);
}

export function CommissionReportView({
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
  const [categoryFilter, setCategoryFilter] = useState<
    "all" | AccountCategoryId
  >("all");
  const [channelFilter, setChannelFilter] = useState<
    "all" | TransactionChannelId
  >("all");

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
    return computeCommissionReportSummary(
      snapshot.accounts,
      snapshot.transactions,
      range.dateFrom,
      range.dateTo,
    );
  }, [snapshot, range]);

  const filteredRecords =
    data?.records.filter(
      (record) =>
        (categoryFilter === "all" || record.category === categoryFilter) &&
        (channelFilter === "all" || record.channel === channelFilter),
    ) ?? [];

  const categoryGroups =
    data?.period.categories.map((entry) => ({
      key: entry.id,
      label: entry.shortLabel,
      values: [
        {
          seriesId: "commission",
          value: entry.minor,
          tooltipLines: [
            `${entry.share.toFixed(1)}% of period commission`,
            formatCurrencyTotals(entry.totals),
          ],
        },
      ],
    })) ?? [];
  const trendGroups =
    data?.period.trend.map((point) => ({
      key: point.date,
      label: point.label,
      values: [
        {
          seriesId: "commission",
          value: point.minor,
          tooltipLines: [formatCurrencyTotals(point.totals)],
        },
      ],
    })) ?? [];
  const formatCommission = (value: number) =>
    data?.currency
      ? formatCurrency(value, data.currency)
      : data
        ? formatCurrencyTotals(data.period.total)
        : "—";
  const formatAxis = (value: number) =>
    data?.currency ? compactCurrency(value, data.currency) : "";
  const changeLabel =
    data?.change === null || data?.change === undefined
      ? "No baseline"
      : `${data.change > 0 ? "+" : ""}${data.change.toFixed(1)}%`;
  const ChangeIcon =
    data?.change !== null && data?.change !== undefined && data.change < 0
      ? TrendingDown
      : TrendingUp;

  return (
    <div className="space-y-6" data-testid="commission-report">
      <PageHeader
        title="Commission Report"
        description="Consolidated commission reporting across account categories and transaction channels. Commission is distinct from transaction value, revenue, fees and profit. Illustrative prototype data only."
        actions={<Badge variant="warning">Illustrative data</Badge>}
      />

      <ReportsSectionTabs activeTab="commissions" />

      <ReportingDateFilter
        dateFrom={range.dateFrom}
        dateTo={range.dateTo}
        onApply={setRange}
        loading={loading}
      />

      {loading ? <ReportingDetailSkeleton /> : null}

      {!loading && error ? (
        <Card className="max-w-2xl" role="alert">
          <CardHeader>
            <CardTitle>Unable to load commission reporting</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-[12px] text-muted-foreground">{error}</p>
          </CardContent>
        </Card>
      ) : null}

      {!loading && !error && data ? (
        <>
          <section
            aria-labelledby="commission-summary-heading"
            className="space-y-3"
          >
            <div>
              <h2
                id="commission-summary-heading"
                className="text-base font-semibold tracking-[-0.01em] text-foreground"
              >
                Commission overview
              </h2>
              <p className="mt-1 text-[12px] text-muted-foreground">
                All-time commission is the full illustrative dataset. Period
                metrics and comparisons use the selected reporting range.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <ReportingMetricCard
                title="Total Commission Generated"
                value={formatCurrencyTotals(data.totalAllTime)}
                support="All recorded illustrative commission"
                icon={BadgeDollarSign}
                testId="commission-report-total"
                dataValue={data.totalAllTimeMinor}
              />
              <ReportingMetricCard
                title="Commission in Selected Period"
                value={formatCurrencyTotals(data.period.total)}
                support={`${data.period.commissionTransactions.toLocaleString("en-GB")} commission-bearing transactions`}
                icon={CalendarRange}
                testId="commission-report-period"
                dataValue={data.period.totalMinor}
              />
              <ReportingMetricCard
                title="Highest-Contributing Category"
                value={data.highestCategory?.label ?? "—"}
                support={
                  data.highestCategory
                    ? `${data.highestCategory.share.toFixed(1)}% · ${formatCurrencyTotals(data.highestCategory.totals)}`
                    : "No commission in selected period"
                }
                icon={Trophy}
                testId="commission-report-highest-category"
                compact
              />
              <ReportingMetricCard
                title="Period-over-Period Change"
                value={changeLabel}
                support={
                  data.previous
                    ? `Previous: ${formatCurrencyTotals(data.previous.total)}`
                    : "Previous period unavailable"
                }
                icon={ChangeIcon}
                testId="commission-report-change"
                dataValue={data.change ?? undefined}
              />
            </div>
          </section>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card
              className="lg:col-span-2"
              data-testid="commission-report-category-chart-card"
            >
              <CardHeader className="pb-2">
                <CardTitle>Commission by account category</CardTitle>
                <CardDescription>
                  One bar per account category. Hover or focus a bar for the
                  exact commission value and contribution.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[10px] text-muted-foreground">
                  <p>
                    {formatCurrencyTotals(data.period.total)} in the selected
                    period
                  </p>
                  <p>Bars: commission</p>
                </div>
                <div className="rounded-lg border border-border bg-surface-sunken/60 px-2 py-3 sm:px-3">
                  <InteractiveBarChart
                    groups={categoryGroups}
                    series={[
                      {
                        id: "commission",
                        label: "Commission",
                        color: "var(--primary)",
                      },
                    ]}
                    formatValue={formatCommission}
                    formatAxis={formatAxis}
                    ariaLabel={`Commission by account category. ${data.period.categories
                      .map(
                        (entry) =>
                          `${entry.label}: ${formatCurrencyTotals(entry.totals)}`,
                      )
                      .join(", ")}.`}
                    height={260}
                    testId="commission-report-category-chart"
                    emptyMessage="No commission was recorded in this period."
                  />
                </div>

                <div className="sr-only">
                  <table>
                    <caption>Commission by account category</caption>
                    <thead>
                      <tr>
                        <th scope="col">Category</th>
                        <th scope="col">Commission</th>
                        <th scope="col">Contribution</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.period.categories.map((entry) => (
                        <tr key={entry.id}>
                          <th scope="row">{entry.label}</th>
                          <td>{formatCurrencyTotals(entry.totals)}</td>
                          <td>{entry.share.toFixed(1)}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            <Card data-testid="commission-report-contribution">
              <CardHeader className="pb-3">
                <CardTitle>Contribution by category</CardTitle>
                <CardDescription>
                  Share of period commission across the six categories.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {data.period.categories.map((entry) => (
                    <li
                      key={entry.id}
                      data-testid={`commission-report-contribution-${entry.id}`}
                      data-value={entry.minor}
                    >
                      <div className="flex items-center justify-between gap-3 text-[10px]">
                        <span className="font-medium text-foreground">
                          {entry.shortLabel}
                        </span>
                        <span className="tabular-nums text-muted-foreground">
                          {entry.share.toFixed(1)}%
                        </span>
                      </div>
                      <div className="mt-1 text-[10px] font-medium tabular-nums text-foreground">
                        {formatCurrencyTotals(entry.totals)}
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                        <span
                          aria-hidden="true"
                          className="block h-full rounded-full bg-primary"
                          style={{
                            width:
                              entry.share === 0
                                ? "0%"
                                : `${Math.max(2, entry.share)}%`,
                          }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card
              className="lg:col-span-2"
              data-testid="commission-report-trend-card"
            >
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <CardTitle>Commission trend</CardTitle>
                    <CardDescription>
                      {GRANULARITY_LABEL[data.period.trendGranularity]}{" "}
                      commission across the selected period. Hover or focus a
                      bar for the exact value.
                    </CardDescription>
                  </div>
                  <ComparisonIndicator
                    change={data.change}
                    kind="percent"
                    testId="commission-report-trend-change"
                  />
                </div>
              </CardHeader>
              <CardContent>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[10px] text-muted-foreground">
                  <p>
                    {formatShortDate(range.dateFrom)} –{" "}
                    {formatShortDate(range.dateTo)}
                  </p>
                  <p>
                    {GRANULARITY_LABEL[data.period.trendGranularity]} grouping
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-surface-sunken/60 px-2 py-3 sm:px-3">
                  <InteractiveBarChart
                    groups={trendGroups}
                    series={[
                      {
                        id: "commission",
                        label: "Commission",
                        color: "var(--primary)",
                      },
                    ]}
                    formatValue={formatCommission}
                    formatAxis={formatAxis}
                    ariaLabel={`${GRANULARITY_LABEL[data.period.trendGranularity]} commission trend with total ${formatCurrencyTotals(data.period.total)}.`}
                    height={240}
                    testId="commission-report-trend-chart"
                    emptyMessage="No commission was recorded in this period."
                  />
                </div>

                <div className="sr-only">
                  <table>
                    <caption>Commission trend</caption>
                    <thead>
                      <tr>
                        <th scope="col">Period</th>
                        <th scope="col">Commission</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.period.trend.map((point) => (
                        <tr key={point.date}>
                          <th scope="row">{point.label}</th>
                          <td>{formatCurrencyTotals(point.totals)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            <Card data-testid="commission-report-channels">
              <CardHeader className="pb-3">
                <CardTitle>Commission by channel</CardTitle>
                <CardDescription>
                  Only channels with recorded commission are shown.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {data.channels.length === 0 ? (
                  <p className="py-8 text-center text-[12px] text-muted-foreground">
                    No channel-level commission attribution in this period.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {data.channels.map((entry) => (
                      <li
                        key={entry.channel}
                        data-testid={`commission-report-channel-${entry.channel}`}
                        data-value={entry.minor}
                      >
                        <div className="flex items-center justify-between gap-3 text-[10px]">
                          <span className="font-medium text-foreground">
                            {entry.shortLabel}
                          </span>
                          <span className="tabular-nums text-muted-foreground">
                            {entry.share.toFixed(1)}%
                          </span>
                        </div>
                        <div className="mt-1 flex items-center justify-between gap-3 text-[10px] tabular-nums text-muted-foreground">
                          <span>{entry.transactionCount} transactions</span>
                          <span className="font-medium text-foreground">
                            {formatCurrencyTotals(entry.totals)}
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                          <span
                            aria-hidden="true"
                            className="block h-full rounded-full bg-primary"
                            style={{
                              width:
                                entry.share === 0
                                  ? "0%"
                                  : `${Math.max(2, entry.share)}%`,
                            }}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                <p className="mt-4 border-t border-border pt-3 text-[10px] leading-4 text-muted-foreground">
                  Channels without commission attribution are not shown or
                  treated as zero commission.
                </p>
              </CardContent>
            </Card>
          </div>

          <section
            aria-labelledby="commission-records-heading"
            className="space-y-3"
          >
            <div>
              <h2
                id="commission-records-heading"
                className="text-base font-semibold tracking-[-0.01em] text-foreground"
              >
                Commission records
              </h2>
              <p className="mt-1 text-[12px] text-muted-foreground">
                Illustrative commission-bearing transactions in the selected
                period. Transaction value is intentionally not shown.
              </p>
            </div>

            <ReportingRecordsTable<CommissionRecordRow>
              title="Commission records"
              description="Read-only commission records linked to existing illustrative accounts."
              columns={[
                {
                  id: "date",
                  label: "Transaction date",
                  sortValue: (row) => new Date(row.timestamp).getTime(),
                  render: (row) => formatDate(row.timestamp),
                },
                {
                  id: "reference",
                  label: "Transaction reference",
                  sortValue: (row) => row.reference,
                  render: (row) => (
                    <span className="font-mono text-[10px]">
                      {row.reference}
                    </span>
                  ),
                },
                {
                  id: "account",
                  label: "Account reference",
                  sortValue: (row) => row.accountNumber,
                  render: (row) => (
                    <span className="font-mono text-[10px]">
                      {maskAccount(row.accountNumber)}
                    </span>
                  ),
                },
                {
                  id: "category",
                  label: "Account category",
                  sortValue: (row) => row.categoryLabel,
                  render: (row) => row.categoryLabel,
                },
                {
                  id: "channel",
                  label: "Channel",
                  sortValue: (row) => row.channelLabel,
                  render: (row) => row.channelLabel,
                },
                {
                  id: "type",
                  label: "Transaction type",
                  sortValue: (row) => row.type,
                  render: (row) => row.type,
                },
                {
                  id: "commission",
                  label: "Commission",
                  align: "right",
                  sortValue: (row) => row.commission.minor,
                  render: (row) => (
                    <span className="font-medium tabular-nums">
                      {formatCurrency(
                        row.commission.minor,
                        row.commission.currency,
                      )}
                    </span>
                  ),
                },
              ]}
              rows={filteredRecords}
              searchText={(row) =>
                [
                  row.reference,
                  row.accountNumber,
                  row.categoryLabel,
                  row.channelLabel,
                  row.type,
                ].join(" ")
              }
              filters={
                <>
                  <div className="space-y-1.5">
                    <Label htmlFor="commission-record-category">
                      Account category
                    </Label>
                    <Select
                      id="commission-record-category"
                      value={categoryFilter}
                      onChange={(event) =>
                        setCategoryFilter(
                          event.target.value as "all" | AccountCategoryId,
                        )
                      }
                    >
                      <option value="all">All categories</option>
                      {ACCOUNT_CATEGORIES.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.label}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="commission-record-channel">Channel</Label>
                    <Select
                      id="commission-record-channel"
                      value={channelFilter}
                      onChange={(event) =>
                        setChannelFilter(
                          event.target.value as
                            | "all"
                            | TransactionChannelId,
                        )
                      }
                    >
                      <option value="all">All channels</option>
                      {TRANSACTION_CHANNELS.map((channel) => (
                        <option key={channel.id} value={channel.id}>
                          {channel.label}
                        </option>
                      ))}
                    </Select>
                  </div>
                </>
              }
              detailTitle={(row) => row.reference}
              detailFields={(row) => [
                { label: "Transaction reference", value: row.reference },
                { label: "Account reference", value: maskAccount(row.accountNumber) },
                { label: "Customer", value: row.customerName },
                { label: "Account category", value: row.categoryLabel },
                { label: "Channel", value: row.channelLabel },
                { label: "Transaction type", value: row.type },
                { label: "Transaction date", value: formatDate(row.timestamp) },
                {
                  label: "Commission",
                  value: formatCurrency(
                    row.commission.minor,
                    row.commission.currency,
                  ),
                },
              ]}
              testId="commission-records"
              caption="Commission records are illustrative. No transaction value, revenue, fee or profit is shown as commission."
            />
          </section>

          <p className="text-[10px] leading-4 text-muted-foreground">
            Commission is shown as a distinct measure and is not transaction
            value, revenue, fees or profit. All figures use the existing
            illustrative prototype commission model; no production commission
            rate or calculation rule is implied.
          </p>
        </>
      ) : null}
    </div>
  );
}
