"use client";

import { useEffect, useMemo, useState } from "react";
import { FilterX, RotateCcw, TriangleAlert } from "lucide-react";

import { PageHeader } from "@/components/shell/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ReportsSectionTabs } from "@/features/reporting/components/shared/reports-section-tabs";
import { transactionReportsAdapter } from "@/features/transaction-reports/adapters";
import {
  DisputeResolutionAnalysis,
  DisputeResolutionTrendCard,
} from "@/features/transaction-reports/components/analytics/dispute-resolution-analysis";
import { HourlyActivityCard } from "@/features/transaction-reports/components/analytics/hourly-activity";
import { StatusDistributionCard } from "@/features/transaction-reports/components/analytics/status-distribution";
import { TransactionTrendsBarChart } from "@/features/transaction-reports/components/analytics/transaction-trends-bar-chart";
import { FinancialSummaryCard } from "@/features/transaction-reports/components/financial-summary";
import { ReportFilters } from "@/features/transaction-reports/components/report-filters";
import { TransactionReportSkeleton } from "@/features/transaction-reports/components/report-skeleton";
import { FailureSummary } from "@/features/transaction-reports/components/report-comparison/failure-summary";
import { SourcePeriodComparison } from "@/features/transaction-reports/components/report-comparison/source-period-comparison";
import { SourceReportWidgets } from "@/features/transaction-reports/components/source-report-widgets";
import { TransactionOverview } from "@/features/transaction-reports/components/transaction-overview";
import {
  getServiceConfig,
  getSourceConfig,
} from "@/features/transaction-reports/config/sources";
import {
  aggregateFinancials,
  computeDailySourceActivity,
  computeDisputeResolution,
  computeFinancialBreakdowns,
  computeHourlyActivity,
  computeOverview,
  computeSourceMetrics,
  computeStatusDistribution,
} from "@/features/transaction-reports/lib/analytics";
import {
  getDefaultTransactionFilters,
} from "@/features/transaction-reports/lib/format";
import { validateDateRange } from "@/features/transaction-reports/lib/filters";
import type { DateRangeInput } from "@/features/transaction-reports/lib/filters";
import { getComparisonPeriod } from "@/features/transaction-reports/lib/comparison";
import type {
  TransactionFilters,
  TransactionReportData,
} from "@/features/transaction-reports/types";

function validateFilters(filters: TransactionFilters) {
  return validateDateRange(filters.dateFrom, filters.dateTo);
}

