"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CircleAlert, Layers3, WalletCards } from "lucide-react";

import { PageHeader } from "@/components/shell/page-header";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { reportingAdapter } from "@/features/reporting/adapters";
import { TRANSACTION_CHANNELS } from "@/features/reporting/config/categories";
import { ReportingBarBreakdown } from "@/features/reporting/components/shared/bar-breakdown";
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
  computeAllChannelSummaries,
  computeFailureSummary,
  computeStatusDistribution,
  dailyTransactionSeries,
  filterTransactions,
} from "@/features/reporting/lib/analytics";
import {
  countComparison,
  currencyComparison,
  rateComparison,
} from "@/features/reporting/lib/comparison-metrics";
import {
  formatCurrency,
  formatCurrencyTotals,
  formatDateTime,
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

export function TransactionReportingOverviewView({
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
  const [channelFilter, setChannelFilter] = useState<"all" | TransactionChannelId>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | TransactionStatus>("all");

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
    const period = getComparisonPeriod(range.dateFrom, range.dateTo);
    const previousRange = period
      ? { dateFrom: period.previousFrom, dateTo: period.previousTo }
      : range;
    const current = filterTransactions(
      snapshot.transactions,
      range.dateFrom,
      range.dateTo,
    );
    const previous = filterTransactions(
      snapshot.transactions,
      previousRange.dateFrom,
      previousRange.dateTo,
    );
    const totals = current.reduce((accumulator, transaction) => {
      accumulator[transaction.amount.currency] =
        (accumulator[transaction.amount.currency] ?? 0) +
        transaction.amount.minor;
      return accumulator;
    }, {} as Record<string, number>);
    const previousTotals = previous.reduce((accumulator, transaction) => {
      accumulator[transaction.amount.currency] =
        (accumulator[transaction.amount.currency] ?? 0) +
        transaction.amount.minor;
      return accumulator;
    }, {} as Record<string, number>);
    const successful = current.filter(
      (transaction) => transaction.status === "successful",
    ).length;
    const previousSuccessful = previous.filter(
      (transaction) => transaction.status === "successful",
    ).length;
    const failed = current.filter(
      (transaction) => transaction.status === "failed",
    ).length;
    const previousFailed = previous.filter(
      (transaction) => transaction.status === "failed",
    ).length;
    const currentRate =
      current.length === 0 ? null : (successful / current.length) * 100;
    const previousRate =
      previous.length === 0 ? null : (previousSuccessful / previous.length) * 100;
    const summaries = computeAllChannelSummaries(
      snapshot.transactions,
      range.dateFrom,
      range.dateTo,
    );
    const comparisons: ComparisonMetric[] = [
      currencyComparison({
        id: "value",
        label: "Transaction value",
        current: totals,
        previous: previousTotals,
      }),
      countComparison({
        id: "volume",
        label: "Transaction volume",
        current: current.length,
        previous: previous.length,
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
        current: failed,
        previous: previousFailed,
        higherIsBetter: false,
      }),
    ];

    return {
      period,
      current,
      totals,
      successful,
      failed,
      comparisons,
      summaries,
      trend: dailyTransactionSeries(current, range.dateFrom, range.dateTo),
      status: computeStatusDistribution(current),
      failure: computeFailureSummary(current),
    };
  }, [snapshot, range]);

  const tableRows =
    data?.current.filter(
      (transaction) =>
        (channelFilter === "all" || transaction.channel === channelFilter) &&
        (statusFilter === "all" || transaction.status === statusFilter),
    ) ?? [];
  const channelValueItems =
    data?.summaries.map((channel) => ({
      id: channel.channel,
      label:
        TRANSACTION_CHANNELS.find((entry) => entry.id === channel.channel)
          ?.shortLabel ?? channel.channel,
      count: channel.count,
      totals: channel.totals,
    })) ?? [];
  const failureItems =
    data?.summaries.map((channel) => ({
      id: channel.channel,
      label:
        TRANSACTION_CHANNELS.find((entry) => entry.id === channel.channel)
          ?.shortLabel ?? channel.channel,
      count: channel.failed,
    })) ?? [];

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
      id: "channel",
      label: "Channel",
      sortValue: (row) => row.channel,
      render: (row) => <ChannelLabel channel={row.channel} short />,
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
          <span className="block text-[10px]">{row.customerName}</span>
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
  ];

  return (
    <div className="space-y-6" data-testid="reporting-transactions-overview">
      <Link
        href={`/reports?from=${range.dateFrom}&to=${range.dateTo}`}
        className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        Back to Reports dashboard
      </Link>
      <PageHeader
        title="Transactions"
        description="Cross-channel transaction reporting for Mobile, POS, API/BaaS, USSD and Teller. Illustrative prototype data."
        actions={
          <>
            <Badge variant="warning">Illustrative data</Badge>
            <Link
              href="/reports/transactions"
              className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground hover:text-foreground"
            >
              Existing source report
              <ArrowRight className="size-3" aria-hidden="true" />
            </Link>
          </>
        }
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
            <CardTitle>Unable to load transaction reporting</CardTitle>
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
              value={data.current.length.toLocaleString("en-GB")}
              support="Selected period activity"
              icon={Layers3}
              testId="transactions-metric-volume"
            />
            <ReportingMetricCard
              title="Transaction value"
              value={formatCurrencyTotals(data.totals)}
              support="Processed amount; not revenue"
              icon={WalletCards}
              testId="transactions-metric-value"
            />
            <ReportingMetricCard
              title="Successful"
              value={data.successful.toLocaleString("en-GB")}
              support={`${
                data.current.length === 0
                  ? "—"
                  : `${((data.successful / data.current.length) * 100).toFixed(1)}%`
              } of transactions`}
              icon={Layers3}
              testId="transactions-metric-successful"
            />
            <ReportingMetricCard
              title="Failed"
              value={data.failed.toLocaleString("en-GB")}
              support="Failed status only"
              icon={CircleAlert}
              testId="transactions-metric-failed"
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
                description="All-channel volume and value."
                testId="transactions-trend"
              />
            </div>
            <ReportingStatusBreakdown
              distribution={data.status}
              description="All channels share the prototype's normalised status model."
              testId="transactions-status"
              variant="pie"
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <ReportingBarBreakdown
              title="Transaction value by channel"
              description="Processed amount by channel; no currency conversion."
              items={channelValueItems}
              mode="value"
              testId="transactions-channel-value"
              hrefForItem={(item) =>
                `/reports/transactions/channels/${item.id}?from=${range.dateFrom}&to=${range.dateTo}`
              }
            />
            <ReportingBarBreakdown
              title="Failures by channel"
              description="Failed count by channel; open a channel to investigate."
              items={failureItems}
              testId="transactions-channel-failures"
              hrefForItem={(item) =>
                `/reports/transactions/channels/${item.id}?from=${range.dateFrom}&to=${range.dateTo}&status=failed#failure-analysis`
              }
              accent="primary"
            />
          </div>

          <ReportingRecordsTable
            title="Transaction records"
            description="All channel records for the selected period."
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
                  <Label htmlFor="overview-channel-filter">Channel</Label>
                  <Select
                    id="overview-channel-filter"
                    value={channelFilter}
                    onChange={(event) =>
                      setChannelFilter(
                        event.target.value as "all" | TransactionChannelId,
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
                <div className="space-y-1.5">
                  <Label htmlFor="overview-status-filter">Status</Label>
                  <Select
                    id="overview-status-filter"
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
              </>
            }
            detailTitle={(row) => row.reference}
            detailFields={(row) => [
              { label: "Reference", value: row.reference },
              { label: "Internal ID", value: row.id },
              { label: "Date and time", value: formatDateTime(row.timestamp) },
              { label: "Channel", value: row.channel },
              { label: "Type / service", value: row.type },
              { label: "Customer", value: row.customerName },
              { label: "Account", value: maskAccount(row.accountNumber) },
              {
                label: "Amount",
                value: formatCurrency(row.amount.minor, row.amount.currency),
              },
              { label: "Status", value: row.status },
            ]}
            testId="transactions-records"
          />
        </>
      ) : null}
    </div>
  );
}
