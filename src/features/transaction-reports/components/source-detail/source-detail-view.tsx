"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Download, RotateCcw, TriangleAlert } from "lucide-react";

import { PageHeader } from "@/components/shell/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { transactionReportsAdapter } from "@/features/transaction-reports/adapters";
import { StatusDistributionCard } from "@/features/transaction-reports/components/analytics/status-distribution";
import { TransactionTypeAnalysis } from "@/features/transaction-reports/components/analytics/transaction-type-analysis";
import { FailureAnalysis } from "@/features/transaction-reports/components/failure/failure-analysis";
import { MobileBankingServicesCard } from "@/features/transaction-reports/components/mobile-banking-services";
import { MobileServiceContribution } from "@/features/transaction-reports/components/source-detail/mobile-service-contribution";
import { SourceDetailFilters } from "@/features/transaction-reports/components/source-detail/source-detail-filters";
import { SourceDetailSkeleton } from "@/features/transaction-reports/components/source-detail/source-detail-skeleton";
import { SourceFinancialPerformance } from "@/features/transaction-reports/components/source-detail/source-financial-performance";
import { SourceSummaryMetrics } from "@/features/transaction-reports/components/source-detail/source-summary-metrics";
import { SourceTransactionsTable } from "@/features/transaction-reports/components/source-detail/source-transactions-table";
import { SourceTrendChart } from "@/features/transaction-reports/components/source-detail/source-trend-chart";
import { SourcePeriodComparison as SourceDetailPeriodComparison } from "@/features/transaction-reports/components/report-comparison/source-detail-period-comparison";
import {
  MOBILE_BANKING_SERVICES,
  getSourceConfig,
} from "@/features/transaction-reports/config/sources";
import { getSourceDetailConfig } from "@/features/transaction-reports/config/source-details";
import {
  aggregateFinancials,
  computeDailyActivity,
  computeDailyFailureActivity,
  computeFailureSummary,
  computeMobileServiceMetrics,
  computeOverview,
  computeStatusDistribution,
  computeTransactionTypeMetrics,
} from "@/features/transaction-reports/lib/analytics";
import { getComparisonPeriod } from "@/features/transaction-reports/lib/comparison";
import {
  aggregateFailureCodes,
  aggregateFailureReasons,
} from "@/features/transaction-reports/lib/failure";
import { downloadTransactionsCsv } from "@/features/transaction-reports/lib/export";
import {
  getDefaultTransactionFilters,
} from "@/features/transaction-reports/lib/format";
import {
  validateDateRange,
  type DateRangeInput,
} from "@/features/transaction-reports/lib/filters";
import type {
  TransactionFilters,
  TransactionReportData,
  TransactionServiceId,
  TransactionSourceId,
  TransactionStatus,
} from "@/features/transaction-reports/types";