export function TransactionReportsView({
  initialDateRange,
}: {
  initialDateRange?: DateRangeInput;
}) {
  const [initialFilters] = useState<TransactionFilters>(() => {
    const defaults = getDefaultTransactionFilters();
    return {
      ...defaults,
      dateFrom: initialDateRange?.dateFrom ?? defaults.dateFrom,
      dateTo: initialDateRange?.dateTo ?? defaults.dateTo,
    };
  });
  const [draftFilters, setDraftFilters] =
    useState<TransactionFilters>(initialFilters);
  const [activeFilters, setActiveFilters] =
    useState<TransactionFilters>(initialFilters);
  const [report, setReport] = useState<TransactionReportData | null>(null);
  const [previousReport, setPreviousReport] =
    useState<TransactionReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterError, setFilterError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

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
          "We couldn't load transaction reports. The prototype reporting service is unavailable.",
        );
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeFilters, previousFilters, reloadToken]);

  const transactions = useMemo(
    () => report?.transactions ?? [],
    [report],
  );
  const overview = useMemo(() => computeOverview(transactions), [transactions]);
  const sourceMetrics = useMemo(
    () => computeSourceMetrics(transactions),
    [transactions],
  );
  const statusDistribution = useMemo(
    () => computeStatusDistribution(transactions),
    [transactions],
  );
  const sourceActivity = useMemo(
    () =>
      computeDailySourceActivity(transactions, {
        dateFrom: activeFilters.dateFrom,
        dateTo: activeFilters.dateTo,
      }),
    [transactions, activeFilters.dateFrom, activeFilters.dateTo],
  );
  const hourlyActivity = useMemo(
    () => computeHourlyActivity(transactions),
    [transactions],
  );
  const financialSummary = useMemo(
    () => aggregateFinancials(transactions),
    [transactions],
  );
  const financialBreakdowns = useMemo(
    () => computeFinancialBreakdowns(transactions),
    [transactions],
  );
  const disputeResolution = useMemo(
    () =>
      computeDisputeResolution(
        transactions,
        activeFilters.dateFrom,
        activeFilters.dateTo,
      ),
    [transactions, activeFilters.dateFrom, activeFilters.dateTo],
  );
  const previousTransactions = useMemo(
    () => previousReport?.transactions ?? [],
    [previousReport],
  );
  const previousSourceMetrics = useMemo(
    () => computeSourceMetrics(previousTransactions),
    [previousTransactions],
  );

  function updateFilter(patch: Partial<TransactionFilters>) {
    setDraftFilters((current) => ({ ...current, ...patch }));
    setFilterError(null);
  }

  function requestReport(filters: TransactionFilters) {
    setLoading(true);
    setError(null);
    setReport(null);
    setPreviousReport(null);
    setActiveFilters(filters);
  }

  function applyFilters() {
    const validationError = validateFilters(draftFilters);
    if (validationError) {
      setFilterError(validationError);
      return;
    }

    const next = {
      ...draftFilters,
      reference: draftFilters.reference.trim(),
      account: draftFilters.account.trim(),
    };

    setDraftFilters(next);
    setFilterError(null);
    requestReport(next);
  }

  function resetFilters() {
    const defaults = getDefaultTransactionFilters();
    setDraftFilters(defaults);
    setFilterError(null);
    requestReport(defaults);
  }

  function clearSourceScope() {
    const next: TransactionFilters = {
      ...draftFilters,
      source: "all",
      service: "all",
    };

    setDraftFilters(next);
    setFilterError(null);
    requestReport(next);
  }

  function retry() {
    setLoading(true);
    setError(null);
    setReport(null);
    setPreviousReport(null);
    setReloadToken((current) => current + 1);
  }

  const scoped = activeFilters.source !== "all" || activeFilters.service !== "all";
  const scopeLabel =
    activeFilters.source === "all"
      ? "All sources"
      : getSourceConfig(activeFilters.source).label;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Transaction Reports"
        description="Consolidated transaction monitoring and financial analytics across BAAS, Mobile Banking, POS and Physical Bank. Illustrative data for review; access rules remain pending QA validation."
        actions={<Badge variant="warning">Illustrative data</Badge>}
      />

      <ReportsSectionTabs activeTab="transactions" />

      <ReportFilters
        filters={draftFilters}
        onChange={updateFilter}
        onApply={applyFilters}
        onReset={resetFilters}
        loading={loading}
        error={filterError}
      />

      {scoped ? (
        <div
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-sunken px-4 py-2.5"
          data-testid="source-scope"
        >
          <p className="text-[11px] text-muted-foreground">
            Source drill-down:{" "}
            <span className="font-medium text-foreground">{scopeLabel}</span>
            {activeFilters.service !== "all" ? (
              <>
                {" · "}
                <span className="font-medium text-foreground">
                  {getServiceConfig(activeFilters.service).label}
                </span>
              </>
            ) : null}
          </p>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={clearSourceScope}
          >
            <FilterX className="size-3.5" aria-hidden="true" />
            Clear source scope
          </Button>
        </div>
      ) : null}

      {loading ? <TransactionReportSkeleton /> : null}

      {!loading && error ? (
        <Card className="max-w-2xl" role="alert">
          <CardHeader>
            <div className="flex items-center gap-2">
              <TriangleAlert
                className="size-4 text-destructive"
                aria-hidden="true"
              />
              <CardTitle>Unable to load transaction reports</CardTitle>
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
          <TransactionOverview overview={overview} />

          <SourceReportWidgets
            metrics={sourceMetrics}
            dateFrom={activeFilters.dateFrom}
            dateTo={activeFilters.dateTo}
          />

          <TransactionTrendsBarChart data={sourceActivity} />

          <HourlyActivityCard data={hourlyActivity} sourceLabel={scopeLabel} />

          <DisputeResolutionAnalysis
            summary={disputeResolution}
            dateFrom={activeFilters.dateFrom}
            dateTo={activeFilters.dateTo}
          />

          <div className="grid gap-4 xl:grid-cols-[minmax(0,1.85fr)_minmax(0,1fr)] xl:items-stretch">
            <DisputeResolutionTrendCard summary={disputeResolution} />
            <StatusDistributionCard
              distribution={statusDistribution}
              variant="pie"
              layout="vertical"
              className="h-full"
              statusChannelBreakdown={{
                successful: sourceMetrics.map((metric) => ({
                  label: getSourceConfig(metric.sourceId).label,
                  count: metric.successful,
                })),
                pending: sourceMetrics.map((metric) => ({
                  label: getSourceConfig(metric.sourceId).label,
                  count: metric.pending,
                })),
                failed: sourceMetrics.map((metric) => ({
                  label: getSourceConfig(metric.sourceId).label,
                  count: metric.failed,
                })),
              }}
            />
          </div>

          {comparisonPeriod ? (
            <SourcePeriodComparison
              currentMetrics={sourceMetrics}
              previousMetrics={previousSourceMetrics}
              period={comparisonPeriod}
              dateFrom={activeFilters.dateFrom}
              dateTo={activeFilters.dateTo}
            />
          ) : null}

          <FailureSummary
            metrics={sourceMetrics}
            dateFrom={activeFilters.dateFrom}
            dateTo={activeFilters.dateTo}
          />

          <FinancialSummaryCard
            summary={financialSummary}
            breakdowns={financialBreakdowns}
          />

        </>
      ) : null}
    </div>
  );
}
