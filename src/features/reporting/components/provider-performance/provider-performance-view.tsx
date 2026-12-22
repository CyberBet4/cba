"use client";

import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  Activity,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  HeartPulse,
  ListChecks,
  RefreshCw,
  Search,
  XCircle,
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { InteractiveBarChart } from "@/components/charts/interactive-bar-chart";
import { InteractivePieChart } from "@/components/charts/interactive-pie-chart";
import {
  PROVIDER_CATEGORY_LABELS,
  PROVIDER_CATEGORY_OPTIONS,
  PROVIDER_HEALTH_COLORS,
  PROVIDER_HEALTH_LABELS,
  PROVIDER_HEALTH_OPTIONS,
  PROVIDER_HEALTH_ORDER,
  PROVIDER_PERIOD_OPTIONS,
  PROVIDER_REFRESH_OPTIONS,
} from "@/features/reporting/config/providers";
import { createProviderPerformanceSnapshot } from "@/features/reporting/adapters/mock-provider-performance";
import { FailureDetailDrawer } from "@/features/reporting/components/provider-performance/failure-detail-drawer";
import { ProviderDetailDrawer } from "@/features/reporting/components/provider-performance/provider-detail-drawer";
import { RateValue } from "@/features/reporting/components/provider-performance/rate-value";
import { ProviderHealthBadge } from "@/features/reporting/components/provider-performance/provider-health-badge";
import { ReportingDetailSkeleton } from "@/features/reporting/components/shared/detail-skeleton";
import { ReportsSectionTabs } from "@/features/reporting/components/shared/reports-section-tabs";
import {
  evaluateProviderRate,
  rateTooltipTone,
} from "@/features/reporting/lib/provider-rates";
import {
  buildProviderPerformanceRows,
  computeProviderFailureAnalysisRows,
  filterProviderRows,
  formatProviderCount,
  formatProviderLastActivity,
  formatProviderPercent,
  formatProviderRefreshTimestamp,
  formatProviderResponseTime,
  getProviderPeriodWindow,
  summarizeProviderRows,
  toDateTimeLocalValue,
  type ProviderPerformanceRow,
  type ProviderPeriodWindow,
} from "@/features/reporting/lib/provider-performance";
import type {
  ProviderHealthStatus,
  ProviderPerformanceSnapshot,
  ProviderRefreshFrequency,
  ProviderReportingPeriod,
  ProviderServiceCategory,
} from "@/features/reporting/types";
import { cn } from "@/lib/utils";

const TABLE_PAGE_SIZE = 10;
const FAILURE_PAGE_SIZE = 8;
const CHART_PROVIDER_LIMIT = 6;

const HEALTH_SORT_ORDER: Record<ProviderHealthStatus, number> = {
  unavailable: 0,
  degraded: 1,
  "no-data": 2,
  healthy: 3,
};

const HEALTH_STATUS_RANK: Record<ProviderHealthStatus, number> = {
  healthy: 0,
  degraded: 1,
  unavailable: 2,
  "no-data": 3,
};

type HealthSortKey = "status" | "successRate";

interface HealthSortState {
  key: HealthSortKey;
  direction: "asc" | "desc";
}

type ProviderSortKey =
  | "provider"
  | "category"
  | "status"
  | "totalRequests"
  | "successful"
  | "failed"
  | "successRate"
  | "avgResponseTime"
  | "lastActivity";

interface ProviderSortState {
  key: ProviderSortKey;
  direction: "asc" | "desc";
}

const PROVIDER_TABLE_COLUMNS: Array<{
  key: ProviderSortKey;
  label: string;
  align?: "right";
}> = [
  { key: "provider", label: "Provider" },
  { key: "category", label: "Service Category" },
  { key: "status", label: "Status" },
  { key: "totalRequests", label: "Total Requests", align: "right" },
  { key: "successful", label: "Successful", align: "right" },
  { key: "failed", label: "Failed", align: "right" },
  { key: "successRate", label: "Success Rate", align: "right" },
  { key: "avgResponseTime", label: "Avg. Response Time", align: "right" },
  { key: "lastActivity", label: "Last Activity" },
];

function defaultSortDirection(key: ProviderSortKey): "asc" | "desc" {
  if (
    key === "totalRequests" ||
    key === "successful" ||
    key === "failed" ||
    key === "successRate" ||
    key === "lastActivity"
  ) {
    return "desc";
  }
  return "asc";
}

function providerSortValue(row: ProviderPerformanceRow, key: ProviderSortKey) {
  const metrics = row.metrics;
  if (key === "provider") return row.provider.name;
  if (key === "category") return PROVIDER_CATEGORY_LABELS[row.provider.category];
  if (key === "status") return HEALTH_SORT_ORDER[row.health];
  if (key === "totalRequests") return metrics.totalRequests;
  if (key === "successful") return metrics.successful;
  if (key === "failed") return metrics.failed;
  if (key === "successRate") return metrics.successRatePct ?? -1;
  if (key === "avgResponseTime") return metrics.avgResponseTimeMs ?? -1;
  return metrics.lastActivityAt
    ? new Date(metrics.lastActivityAt).getTime()
    : 0;
}

function ProviderKpiCard({
  label,
  value,
  icon: Icon,
  testId,
  hint,
  dataValue,
}: {
  label: string;
  value: ReactNode;
  icon: typeof Activity;
  testId: string;
  hint?: ReactNode;
  dataValue?: string | number;
}) {
  return (
    <Card className="h-full" data-testid={testId} data-value={dataValue}>
      <CardContent className="p-3.5">
        <div className="flex items-start justify-between gap-2">
          <p className="text-[9px] font-medium tracking-[0.08em] text-muted-foreground uppercase">
            {label}
          </p>
          <span className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-muted/40 text-muted-foreground">
            <Icon className="size-3.5" aria-hidden="true" />
          </span>
        </div>
        <p className="mt-1.5 text-lg font-semibold tracking-[-0.02em] tabular-nums text-foreground">
          {value}
        </p>
        {hint ? (
          <p className="mt-0.5 text-[10px] text-muted-foreground">{hint}</p>
        ) : null}
      </CardContent>
    </Card>
  );
}