export function SourceDetailView({
  sourceId,
  initialDateRange,
}: {
  sourceId: TransactionSourceId;
  initialDateRange?: DateRangeInput;
}) {
  const source = getSourceConfig(sourceId);
  const detailConfig = getSourceDetailConfig(sourceId);
  const [initialFilters] = useState<TransactionFilters>(() => {
    const defaults = getDefaultTransactionFilters();
    return {
      ...defaults,
      dateFrom: initialDateRange?.dateFrom ?? defaults.dateFrom,
      dateTo: initialDateRange?.dateTo ?? defaults.dateTo,
      source: sourceId,
    };
  });
  const [draftRange, setDraftRange] = useState({
    dateFrom: initialFilters.dateFrom,
    dateTo: initialFilters.dateTo,
  });
  const [activeFilters, setActiveFilters] =
    useState<TransactionFilters>(initialFilters);
  const [report, setReport] = useState<TransactionReportData | null>(null);
  const [previousReport, setPreviousReport] =
    useState<TransactionReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterError, setFilterError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [statusFilter, setStatusFilter] = useState<"all" | TransactionStatus>(
    "all",
  );
  const [serviceFilter, setServiceFilter] = useState<
    "all" | TransactionServiceId
  >("all");
  const [reasonFilter, setReasonFilter] = useState<string | null>(null);

  const comparisonPeriod = useMemo(
    () => getComparisonPeriod(activeFilters.dateFrom, activeFilters.dateTo),
    [activeFilters.dateFrom, activeFilters.dateTo],
  );
  const previousFilters = useMemo<TransactionFilters | null>(
    () =>
      comparisonPeriod
        ? {
            ...activeFilters,
            dateFrom: comparisonPeriod.previousFrom,
            dateTo: comparisonPeriod.previousTo,
          }
        : null,
    [activeFilters, comparisonPeriod],
  );

  useEffect(() => {
    let active = true;

    Promise.all([
      transactionReportsAdapter.getReport(activeFilters),
      previousFilters
        ? transactionReportsAdapter.getReport(previousFilters)
        : Promise.resolve(null),
    ])
      .then(([next, previous]) => {
        if (!active) return;
        setReport(next);
        setPreviousReport(previous);
        setError(null);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setReport(null);
        setPreviousReport(null);
        setError(
          `We couldn't load the ${source.label} report. The prototype reporting service is unavailable.`,
        );
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeFilters, previousFilters, reloadToken, source.label]);

  const transactions = useMemo(
    () => report?.transactions ?? [],
    [report],
  );
  const overview = useMemo(() => computeOverview(transactions), [transactions]);
  const financials = useMemo(
    () => aggregateFinancials(transactions),
    [transactions],
  );
  const hasFinancialData = [
    financials.revenue.count,
    financials.commissions.count,
    financials.fees.count,
    financials.providerCosts.count,
    financials.grossProfit.count,
  ].some((count) => count > 0);
  const statusDistribution = useMemo(
    () => computeStatusDistribution(transactions),
    [transactions],
  );
  const activity = useMemo(
    () =>
      computeDailyActivity(transactions, {
        dateFrom: activeFilters.dateFrom,
        dateTo: activeFilters.dateTo,
      }),
    [transactions, activeFilters.dateFrom, activeFilters.dateTo],
  );
  const mobileServices = useMemo(
    () => computeMobileServiceMetrics(transactions),
    [transactions],
  );
  const previousTransactions = useMemo(
    () => previousReport?.transactions ?? [],
    [previousReport],
  );
  const previousOverview = useMemo(
    () => (previousReport ? computeOverview(previousTransactions) : null),
    [previousReport, previousTransactions],
  );
  const previousFinancials = useMemo(
    () =>
      previousReport ? aggregateFinancials(previousTransactions) : null,
    [previousReport, previousTransactions],
  );
  const failureSummary = useMemo(
    () => computeFailureSummary(transactions),
    [transactions],
  );
  const previousFailureSummary = useMemo(
    () =>
      previousReport ? computeFailureSummary(previousTransactions) : null,
    [previousReport, previousTransactions],
  );
  const failureActivity = useMemo(
    () =>
      computeDailyFailureActivity(transactions, {
        dateFrom: activeFilters.dateFrom,
        dateTo: activeFilters.dateTo,
      }),
    [transactions, activeFilters.dateFrom, activeFilters.dateTo],
  );
  const failureReasons = useMemo(
    () => aggregateFailureReasons(transactions),
    [transactions],
  );
  const failureCodes = useMemo(
    () => aggregateFailureCodes(transactions),
    [transactions],
  );
  const failureTypes = useMemo(
    () => computeTransactionTypeMetrics(transactions),
    [transactions],
  );
  const mobileServiceOptions =
    detailConfig.breakdown === "mobile-services"
      ? MOBILE_BANKING_SERVICES
      : [];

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

  const backParams = new URLSearchParams();
  if (activeFilters.dateFrom) backParams.set("from", activeFilters.dateFrom);
  if (activeFilters.dateTo) backParams.set("to", activeFilters.dateTo);
  const backHref = `/reports/transactions${
    backParams.size > 0 ? `?${backParams.toString()}` : ""
  }`;

  function updateDraftRange(patch: { dateFrom?: string; dateTo?: string }) {
    setDraftRange((current) => ({ ...current, ...patch }));
    setFilterError(null);
  }

  function applyDates() {
    const validationError = validateDateRange(
      draftRange.dateFrom,
      draftRange.dateTo,
    );
    if (validationError) {
      setFilterError(validationError);
      return;
    }

    const next: TransactionFilters = {
      ...activeFilters,
      dateFrom: draftRange.dateFrom,
      dateTo: draftRange.dateTo,
      source: sourceId,
      status: "all",
      service: "all",
      reference: "",
      account: "",
    };

    setLoading(true);
    setError(null);
    setReport(null);
    setPreviousReport(null);
    setFilterError(null);
    setStatusFilter("all");
    setServiceFilter("all");
    setReasonFilter(null);
    setActiveFilters(next);
  }

  function resetDates() {
    const defaults = getDefaultTransactionFilters();
    setDraftRange({
      dateFrom: defaults.dateFrom,
      dateTo: defaults.dateTo,
    });
    setFilterError(null);
    setLoading(true);
    setError(null);
    setReport(null);
    setPreviousReport(null);
    setStatusFilter("all");
    setServiceFilter("all");
    setReasonFilter(null);
    setActiveFilters({
      ...defaults,
      source: sourceId,
    });
  }

  function retry() {
    setLoading(true);
    setError(null);
    setReport(null);
    setPreviousReport(null);
    setReloadToken((current) => current + 1);
  }

  function toggleStatusFilter(status: TransactionStatus) {
    setStatusFilter((current) => (current === status ? "all" : status));
  }

  function focusTransactions() {
    document
      .getElementById("source-transactions")
      ?.scrollIntoView({ block: "start" });
  }

  function inspectServiceFailures(serviceId: TransactionServiceId) {
    setServiceFilter(serviceId);
    setStatusFilter("failed");
    setReasonFilter(null);
    focusTransactions();
  }

  function inspectTypeFailures(typeId: string) {
    if (sourceId !== "mobile-banking") return;
    inspectServiceFailures(typeId as TransactionServiceId);
  }

  function viewFailedTransactions() {
    setServiceFilter("all");
    setStatusFilter("failed");
    setReasonFilter(null);
    focusTransactions();
  }

  function inspectFailureReason(reason: string) {
    setReasonFilter(reason);
    setStatusFilter("failed");
    focusTransactions();
  }

  return (
    <div className="space-y-6" data-testid="source-detail">
      <Link
        href={backHref}
        className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-[2px] focus-visible:ring-ring/20 focus-visible:outline-none"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        Back to Transaction Reports
      </Link>

      <PageHeader
        title={detailConfig.title}
        description={detailConfig.description}
        actions={
          <>
            <Badge variant="warning">Illustrative data</Badge>
            {source.serviceModel === "pending" ? (
              <Badge variant="outline">Pending discovery</Badge>
            ) : null}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => downloadTransactionsCsv(transactions)}
              disabled={loading || transactions.length === 0}
              data-testid="export-source-report"
            >
              <Download className="size-3.5" aria-hidden="true" />
              Export period
            </Button>
          </>
        }
      />

      <SourceDetailFilters
        dateFrom={draftRange.dateFrom}
        dateTo={draftRange.dateTo}
        onChange={updateDraftRange}
        onApply={applyDates}
        onReset={resetDates}
        loading={loading}
        error={filterError}
        sourceLabel={source.label}
      />

      {loading ? <SourceDetailSkeleton /> : null}

      {!loading && error ? (
        <Card className="max-w-2xl" role="alert">
          <CardHeader>
            <div className="flex items-center gap-2">
              <TriangleAlert
                className="size-4 text-destructive"
                aria-hidden="true"
              />
              <CardTitle>Unable to load this source report</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-[12px] leading-5 text-muted-foreground">
              {error}
            </p>
            <Button
              type="button"
              variant="secondary"
              className="mt-4"
              onClick={retry}
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {!loading && !error ? (
        <>
          <SourceSummaryMetrics overview={overview} financials={financials} />

          {comparisonPeriod ? (
            <SourceDetailPeriodComparison
              currentOverview={overview}
              previousOverview={previousOverview}
              currentFinancials={financials}
              previousFinancials={previousFinancials}
              period={comparisonPeriod}
            />
          ) : null}

          <section aria-labelledby="source-trends-heading" className="space-y-3">
            <div>
              <h2
                id="source-trends-heading"
                className="text-base font-semibold tracking-[-0.01em] text-foreground"
              >
                Trends and status
              </h2>
              <p className="mt-1 text-[12px] text-muted-foreground">
                Daily performance and the status mix for the selected period.
              </p>
            </div>
            <div className="grid gap-4 lg:grid-cols-3">
              <SourceTrendChart data={activity} sourceLabel={source.label} />
              <StatusDistributionCard
                distribution={statusDistribution}
                selectedStatus={statusFilter}
                onSelectStatus={toggleStatusFilter}
                variant="pie"
              />
            </div>
          </section>

          <TransactionTypeAnalysis
            metrics={failureTypes}
            sourceLabel={source.label}
          />

          {comparisonPeriod ? (
            <FailureAnalysis
              current={failureSummary}
              previous={previousFailureSummary}
              period={comparisonPeriod}
              activity={failureActivity}
              reasons={failureReasons}
              codes={failureCodes}
              types={failureTypes}
              onSelectType={
                sourceId === "mobile-banking"
                  ? inspectTypeFailures
                  : undefined
              }
              onSelectReason={inspectFailureReason}
              onViewFailed={viewFailedTransactions}
            />
          ) : null}

          {detailConfig.breakdown === "mobile-services" ? (
            <section
              aria-labelledby="source-breakdown-heading"
              className="space-y-3"
            >
              <div>
                <h2
                  id="source-breakdown-heading"
                  className="text-base font-semibold tracking-[-0.01em] text-foreground"
                >
                  Breakdown
                </h2>
                <p className="mt-1 text-[12px] text-muted-foreground">
                  Confirmed Mobile Banking services only. Select a service to
                  inspect its transactions.
                </p>
              </div>

              <div className="space-y-4">
                <MobileServiceContribution
                  metrics={mobileServices}
                  selectedService={serviceFilter}
                  onSelectService={(serviceId) => {
                    setServiceFilter(serviceId);
                    setStatusFilter("all");
                    setReasonFilter(null);
                  }}
                />
                <MobileBankingServicesCard
                  metrics={mobileServices}
                  selectedService={serviceFilter}
                  onSelectService={(serviceId) => {
                    setServiceFilter(serviceId);
                    setStatusFilter("all");
                    setReasonFilter(null);
                  }}
                />
              </div>
            </section>
          ) : null}

          {hasFinancialData ? (
            <SourceFinancialPerformance summary={financials} />
          ) : null}

          <section
            id="source-transactions"
            aria-labelledby="source-transactions-heading"
            className="scroll-mt-24 space-y-3"
          >
            <div>
              <h2
                id="source-transactions-heading"
                className="text-base font-semibold tracking-[-0.01em] text-foreground"
              >
                Transactions
              </h2>
              <p className="mt-1 text-[12px] text-muted-foreground">
                {source.label} records for the selected period. Use the table
                filters to search or narrow by status and service.
              </p>
            </div>
            <SourceTransactionsTable
              transactions={transactions}
              sourceId={sourceId}
              statusFilter={statusFilter}
              onStatusFilterChange={setStatusFilter}
              serviceFilter={serviceFilter}
              onServiceFilterChange={setServiceFilter}
              serviceOptions={mobileServiceOptions}
              failureReasonFilter={reasonFilter}
              onClearFailureReason={() => setReasonFilter(null)}
            />
          </section>
        </>
      ) : null}
    </div>
  );
}
