"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BadgeCheck, CircleAlert, Layers3, WalletCards } from "lucide-react";

import { PageHeader } from "@/components/shell/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { reportingAdapter } from "@/features/reporting/adapters";
import {
  MOBILE_SERVICES,
  TELLER_OPERATIONS,
  getChannelConfig,
} from "@/features/reporting/config/categories";
import { ReportingFailureAnalysis } from "@/features/reporting/components/detail/failure-analysis";
import { ChannelLabel } from "@/features/reporting/components/shared/channel-label";
import {
  ReportingComparisonSection,
  type ComparisonMetric,
} from "@/features/reporting/components/shared/comparison-section";
import { ReportingDateFilter } from "@/features/reporting/components/shared/date-filter";
import { ReportingDetailSkeleton } from "@/features/reporting/components/shared/detail-skeleton";
import { ReportingMetricCard } from "@/features/reporting/components/shared/metric-card";
import {
  ReportingRecordsTable,
  type ReportingTableColumn,
} from "@/features/reporting/components/shared/records-table";
import { ReportingStatusBadge } from "@/features/reporting/components/shared/status-badge";
import { ReportingStatusBreakdown } from "@/features/reporting/components/shared/status-breakdown";
import { ReportingTrendChart } from "@/features/reporting/components/shared/trend-chart";
import {
  computeChannelSummary,
  computeFailureSummary,
  computeStatusDistribution,
  dailyFailureSeries,
  dailyTransactionSeries,
  failureByType,
  filterTransactions,
} from "@/features/reporting/lib/analytics";
import {
  countComparison,
  currencyComparison,
  rateComparison,
} from "@/features/reporting/lib/comparison-metrics";
import {
  formatCurrency,
  formatDateTime,
  formatPercent,
  getDefaultReportingRange,
  maskAccount,
} from "@/features/reporting/lib/format";
import { getComparisonPeriod } from "@/features/reporting/lib/period";
import type {
  ChannelTransaction,
  ReportingSnapshot,
  TransactionChannelId,
  TransactionStatus,
} from "@/features/reporting/types";