function ProviderChartCard({
  title,
  testId,
  action,
  children,
}: {
  title: string;
  testId: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card data-testid={`${testId}-card`}>
      <CardHeader className="pb-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-[12px]">{title}</CardTitle>
          {action ?? null}
        </div>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function WidgetPeriodSelect({
  title,
  testId,
  value,
  onChange,
}: {
  title: string;
  testId: string;
  value: ProviderReportingPeriod;
  onChange: (value: ProviderReportingPeriod) => void;
}) {
  return (
    <Select
      aria-label={`${title} reporting period`}
      data-testid={testId}
      value={value}
      onChange={(event) =>
        onChange(event.target.value as ProviderReportingPeriod)
      }
      className="h-8 w-[150px] text-[10px]"
    >
      {PROVIDER_PERIOD_OPTIONS.map((option) => (
        <option key={option.id} value={option.id}>
          {option.label}
        </option>
      ))}
    </Select>
  );
}

export function ProviderPerformanceView() {
  const [snapshot, setSnapshot] = useState<ProviderPerformanceSnapshot | null>(
    null,
  );
  const [lastRefreshedAt, setLastRefreshedAt] = useState<string | null>(null);
  const [period, setPeriod] = useState<ProviderReportingPeriod>("24h");
  const [refreshFrequency, setRefreshFrequency] =
    useState<ProviderRefreshFrequency>("30m");
  const [category, setCategory] = useState<
    "all" | ProviderServiceCategory
  >("all");
  const [statusFilter, setStatusFilter] = useState<
    "all" | ProviderHealthStatus
  >("all");
  const [search, setSearch] = useState("");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [selectedProviderId, setSelectedProviderId] = useState<string | null>(
    null,
  );
  const [selectedFailureId, setSelectedFailureId] = useState<string | null>(
    null,
  );
  const [page, setPage] = useState(1);
  const [failurePage, setFailurePage] = useState(1);
  const [sort, setSort] = useState<ProviderSortState>({
    key: "status",
    direction: "asc",
  });
  const [healthSort, setHealthSort] = useState<HealthSortState>({
    key: "status",
    direction: "asc",
  });

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      const now = new Date();
      const next = createProviderPerformanceSnapshot(now.getTime());
      setSnapshot(next);
      setLastRefreshedAt(now.toISOString());
      setCustomFrom(
        toDateTimeLocalValue(new Date(now.getTime() - 6 * 60 * 60 * 1000)),
      );
      setCustomTo(toDateTimeLocalValue(now));
    });
    return () => {
      active = false;
    };
  }, []);

  function refreshProviderData() {
    const now = new Date();
    setSnapshot(createProviderPerformanceSnapshot(now.getTime()));
    setLastRefreshedAt(now.toISOString());
    setPage(1);
    setFailurePage(1);
    setSelectedFailureId(null);
  }

  function changePeriod(next: ProviderReportingPeriod) {
    setPeriod(next);
    setPage(1);
    setFailurePage(1);
    setSelectedFailureId(null);
  }

  function changeCategory(next: "all" | ProviderServiceCategory) {
    setCategory(next);
    setPage(1);
    setFailurePage(1);
    setSelectedProviderId(null);
    setSelectedFailureId(null);
  }

  function changeStatus(next: "all" | ProviderHealthStatus) {
    setStatusFilter(next);
    setPage(1);
    setFailurePage(1);
    setSelectedProviderId(null);
    setSelectedFailureId(null);
  }

  function changeSearch(next: string) {
    setSearch(next);
    setPage(1);
    setFailurePage(1);
    setSelectedProviderId(null);
    setSelectedFailureId(null);
  }

  function clearFilters() {
    setCategory("all");
    setStatusFilter("all");
    setSearch("");
    setPage(1);
    setFailurePage(1);
    setSelectedProviderId(null);
    setSelectedFailureId(null);
  }

  function toggleSort(key: ProviderSortKey) {
    setPage(1);
    setSort((current) =>
      current.key === key
        ? {
            key,
            direction: current.direction === "asc" ? "desc" : "asc",
          }
        : { key, direction: defaultSortDirection(key) },
    );
  }

  function toggleHealthSort(key: HealthSortKey) {
    setHealthSort((current) =>
      current.key === key
        ? {
            key,
            direction: current.direction === "asc" ? "desc" : "asc",
          }
        : { key, direction: "asc" },
    );
  }

  const periodWindow = useMemo<ProviderPeriodWindow | null>(() => {
    if (!lastRefreshedAt) return null;
    return getProviderPeriodWindow({
      period,
      anchorIso: lastRefreshedAt,
      customFrom,
      customTo,
    });
  }, [period, lastRefreshedAt, customFrom, customTo]);

  const rowsInPeriod = useMemo(() => {
    if (!snapshot || !periodWindow || !periodWindow.valid) return [];
    return buildProviderPerformanceRows(
      snapshot,
      periodWindow.fromMs,
      periodWindow.toMs,
    );
  }, [snapshot, periodWindow]);

  const filteredRows = useMemo(
    () =>
      filterProviderRows(rowsInPeriod, {
        category,
        status: statusFilter,
        search,
      }),
    [rowsInPeriod, category, statusFilter, search],
  );

  const summary = useMemo(
    () => summarizeProviderRows(filteredRows),
    [filteredRows],
  );

  const sortedRows = useMemo(() => {
    const rows = [...filteredRows];
    rows.sort((left, right) => {
      const leftValue = providerSortValue(left, sort.key);
      const rightValue = providerSortValue(right, sort.key);
      let comparison = 0;
      if (typeof leftValue === "number" && typeof rightValue === "number") {
        comparison = leftValue - rightValue;
      } else {
        comparison = String(leftValue).localeCompare(String(rightValue));
      }
      if (comparison === 0) {
        comparison = left.provider.name.localeCompare(right.provider.name);
        return comparison;
      }
      return sort.direction === "asc" ? comparison : -comparison;
    });
    return rows;
  }, [filteredRows, sort]);

  const healthBreakdownRows = useMemo(() => {
    return [...filteredRows].sort((left, right) => {
      if (healthSort.key === "status") {
        const rankDiff =
          HEALTH_STATUS_RANK[left.health] - HEALTH_STATUS_RANK[right.health];
        if (rankDiff !== 0) {
          return healthSort.direction === "asc" ? rankDiff : -rankDiff;
        }
        return left.provider.name.localeCompare(right.provider.name);
      }
      const leftRate = left.metrics.successRatePct;
      const rightRate = right.metrics.successRatePct;
      if (leftRate === null && rightRate === null) {
        return left.provider.name.localeCompare(right.provider.name);
      }
      if (leftRate === null) return 1;
      if (rightRate === null) return -1;
      if (leftRate === rightRate) {
        return left.provider.name.localeCompare(right.provider.name);
      }
      return healthSort.direction === "asc"
        ? leftRate - rightRate
        : rightRate - leftRate;
    });
  }, [filteredRows, healthSort]);

  const failureRows = useMemo(
    () =>
      computeProviderFailureAnalysisRows(
        filteredRows,
        periodWindow?.valid ? periodWindow.label : periodWindow?.label ?? "—",
      ),
    [filteredRows, periodWindow],
  );

  const activeChartRows = useMemo(
    () => filteredRows.filter((row) => row.metrics.totalRequests > 0),
    [filteredRows],
  );

  const requestsChartRows = useMemo(
    () =>
      [...activeChartRows]
        .sort(
          (left, right) =>
            right.metrics.totalRequests - left.metrics.totalRequests,
        )
        .slice(0, CHART_PROVIDER_LIMIT),
    [activeChartRows],
  );

  const worstPerformingRows = useMemo(
    () =>
      [...activeChartRows]
        .filter((row) => row.metrics.failed > 0)
        .sort(
          (left, right) =>
            (right.metrics.failureRatePct ?? -1) -
              (left.metrics.failureRatePct ?? -1) ||
            right.metrics.failed - left.metrics.failed ||
            left.provider.name.localeCompare(right.provider.name),
        )
        .slice(0, CHART_PROVIDER_LIMIT),
    [activeChartRows],
  );

  const topPerformingRows = useMemo(
    () =>
      [...activeChartRows]
        .sort(
          (left, right) =>
            (right.metrics.successRatePct ?? -1) -
              (left.metrics.successRatePct ?? -1) ||
            right.metrics.totalRequests - left.metrics.totalRequests ||
            left.provider.name.localeCompare(right.provider.name),
        )
        .slice(0, CHART_PROVIDER_LIMIT),
    [activeChartRows],
  );

  const totalPages = Math.max(1, Math.ceil(sortedRows.length / TABLE_PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * TABLE_PAGE_SIZE;
  const pageRows = sortedRows.slice(
    startIndex,
    startIndex + TABLE_PAGE_SIZE,
  );

  const failureTotalPages = Math.max(
    1,
    Math.ceil(failureRows.length / FAILURE_PAGE_SIZE),
  );
  const currentFailurePage = Math.min(failurePage, failureTotalPages);
  const failureStartIndex =
    (currentFailurePage - 1) * FAILURE_PAGE_SIZE;
  const failurePageRows = failureRows.slice(
    failureStartIndex,
    failureStartIndex + FAILURE_PAGE_SIZE,
  );

  const selectedRow =
    selectedProviderId !== null
      ? filteredRows.find(
          (row) => row.provider.id === selectedProviderId,
        ) ?? null
      : null;
  const selectedFailure =
    selectedFailureId !== null
      ? failureRows.find((row) => row.id === selectedFailureId) ?? null
      : null;

  const refreshOption = PROVIDER_REFRESH_OPTIONS.find(
    (option) => option.id === refreshFrequency,
  );
  const nextRefreshAt =
    lastRefreshedAt && refreshOption
      ? new Date(
          new Date(lastRefreshedAt).getTime() +
            refreshOption.minutes * 60_000,
        ).toISOString()
      : null;

  const hasActiveFilters =
    category !== "all" || statusFilter !== "all" || search.trim() !== "";

  const customError =
    period === "custom" && periodWindow && !periodWindow.valid
      ? "From must be before To."
      : null;

  return (
    <div className="space-y-5" data-testid="provider-performance">
      <PageHeader
        title="Provider Performance"
        description="Provider health and request performance across PayRep services."
        actions={
          <>
            <Badge variant="warning">Illustrative data</Badge>
            <Button
              type="button"
              onClick={refreshProviderData}
              data-testid="provider-refresh-button"
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Refresh
            </Button>
          </>
        }
      />

      <ReportsSectionTabs activeTab="provider-performance" />

      {!snapshot || !lastRefreshedAt ? (
        <ReportingDetailSkeleton />
      ) : (
        <>
          <Card data-testid="provider-controls">
            <CardContent className="space-y-3 p-3.5 sm:p-4">
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
                <div className="space-y-1.5">
                  <Label htmlFor="provider-period">Reporting period</Label>
                  <Select
                    id="provider-period"
                    data-testid="provider-period-select"
                    value={period}
                    onChange={(event) =>
                      changePeriod(event.target.value as ProviderReportingPeriod)
                    }
                  >
                    {PROVIDER_PERIOD_OPTIONS.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.label}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="provider-category">Service category</Label>
                  <Select
                    id="provider-category"
                    data-testid="provider-category-filter"
                    value={category}
                    onChange={(event) =>
                      changeCategory(
                        event.target.value as "all" | ProviderServiceCategory,
                      )
                    }
                  >
                    <option value="all">All categories</option>
                    {PROVIDER_CATEGORY_OPTIONS.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.label}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="provider-status">Provider status</Label>
                  <Select
                    id="provider-status"
                    data-testid="provider-status-filter"
                    value={statusFilter}
                    onChange={(event) =>
                      changeStatus(
                        event.target.value as "all" | ProviderHealthStatus,
                      )
                    }
                  >
                    <option value="all">All statuses</option>
                    {PROVIDER_HEALTH_OPTIONS.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.label}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="provider-refresh-frequency">
                    Refresh frequency
                  </Label>
                  <Select
                    id="provider-refresh-frequency"
                    data-testid="provider-refresh-frequency"
                    value={refreshFrequency}
                    onChange={(event) =>
                      setRefreshFrequency(
                        event.target.value as ProviderRefreshFrequency,
                      )
                    }
                  >
                    {PROVIDER_REFRESH_OPTIONS.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.label}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="provider-search">Provider search</Label>
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <Input
                      id="provider-search"
                      data-testid="provider-search"
                      value={search}
                      onChange={(event) => changeSearch(event.target.value)}
                      placeholder="Provider name"
                      className="pl-8"
                    />
                  </div>
                </div>
              </div>

              {period === "custom" ? (
                <div className="space-y-2">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="provider-custom-from">From</Label>
                      <Input
                        id="provider-custom-from"
                        data-testid="provider-custom-from"
                        type="datetime-local"
                        value={customFrom}
                        onChange={(event) => {
                          setCustomFrom(event.target.value);
                          setPage(1);
                          setFailurePage(1);
                          setSelectedFailureId(null);
                        }}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="provider-custom-to">To</Label>
                      <Input
                        id="provider-custom-to"
                        data-testid="provider-custom-to"
                        type="datetime-local"
                        value={customTo}
                        onChange={(event) => {
                          setCustomTo(event.target.value);
                          setPage(1);
                          setFailurePage(1);
                          setSelectedFailureId(null);
                        }}
                      />
                    </div>
                  </div>
                  {customError ? (
                    <p
                      className="text-[10px] font-medium text-destructive"
                      role="alert"
                      data-testid="provider-custom-error"
                    >
                      {customError}
                    </p>
                  ) : null}
                </div>
              ) : null}

              <div
                className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border pt-3 text-[10px] text-muted-foreground"
                aria-live="polite"
              >
                <span>
                  Last refreshed{" "}
                  <span
                    className="font-medium tabular-nums text-foreground"
                    data-testid="provider-last-refreshed"
                    data-refreshed-at={lastRefreshedAt}
                  >
                    {formatProviderRefreshTimestamp(lastRefreshedAt)}
                  </span>
                </span>
                <span>
                  Next scheduled refresh{" "}
                  <span
                    className="font-medium tabular-nums text-foreground"
                    data-testid="provider-next-refresh"
                    data-refresh-at={nextRefreshAt ?? ""}
                  >
                    {nextRefreshAt
                      ? formatProviderRefreshTimestamp(nextRefreshAt)
                      : "—"}
                  </span>
                </span>
              </div>
            </CardContent>
          </Card>

          <div
            className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5"
            data-testid="provider-summary"
          >
            <ProviderKpiCard
              label="Active Providers"
              value={summary.activeProviders.toLocaleString("en-GB")}
              hint={`of ${summary.totalProviders.toLocaleString("en-GB")} in view`}
              icon={Activity}
              testId="provider-kpi-active"
              dataValue={summary.activeProviders}
            />
            <ProviderKpiCard
              label="Overall Success Rate"
              value={
                <RateValue
                  value={summary.overallSuccessRatePct}
                  kind="success"
                  variant="text"
                  testId="provider-kpi-success-rate-value"
                />
              }
              hint={`${summary.successful.toLocaleString("en-GB")} successful`}
              icon={CheckCircle2}
              testId="provider-kpi-success-rate"
              dataValue={
                summary.overallSuccessRatePct === null
                  ? ""
                  : summary.overallSuccessRatePct.toFixed(4)
              }
            />
            <ProviderKpiCard
              label="Total Requests"
              value={summary.totalRequests.toLocaleString("en-GB")}
              icon={ListChecks}
              testId="provider-kpi-total-requests"
              dataValue={summary.totalRequests}
            />
            <ProviderKpiCard
              label="Failed Requests"
              value={summary.failed.toLocaleString("en-GB")}
              hint={
                <>
                  <RateValue
                    value={summary.overallFailureRatePct}
                    kind="failure"
                    variant="text"
                    className="text-[10px]"
                    testId="provider-kpi-failure-rate-value"
                  />{" "}
                  failure rate
                </>
              }
              icon={XCircle}
              testId="provider-kpi-failed-requests"
              dataValue={summary.failed}
            />
            <Card data-testid="provider-kpi-health">
              <CardContent className="p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[9px] font-medium tracking-[0.08em] text-muted-foreground uppercase">
                    Provider Health
                  </p>
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-muted/40 text-muted-foreground">
                    <HeartPulse className="size-3.5" aria-hidden="true" />
                  </span>
                </div>
                <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5">
                  {PROVIDER_HEALTH_ORDER.map((status) => (
                    <div
                      key={status}
                      className="flex items-center justify-between gap-2 text-[10px]"
                      data-testid={`provider-health-count-${status}`}
                      data-value={summary.health[status]}
                    >
                      <dt className="flex items-center gap-1.5 text-muted-foreground">
                        <span
                          className="size-1.5 rounded-full"
                          style={{
                            backgroundColor: PROVIDER_HEALTH_COLORS[status],
                          }}
                          aria-hidden="true"
                        />
                        {PROVIDER_HEALTH_LABELS[status]}
                      </dt>
                      <dd className="font-semibold tabular-nums text-foreground">
                        {summary.health[status].toLocaleString("en-GB")}
                      </dd>
                    </div>
                  ))}
                </dl>
              </CardContent>
            </Card>
          </div>

          <Card data-testid="provider-health-overview">
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-[12px]">
                  Provider health overview
                </CardTitle>
                <WidgetPeriodSelect
                  title="Provider health overview"
                  testId="provider-health-period-select"
                  value={period}
                  onChange={changePeriod}
                />
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-5 xl:grid-cols-[minmax(0,260px)_minmax(0,1fr)] xl:items-start">
                <div>
                  <div className="mx-auto w-full max-w-[220px]">
                    <InteractivePieChart
                      segments={PROVIDER_HEALTH_ORDER.map((status) => ({
                        id: status,
                        label: PROVIDER_HEALTH_LABELS[status],
                        value: summary.health[status],
                        color: PROVIDER_HEALTH_COLORS[status],
                      }))}
                      formatValue={(value) =>
                        `${value.toLocaleString("en-GB")} provider${
                          value === 1 ? "" : "s"
                        }`
                      }
                      testId="provider-health-pie"
                      ariaLabel={`Provider health: ${PROVIDER_HEALTH_ORDER.map(
                        (status) =>
                          `${PROVIDER_HEALTH_LABELS[status]} ${summary.health[status]}`,
                      ).join(", ")}`}
                    />
                  </div>
                  <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5">
                    {PROVIDER_HEALTH_ORDER.map((status) => (
                      <li
                        key={status}
                        className="flex items-center justify-between gap-2 text-[10px]"
                      >
                        <span className="flex items-center gap-1.5 text-muted-foreground">
                          <span
                            className="size-1.5 rounded-full"
                            style={{
                              backgroundColor: PROVIDER_HEALTH_COLORS[status],
                            }}
                            aria-hidden="true"
                          />
                          {PROVIDER_HEALTH_LABELS[status]}
                        </span>
                        <span className="tabular-nums text-foreground">
                          {summary.health[status].toLocaleString("en-GB")}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="min-w-0">
                  <div className="max-h-[280px] overflow-auto rounded-md border border-border">
                    <Table
                      className="min-w-[420px]"
                      data-testid="provider-health-breakdown"
                    >
                      <TableHeader className="sticky top-0 z-10 bg-muted">
                        <TableRow>
                          <TableHead>Provider</TableHead>
                          <TableHead
                            aria-sort={
                              healthSort.key === "status"
                                ? healthSort.direction === "asc"
                                  ? "ascending"
                                  : "descending"
                                : "none"
                            }
                          >
                            <button
                              type="button"
                              onClick={() => toggleHealthSort("status")}
                              className="inline-flex items-center gap-1 text-[10px] font-medium tracking-[0.08em] uppercase transition-colors hover:text-foreground focus-visible:ring-[2px] focus-visible:ring-ring/20 focus-visible:outline-none"
                              data-testid="provider-health-sort-status"
                            >
                              Status
                              {healthSort.key === "status" ? (
                                healthSort.direction === "asc" ? (
                                  <ArrowUp className="size-3" aria-hidden="true" />
                                ) : (
                                  <ArrowDown className="size-3" aria-hidden="true" />
                                )
                              ) : (
                                <ArrowUpDown className="size-3" aria-hidden="true" />
                              )}
                            </button>
                          </TableHead>
                          <TableHead
                            className="text-right"
                            aria-sort={
                              healthSort.key === "successRate"
                                ? healthSort.direction === "asc"
                                  ? "ascending"
                                  : "descending"
                                : "none"
                            }
                          >
                            <button
                              type="button"
                              onClick={() => toggleHealthSort("successRate")}
                              className="inline-flex flex-row-reverse items-center gap-1 text-[10px] font-medium tracking-[0.08em] uppercase transition-colors hover:text-foreground focus-visible:ring-[2px] focus-visible:ring-ring/20 focus-visible:outline-none"
                              data-testid="provider-health-sort-success-rate"
                            >
                              Success rate
                              {healthSort.key === "successRate" ? (
                                healthSort.direction === "asc" ? (
                                  <ArrowUp className="size-3" aria-hidden="true" />
                                ) : (
                                  <ArrowDown className="size-3" aria-hidden="true" />
                                )
                              ) : (
                                <ArrowUpDown className="size-3" aria-hidden="true" />
                              )}
                            </button>
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {healthBreakdownRows.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={3} className="py-6 text-center text-[11px] text-muted-foreground">
                              No providers match the current filters.
                            </TableCell>
                          </TableRow>
                        ) : (
                          healthBreakdownRows.map((row) => (
                            <TableRow
                              key={row.provider.id}
                              data-testid={`provider-health-row-${row.provider.id}`}
                              data-health-status={row.health}
                              data-success-rate={
                                row.metrics.successRatePct === null
                                  ? ""
                                  : row.metrics.successRatePct.toFixed(4)
                              }
                              tabIndex={0}
                              role="link"
                              aria-label={`View provider details for ${row.provider.name}`}
                              onClick={() =>
                                setSelectedProviderId(row.provider.id)
                              }
                              onKeyDown={(event) => {
                                if (
                                  event.key === "Enter" ||
                                  event.key === " "
                                ) {
                                  event.preventDefault();
                                  setSelectedProviderId(row.provider.id);
                                }
                              }}
                              className="cursor-pointer focus-visible:ring-[2px] focus-visible:ring-ring/20 focus-visible:outline-none"
                            >
                              <TableCell className="text-[11px] font-medium">
                                {row.provider.name}
                              </TableCell>
                              <TableCell>
                                <ProviderHealthBadge status={row.health} />
                              </TableCell>
                              <TableCell className="text-right">
                                <RateValue
                                  value={row.metrics.successRatePct}
                                  kind="success"
                                  testId={`provider-health-success-rate-${row.provider.id}`}
                                />
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <section aria-labelledby="provider-performance-analysis-heading" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2
                id="provider-performance-analysis-heading"
                data-testid="provider-performance-analysis-heading"
                className="text-base font-semibold tracking-[-0.01em] text-foreground"
              >
                Performance analysis
              </h2>
              <Badge variant="outline">
                {periodWindow?.valid ? periodWindow.label : "—"}
              </Badge>
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="lg:col-span-2">
                <ProviderChartCard title="Requests by provider" testId="provider-requests-chart">
                  <InteractiveBarChart
                    groups={requestsChartRows.map((row) => ({
                      key: row.provider.id,
                      label: row.provider.name,
                      values: [
                        {
                          seriesId: "requests",
                          value: row.metrics.totalRequests,
                          tooltipItems: [
                            {
                              text: `${row.metrics.failed.toLocaleString("en-GB")} failed`,
                            },
                            {
                              text: `${formatProviderPercent(row.metrics.successRatePct)} success rate`,
                              tone: rateTooltipTone(
                                evaluateProviderRate(
                                  row.metrics.successRatePct,
                                  "success",
                                ).tone,
                              ),
                            },
                          ],
                        },
                      ],
                    }))}
                    series={[
                      {
                        id: "requests",
                        label: "Requests",
                        color: "var(--foreground)",
                      },
                    ]}
                    formatValue={(value) =>
                      `${value.toLocaleString("en-GB")} requests`
                    }
                    ariaLabel="Requests by provider"
                    height={220}
                    testId="provider-requests-chart"
                    emptyMessage="No provider requests in this period."
                  />
                </ProviderChartCard>
              </div>
              <Card data-testid="provider-worst-performing">
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle className="text-[12px]">
                      Worst Performing Providers
                    </CardTitle>
                    <WidgetPeriodSelect
                      title="Worst Performing Providers"
                      testId="provider-worst-period-select"
                      value={period}
                      onChange={changePeriod}
                    />
                  </div>
                </CardHeader>
                <CardContent>
                  {worstPerformingRows.length === 0 ? (
                    <div className="flex min-h-[220px] items-center justify-center rounded-lg border border-dashed border-border bg-surface-sunken px-4 text-center">
                      <p className="text-[12px] text-muted-foreground">
                        No failed requests in this period.
                      </p>
                    </div>
                  ) : (
                    <ol className="space-y-1.5" data-testid="provider-worst-list">
                      {worstPerformingRows.map((row, index) => {
                        const failureRate =
                          row.metrics.failureRatePct ??
                          (row.metrics.totalRequests > 0
                            ? (row.metrics.failed /
                                row.metrics.totalRequests) *
                              100
                            : 0);
                        const barWidth = Math.min(
                          100,
                          Math.max(4, failureRate),
                        );
                        return (
                          <li key={row.provider.id}>
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedProviderId(row.provider.id)
                              }
                              data-testid={`provider-worst-row-${row.provider.id}`}
                              data-provider-id={row.provider.id}
                              data-failed={row.metrics.failed}
                              data-total-requests={row.metrics.totalRequests}
                              data-failure-rate={failureRate.toFixed(4)}
                              aria-label={`View provider details for ${row.provider.name}: ${formatProviderPercent(failureRate)} failure rate, ${row.metrics.failed} failed requests`}
                              className={cn(
                                "group w-full rounded-md border px-2.5 py-2 text-left transition-colors focus-visible:ring-[2px] focus-visible:ring-ring/20 focus-visible:outline-none",
                                index === 0
                                  ? "border-destructive-border bg-destructive-soft/40 hover:bg-destructive-soft/60"
                                  : "border-transparent hover:border-border hover:bg-muted/30",
                              )}
                            >
                              <div className="flex flex-wrap items-start justify-between gap-2">
                                <div className="flex min-w-0 items-center gap-2">
                                  <span
                                    className={cn(
                                      "w-4 shrink-0 text-right text-[9px] font-semibold tabular-nums",
                                      index === 0
                                        ? "text-destructive"
                                        : "text-muted-foreground",
                                    )}
                                  >
                                    {index + 1}
                                  </span>
                                  <span className="truncate text-[11px] font-medium text-foreground group-hover:underline">
                                    {row.provider.name}
                                  </span>
                                </div>
                                <div className="flex shrink-0 items-center gap-1.5">
                                  <span className="text-[9px] font-medium tracking-[0.05em] text-muted-foreground uppercase">
                                    Failure rate
                                  </span>
                                  <span
                                    className="inline-flex items-center rounded-md border border-destructive-border bg-destructive-soft px-1.5 py-0.5 text-[11px] leading-4 font-semibold whitespace-nowrap tabular-nums text-destructive"
                                    data-testid={`provider-worst-failure-rate-${row.provider.id}`}
                                    data-failure-rate={failureRate.toFixed(4)}
                                  >
                                    {formatProviderPercent(failureRate)}
                                  </span>
                                </div>
                              </div>
                              <div className="mt-1.5 flex items-center gap-2 pl-6">
                                <div
                                  className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-muted"
                                  aria-hidden="true"
                                >
                                  <div
                                    className="h-full rounded-full bg-destructive"
                                    style={{ width: `${barWidth}%` }}
                                    data-testid={`provider-worst-bar-${row.provider.id}`}
                                    data-width={barWidth.toFixed(1)}
                                  />
                                </div>
                                <span
                                  className="min-w-[4.5rem] text-right text-[10px] font-semibold tabular-nums text-destructive"
                                  data-testid={`provider-worst-failed-${row.provider.id}`}
                                >
                                  {row.metrics.failed.toLocaleString("en-GB")} failed
                                </span>
                              </div>
                            </button>
                          </li>
                        );
                      })}
                    </ol>
                  )}
                </CardContent>
              </Card>
              <Card data-testid="provider-top-performing">
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle className="text-[12px]">
                      Top Performing Providers
                    </CardTitle>
                    <WidgetPeriodSelect
                      title="Top Performing Providers"
                      testId="provider-top-period-select"
                      value={period}
                      onChange={changePeriod}
                    />
                  </div>
                </CardHeader>
                <CardContent>
                  {topPerformingRows.length === 0 ? (
                    <div className="flex min-h-[220px] items-center justify-center rounded-lg border border-dashed border-border bg-surface-sunken px-4 text-center">
                      <p className="text-[12px] text-muted-foreground">
                        No provider success-rate data in this period.
                      </p>
                    </div>
                  ) : (
                    <ol className="space-y-1.5" data-testid="provider-top-list">
                      {topPerformingRows.map((row, index) => {
                        const evaluation = evaluateProviderRate(
                          row.metrics.successRatePct,
                          "success",
                        );
                        return (
                          <li key={row.provider.id}>
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedProviderId(row.provider.id)
                              }
                              data-testid={`provider-top-row-${row.provider.id}`}
                              data-provider-id={row.provider.id}
                              data-success-rate={
                                row.metrics.successRatePct === null
                                  ? ""
                                  : row.metrics.successRatePct.toFixed(4)
                              }
                              data-rate-tone={evaluation.tone}
                              aria-label={`View provider details for ${row.provider.name}: ${formatProviderPercent(row.metrics.successRatePct)} success rate`}
                              className="group w-full rounded-md border border-transparent px-2.5 py-2 text-left transition-colors hover:border-border hover:bg-muted/30 focus-visible:ring-[2px] focus-visible:ring-ring/20 focus-visible:outline-none"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex min-w-0 items-center gap-2">
                                  <span className="w-4 shrink-0 text-right text-[9px] font-semibold tabular-nums text-muted-foreground">
                                    {index + 1}
                                  </span>
                                  <span className="truncate text-[11px] font-medium text-foreground group-hover:underline">
                                    {row.provider.name}
                                  </span>
                                </div>
                                <RateValue
                                  value={row.metrics.successRatePct}
                                  kind="success"
                                  variant="text"
                                  className="text-[12px]"
                                  testId={`provider-top-rate-${row.provider.id}`}
                                />
                              </div>
                              <div className="mt-1.5 flex items-center pl-6">
                                <div
                                  className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-muted"
                                  aria-hidden="true"
                                >
                                  <div
                                    className="h-full rounded-full"
                                    style={{
                                      width: `${Math.max(
                                        4,
                                        row.metrics.successRatePct ?? 0,
                                      )}%`,
                                      backgroundColor: evaluation.color,
                                    }}
                                    data-testid={`provider-top-bar-${row.provider.id}`}
                                    data-color={evaluation.color}
                                    data-rate-tone={evaluation.tone}
                                  />
                                </div>
                              </div>
                            </button>
                          </li>
                        );
                      })}
                    </ol>
                  )}
                </CardContent>
              </Card>
            </div>
          </section>

          <Card data-testid="provider-performance-table-section">
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle>Provider performance</CardTitle>
                  <p
                    className="mt-1 text-[10px] text-muted-foreground"
                    data-testid="provider-table-count"
                  >
                    {filteredRows.length.toLocaleString("en-GB")} provider
                    {filteredRows.length === 1 ? "" : "s"}
                  </p>
                </div>
                {hasActiveFilters ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={clearFilters}
                    data-testid="provider-clear-filters"
                  >
                    Clear filters
                  </Button>
                ) : null}
              </div>
            </CardHeader>
            <CardContent className="px-0 pb-0">
              <div className="overflow-x-auto">
                <Table
                  className="min-w-[960px] [&_td]:px-2 [&_th]:px-2"
                  data-testid="provider-performance-table"
                >
                  <TableHeader>
                    <TableRow>
                      {PROVIDER_TABLE_COLUMNS.map((column) => {
                        const active = sort.key === column.key;
                        const SortIcon = active
                          ? sort.direction === "asc"
                            ? ArrowUp
                            : ArrowDown
                          : ArrowUpDown;
                        return (
                          <TableHead
                            key={column.key}
                            className={cn(
                              "leading-3 whitespace-normal align-bottom",
                              column.align === "right" && "text-right",
                            )}
                            aria-sort={
                              active
                                ? sort.direction === "asc"
                                  ? "ascending"
                                  : "descending"
                                : "none"
                            }
                          >
                            <button
                              type="button"
                              onClick={() => toggleSort(column.key)}
                              className={cn(
                                "inline-flex items-center gap-1 text-[10px] font-medium tracking-[0.08em] uppercase transition-colors hover:text-foreground focus-visible:ring-[2px] focus-visible:ring-ring/20 focus-visible:outline-none",
                                column.align === "right" && "flex-row-reverse",
                                active && "text-foreground",
                              )}
                              data-testid={`provider-sort-${column.key}`}
                            >
                              {column.label}
                              <SortIcon className="size-3" aria-hidden="true" />
                            </button>
                          </TableHead>
                        );
                      })}
                      <TableHead className="text-right leading-3 whitespace-normal align-bottom">
                        Action
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pageRows.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={10} className="py-10 text-center">
                          <p className="text-[12px] font-medium text-foreground">
                            No providers match the current filters.
                          </p>
                          {hasActiveFilters ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="mt-3"
                              onClick={clearFilters}
                            >
                              Clear filters
                            </Button>
                          ) : null}
                        </TableCell>
                      </TableRow>
                    ) : (
                      pageRows.map((row) => {
                        const hasData = row.metrics.totalRequests > 0;
                        return (
                          <TableRow
                            key={row.provider.id}
                            data-testid={`provider-row-${row.provider.id}`}
                            data-provider-name={row.provider.name}
                            data-health-status={row.health}
                            data-category={row.provider.category}
                            data-total-requests={row.metrics.totalRequests}
                            data-successful={row.metrics.successful}
                            data-failed={row.metrics.failed}
                            data-success-rate={
                              row.metrics.successRatePct === null
                                ? ""
                                : row.metrics.successRatePct.toFixed(4)
                            }
                            tabIndex={0}
                            role="link"
                            aria-label={`View provider details for ${row.provider.name}`}
                            onClick={() =>
                              setSelectedProviderId(row.provider.id)
                            }
                            onKeyDown={(event) => {
                              if (event.key === "Enter" || event.key === " ") {
                                event.preventDefault();
                                setSelectedProviderId(row.provider.id);
                              }
                            }}
                            className="cursor-pointer focus-visible:ring-[2px] focus-visible:ring-ring/20 focus-visible:outline-none"
                          >
                            <TableCell className="text-[11px] font-medium">
                              {row.provider.name}
                            </TableCell>
                            <TableCell className="text-[10px] whitespace-normal text-muted-foreground">
                              {PROVIDER_CATEGORY_LABELS[row.provider.category]}
                            </TableCell>
                            <TableCell>
                              <ProviderHealthBadge status={row.health} />
                            </TableCell>
                            <TableCell
                              className="text-right text-[11px] tabular-nums"
                              data-testid={`provider-table-total-${row.provider.id}`}
                            >
                              {formatProviderCount(
                                row.metrics.totalRequests,
                                !hasData,
                              )}
                            </TableCell>
                            <TableCell
                              className="text-right text-[11px] tabular-nums"
                              data-testid={`provider-table-successful-${row.provider.id}`}
                            >
                              {formatProviderCount(
                                row.metrics.successful,
                                !hasData,
                              )}
                            </TableCell>
                            <TableCell
                              className="text-right text-[11px] tabular-nums"
                              data-testid={`provider-table-failed-${row.provider.id}`}
                            >
                              {formatProviderCount(
                                row.metrics.failed,
                                !hasData,
                              )}
                            </TableCell>
                            <TableCell className="text-right">
                              <RateValue
                                value={row.metrics.successRatePct}
                                kind="success"
                                testId={`provider-table-success-rate-${row.provider.id}`}
                              />
                            </TableCell>
                            <TableCell className="text-right text-[11px] tabular-nums">
                              {formatProviderResponseTime(
                                row.metrics.avgResponseTimeMs,
                              )}
                            </TableCell>
                            <TableCell className="text-[10px] whitespace-nowrap text-muted-foreground">
                              {formatProviderLastActivity(
                                row.metrics.lastActivityAt,
                              )}
                            </TableCell>
                            <TableCell className="text-right">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  setSelectedProviderId(row.provider.id);
                                }}
                                data-testid={`view-provider-${row.provider.id}`}
                              >
                                View details
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
              <div className="flex flex-col gap-3 border-t border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[10px] text-muted-foreground">
                  {sortedRows.length === 0
                    ? "No providers"
                    : `Showing ${startIndex + 1}–${Math.min(
                        startIndex + TABLE_PAGE_SIZE,
                        sortedRows.length,
                      )} of ${sortedRows.length.toLocaleString("en-GB")}`}
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setPage((current) => Math.max(1, current - 1))
                    }
                    disabled={currentPage <= 1}
                    data-testid="provider-prev-page"
                  >
                    Previous
                  </Button>
                  <span
                    className="min-w-[5.5rem] text-center text-[10px] text-muted-foreground"
                    data-testid="provider-page-label"
                  >
                    Page {currentPage} of {totalPages}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setPage((current) => Math.min(totalPages, current + 1))
                    }
                    disabled={currentPage >= totalPages}
                    data-testid="provider-next-page"
                  >
                    Next
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card data-testid="provider-failure-analysis-section">
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle>Failure analysis</CardTitle>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">Illustrative reasons</Badge>
                  <Badge variant="outline">
                    {periodWindow?.valid ? periodWindow.label : "—"}
                  </Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="min-w-0">
                <div className="overflow-x-auto rounded-md border border-border">
                    <Table
                      className="min-w-[720px]"
                      data-testid="provider-failure-table"
                    >
                      <TableHeader>
                        <TableRow>
                          <TableHead>Failure reason</TableHead>
                          <TableHead>Provider</TableHead>
                          <TableHead>Service</TableHead>
                          <TableHead className="text-right">
                            Occurrences
                          </TableHead>
                          <TableHead className="text-right">
                            % of failures
                          </TableHead>
                          <TableHead>Reporting period</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {failurePageRows.length === 0 ? (
                          <TableRow>
                            <TableCell
                              colSpan={6}
                              className="py-8 text-center text-[11px] text-muted-foreground"
                            >
                              No failures match the current filters.
                            </TableCell>
                          </TableRow>
                        ) : (
                          failurePageRows.map((failure) => (
                            <TableRow
                              key={failure.id}
                              data-testid="provider-failure-row"
                              data-failure-provider={failure.providerId}
                              data-failure-reason={failure.reason}
                              data-failure-service={failure.service}
                              data-failure-occurrences={failure.occurrences}
                              tabIndex={0}
                              role="link"
                              aria-label={`View occurrence details for ${failure.reason} from ${failure.providerName}`}
                              onClick={() => setSelectedFailureId(failure.id)}
                              onKeyDown={(event) => {
                                if (
                                  event.key === "Enter" ||
                                  event.key === " "
                                ) {
                                  event.preventDefault();
                                  setSelectedFailureId(failure.id);
                                }
                              }}
                              className="cursor-pointer focus-visible:ring-[2px] focus-visible:ring-ring/20 focus-visible:outline-none"
                            >
                              <TableCell className="text-[11px] font-medium">
                                {failure.reason}
                              </TableCell>
                              <TableCell className="text-[10px]">
                                {failure.providerName}
                              </TableCell>
                              <TableCell className="text-[10px] text-muted-foreground">
                                {failure.service}
                              </TableCell>
                              <TableCell className="text-right text-[11px] tabular-nums">
                                {failure.occurrences.toLocaleString("en-GB")}
                              </TableCell>
                              <TableCell className="text-right text-[11px] tabular-nums">
                                {failure.sharePct.toFixed(1)}%
                              </TableCell>
                              <TableCell className="text-[10px] text-muted-foreground">
                                {failure.periodLabel}
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </div>
                  <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-[10px] text-muted-foreground">
                      {failureRows.length === 0
                        ? "No failures"
                        : `Showing ${failureStartIndex + 1}–${Math.min(
                            failureStartIndex + FAILURE_PAGE_SIZE,
                            failureRows.length,
                          )} of ${failureRows.length.toLocaleString("en-GB")}`}
                    </p>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setFailurePage((current) =>
                            Math.max(1, current - 1),
                          )
                        }
                        disabled={currentFailurePage <= 1}
                        data-testid="provider-failure-prev"
                      >
                        Previous
                      </Button>
                      <span className="min-w-[5.5rem] text-center text-[10px] text-muted-foreground">
                        Page {currentFailurePage} of {failureTotalPages}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setFailurePage((current) =>
                            Math.min(failureTotalPages, current + 1),
                          )
                        }
                        disabled={currentFailurePage >= failureTotalPages}
                        data-testid="provider-failure-next"
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                </div>
            </CardContent>
          </Card>

          {selectedFailure ? (
            <FailureDetailDrawer
              failure={selectedFailure}
              onClose={() => setSelectedFailureId(null)}
            />
          ) : null}

          {selectedRow && periodWindow?.valid ? (
            <ProviderDetailDrawer
              key={selectedRow.provider.id}
              row={selectedRow}
              periodLabel={periodWindow.label}
              onClose={() => setSelectedProviderId(null)}
            />
          ) : null}
        </>
      )}
    </div>
  );
}