export function TransactionChannelView({
  channel,
  initialRange,
  initialStatus = "all",
  initialType = "all",
}: {
  channel: TransactionChannelId;
  initialRange?: { dateFrom?: string; dateTo?: string };
  initialStatus?: "all" | TransactionStatus;
  initialType?: string;
}) {
  const config = getChannelConfig(channel);
  const defaults = getDefaultReportingRange();
  const [range, setRange] = useState({
    dateFrom: initialRange?.dateFrom ?? defaults.dateFrom,
    dateTo: initialRange?.dateTo ?? defaults.dateTo,
  });
  const [snapshot, setSnapshot] = useState<ReportingSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<"all" | TransactionStatus>(initialStatus);
  const [typeFilter, setTypeFilter] = useState<string>(initialType);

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

  useEffect(() => {
    if (loading || typeof window === "undefined") return;
    if (window.location.hash !== "#failure-analysis") return;
    const frame = window.requestAnimationFrame(() => {
      document
        .getElementById("failure-analysis")
        ?.scrollIntoView({ block: "start" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [loading]);

  const data = useMemo(() => {
    if (!snapshot) return null;
    const period = getComparisonPeriod(range.dateFrom, range.dateTo);
    const previousRange = period
      ? { dateFrom: period.previousFrom, dateTo: period.previousTo }
      : range;
    const current = filterTransactions(
      snapshot.transactions,
      range.dateFrom,
      range.dateTo,
      channel,
    );
    const previous = filterTransactions(
      snapshot.transactions,
      previousRange.dateFrom,
      previousRange.dateTo,
      channel,
    );
    const summary = computeChannelSummary(current, channel);
    const previousSummary = computeChannelSummary(previous, channel);
    const failure = computeFailureSummary(current);
    const previousFailure = computeFailureSummary(previous);
    const currentRate = summary.successRate * 100;
    const previousRate = previousSummary.successRate * 100;
    const comparisons: ComparisonMetric[] = [
      currencyComparison({
        id: "value",
        label: "Transaction value",
        current: summary.totals,
        previous: previousSummary.totals,
      }),
      countComparison({
        id: "volume",
        label: "Transaction volume",
        current: summary.count,
        previous: previousSummary.count,
      }),
      rateComparison({
        id: "success",
        label: "Success rate",
        currentRate,
        previousRate,
      }),
      countComparison({
        id: "failed",
        label: "Failed transactions",
        current: summary.failed,
        previous: previousSummary.failed,
        higherIsBetter: false,
      }),
    ];

    return {
      period,
      current,
      summary,
      previousSummary,
      failure,
      previousFailure,
      comparisons,
      trend: dailyTransactionSeries(current, range.dateFrom, range.dateTo),
      status: computeStatusDistribution(current),
      failureDaily: dailyFailureSeries(current, range.dateFrom, range.dateTo),
      failureTypes: failureByType(current, channel),
    };
  }, [snapshot, range, channel]);

  const typeOptions =
    channel === "mobile"
      ? MOBILE_SERVICES
      : channel === "teller"
        ? TELLER_OPERATIONS
        : null;

  const tableRows =
    data?.current.filter(
      (transaction) =>
        (statusFilter === "all" || transaction.status === statusFilter) &&
        (typeFilter === "all" || transaction.typeId === typeFilter),
    ) ?? [];

  const columns: Array<ReportingTableColumn<ChannelTransaction>> = [
    {
      id: "reference",
      label: "Reference",
      sortValue: (row) => row.reference,
      render: (row) => (
        <span className="font-mono text-[10px]">{row.reference}</span>
      ),
    },
    {
      id: "date",
      label: "Date and time",
      sortValue: (row) => new Date(row.timestamp).getTime(),
      render: (row) => (
        <span className="whitespace-nowrap text-[10px]">
          {formatDateTime(row.timestamp)}
        </span>
      ),
    },
    {
      id: "type",
      label: "Type / service",
      sortValue: (row) => row.type,
      render: (row) => <span className="text-[10px]">{row.type}</span>,
    },
    {
      id: "customer",
      label: "Customer / account",
      render: (row) => (
        <span>
          <span className="block text-[10px] text-foreground">
            {row.customerName}
          </span>
          <span className="mt-0.5 block font-mono text-[9px] text-muted-foreground">
            {maskAccount(row.accountNumber)}
          </span>
        </span>
      ),
    },
    {
      id: "amount",
      label: "Amount",
      align: "right",
      sortValue: (row) => row.amount.minor,
      render: (row) => (
        <span className="whitespace-nowrap text-[10px] font-medium">
          {formatCurrency(row.amount.minor, row.amount.currency)}
        </span>
      ),
    },
    {
      id: "status",
      label: "Status",
      sortValue: (row) => row.status,
      render: (row) => <ReportingStatusBadge status={row.status} />,
    },
    {
      id: "channel",
      label: "Channel",
      render: () => <ChannelLabel channel={channel} short />,
    },
  ];

  function selectFailureType(typeId: string) {
    setTypeFilter(typeId);
    setStatusFilter("failed");
    document
      .getElementById("channel-records")
      ?.scrollIntoView({ block: "start" });
  }

  return (
    <div className="space-y-6" data-testid="reporting-channel-detail">
      <Link
        href={`/reports/transactions/overview?from=${range.dateFrom}&to=${range.dateTo}`}
        className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        Back to Transactions overview
      </Link>
      <PageHeader
        title={config.label}
        description={`${config.description} Illustrative prototype data; channel categories and statuses require QA confirmation.`}
        actions={<Badge variant="warning">Illustrative data</Badge>}
      />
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
            <CardTitle>Unable to load channel report</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-[12px] text-muted-foreground">{error}</p>
          </CardContent>
        </Card>
      ) : null}

      {!loading && !error && data && data.period ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <ReportingMetricCard
              title="Total transactions"
              value={data.summary.count.toLocaleString("en-GB")}
              support="Selected period activity"
              icon={Layers3}
              testId="channel-metric-volume"
            />
            <ReportingMetricCard
              title="Transaction value"
              value={formatCurrencyTotalsSafe(data.summary.totals)}
              support="Processed amount; not revenue"
              icon={WalletCards}
              testId="channel-metric-value"
            />
            <ReportingMetricCard
              title="Success rate"
              value={
                data.summary.count === 0
                  ? "—"
                  : `${(data.summary.successRate * 100).toFixed(1)}%`
              }
              support="Successful ÷ all channel transactions"
              icon={BadgeCheck}
              testId="channel-metric-success"
            />
            <ReportingMetricCard
              title="Failed transactions"
              value={data.summary.failed.toLocaleString("en-GB")}
              support={`${formatPercent(
                data.summary.failed,
                data.summary.count,
              )} of channel transactions`}
              icon={CircleAlert}
              testId="channel-metric-failed"
            />
          </div>

          <ReportingComparisonSection
            metrics={data.comparisons}
            period={data.period}
          />

          <div className="grid gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <ReportingTrendChart
                data={data.trend}
                title="Transaction trends"
                description={`${config.label} volume and value over the selected period.`}
                testId="channel-trend"
              />
            </div>
            <ReportingStatusBreakdown
              distribution={data.status}
              testId="channel-status"
              variant="pie"
            />
          </div>

          <ReportingFailureAnalysis
            current={data.failure}
            previous={data.previousFailure}
            period={data.period}
            daily={data.failureDaily}
            types={data.failureTypes}
            onSelectType={selectFailureType}
          />

          <div id="channel-records" className="scroll-mt-24">
            <ReportingRecordsTable
              title="Transaction records"
              description={`${config.label} records for the selected period.`}
              columns={columns}
              rows={tableRows}
              searchText={(row) =>
                [
                  row.reference,
                  row.id,
                  row.type,
                  row.customerName,
                  row.customerId,
                  row.accountNumber,
                ].join(" ")
              }
              searchPlaceholder="Reference, customer or account"
              filters={
                <>
                  <div className="space-y-1.5">
                    <Label htmlFor="channel-status-filter">Status</Label>
                    <Select
                      id="channel-status-filter"
                      value={statusFilter}
                      onChange={(event) =>
                        setStatusFilter(
                          event.target.value as "all" | TransactionStatus,
                        )
                      }
                    >
                      <option value="all">All statuses</option>
                      <option value="successful">Successful</option>
                      <option value="pending">Pending</option>
                      <option value="failed">Failed</option>
                    </Select>
                  </div>
                  {typeOptions ? (
                    <div className="space-y-1.5">
                      <Label htmlFor="channel-type-filter">Type / service</Label>
                      <Select
                        id="channel-type-filter"
                        value={typeFilter}
                        onChange={(event) => setTypeFilter(event.target.value)}
                      >
                        <option value="all">All types</option>
                        {typeOptions.map((option) => (
                          <option key={option.id} value={option.id}>
                            {option.label}
                          </option>
                        ))}
                      </Select>
                    </div>
                  ) : null}
                  <div className="flex items-end">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setStatusFilter("all");
                        setTypeFilter("all");
                      }}
                    >
                      Clear filters
                    </Button>
                  </div>
                </>
              }
              detailTitle={(row) => row.reference}
              detailFields={(row) => [
                { label: "Reference", value: row.reference },
                { label: "Internal ID", value: row.id },
                { label: "Date and time", value: formatDateTime(row.timestamp) },
                { label: "Channel", value: config.label },
                { label: "Type / service", value: row.type },
                { label: "Customer", value: row.customerName },
                { label: "Account", value: maskAccount(row.accountNumber) },
                {
                  label: "Amount",
                  value: formatCurrency(row.amount.minor, row.amount.currency),
                },
                { label: "Status", value: row.status },
              ]}
              testId="channel-records"
              caption="Read-only channel records. No retry, reversal or refund actions are available."
            />
          </div>
        </>
      ) : null}
    </div>
  );
}

function formatCurrencyTotalsSafe(totals: Record<string, number>) {
  const entries = Object.entries(totals).filter(([, value]) => value !== 0);
  if (entries.length === 0) return "—";
  return entries
    .map(([currency, minor]) => formatCurrency(minor, currency))
    .join(" · ");
}
