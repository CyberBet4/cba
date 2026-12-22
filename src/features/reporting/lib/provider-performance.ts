import {
  PROVIDER_HEALTH_THRESHOLDS,
  PROVIDER_PERIOD_OPTIONS,
} from "@/features/reporting/config/providers";
import type {
  ProviderConfig,
  ProviderHealthStatus,
  ProviderPerformanceSnapshot,
  ProviderRequestLog,
  ProviderReportingPeriod,
  ProviderServiceCategory,
} from "@/features/reporting/types";

export interface ProviderPerformanceMetrics {
  totalRequests: number;
  successful: number;
  failed: number;
  pending: number;
  successRatePct: number | null;
  failureRatePct: number | null;
  avgResponseTimeMs: number | null;
  lastActivityAt: string | null;
}

export interface ProviderPerformanceRow {
  provider: ProviderConfig;
  metrics: ProviderPerformanceMetrics;
  health: ProviderHealthStatus;
  consecutiveFailures: number;
  logs: ProviderRequestLog[];
}

export interface ProviderPerformanceFilters {
  category: "all" | ProviderServiceCategory;
  status: "all" | ProviderHealthStatus;
  search: string;
}

export interface ProviderHealthCounts {
  healthy: number;
  degraded: number;
  unavailable: number;
  "no-data": number;
}

export interface ProviderPerformanceSummary {
  totalProviders: number;
  activeProviders: number;
  totalRequests: number;
  successful: number;
  failed: number;
  pending: number;
  overallSuccessRatePct: number | null;
  overallFailureRatePct: number | null;
  health: ProviderHealthCounts;
}

export interface ProviderServiceBreakdown {
  service: string;
  metrics: ProviderPerformanceMetrics;
}

export interface ProviderFailureReasonItem {
  reason: string;
  count: number;
  sharePct: number;
}

export interface ProviderFailureOccurrence {
  id: string;
  service: string;
  requestedAt: string;
}

export interface ProviderFailureAnalysisRow {
  id: string;
  reason: string;
  providerId: string;
  providerName: string;
  service: string;
  occurrences: number;
  sharePct: number;
  periodLabel: string;
  occurrenceRecords: ProviderFailureOccurrence[];
}

export interface ProviderHistoryBucket {
  key: string;
  label: string;
  totalRequests: number;
  successful: number;
  failed: number;
  successRatePct: number | null;
  avgResponseTimeMs: number | null;
}

export interface ProviderPeriodWindow {
  fromMs: number;
  toMs: number;
  label: string;
  valid: boolean;
}

export function computeProviderMetrics(
  logs: ProviderRequestLog[],
): ProviderPerformanceMetrics {
  const totalRequests = logs.length;
  let successful = 0;
  let failed = 0;
  let pending = 0;
  let responseTotal = 0;
  let responseCount = 0;
  let lastActivityMs = -Infinity;

  for (const log of logs) {
    if (log.outcome === "successful") successful += 1;
    else if (log.outcome === "failed") failed += 1;
    else pending += 1;
    if (log.responseTimeMs !== undefined) {
      responseTotal += log.responseTimeMs;
      responseCount += 1;
    }
    const timestamp = new Date(log.requestedAt).getTime();
    if (timestamp > lastActivityMs) lastActivityMs = timestamp;
  }

  return {
    totalRequests,
    successful,
    failed,
    pending,
    successRatePct:
      totalRequests > 0 ? (successful / totalRequests) * 100 : null,
    failureRatePct:
      totalRequests > 0 ? (failed / totalRequests) * 100 : null,
    avgResponseTimeMs:
      responseCount > 0 ? responseTotal / responseCount : null,
    lastActivityAt:
      totalRequests > 0 && Number.isFinite(lastActivityMs)
        ? new Date(lastActivityMs).toISOString()
        : null,
  };
}

export function countRecentConsecutiveFailures(logs: ProviderRequestLog[]) {
  const sorted = [...logs].sort(
    (left, right) =>
      new Date(right.requestedAt).getTime() -
      new Date(left.requestedAt).getTime(),
  );
  let count = 0;
  for (const log of sorted) {
    if (log.outcome !== "failed") break;
    count += 1;
  }
  return count;
}

export function classifyProviderHealth(
  config: ProviderConfig,
  metrics: ProviderPerformanceMetrics,
  consecutiveFailures: number,
  thresholds = PROVIDER_HEALTH_THRESHOLDS,
): ProviderHealthStatus {
  if (config.availability === "unavailable") return "unavailable";
  if (
    metrics.totalRequests === 0 ||
    metrics.totalRequests < thresholds.minRequestsForEvaluation
  ) {
    return "no-data";
  }
  if (consecutiveFailures >= thresholds.outageConsecutiveFailures) {
    return "unavailable";
  }
  if (
    (metrics.successRatePct !== null &&
      metrics.successRatePct < thresholds.minSuccessRatePct) ||
    (metrics.avgResponseTimeMs !== null &&
      metrics.avgResponseTimeMs > thresholds.maxAvgResponseTimeMs)
  ) {
    return "degraded";
  }
  return "healthy";
}

export function buildProviderPerformanceRows(
  snapshot: ProviderPerformanceSnapshot,
  fromMs: number,
  toMs: number,
): ProviderPerformanceRow[] {
  const logsByProvider = new Map<string, ProviderRequestLog[]>();
  for (const log of snapshot.logs) {
    const timestamp = new Date(log.requestedAt).getTime();
    if (timestamp < fromMs || timestamp > toMs) continue;
    const bucket = logsByProvider.get(log.providerId);
    if (bucket) bucket.push(log);
    else logsByProvider.set(log.providerId, [log]);
  }

  return snapshot.providers.map((provider) => {
    const logs = (logsByProvider.get(provider.id) ?? []).sort(
      (left, right) =>
        new Date(right.requestedAt).getTime() -
        new Date(left.requestedAt).getTime(),
    );
    const metrics = computeProviderMetrics(logs);
    const consecutiveFailures = countRecentConsecutiveFailures(logs);
    return {
      provider,
      metrics,
      health: classifyProviderHealth(
        provider,
        metrics,
        consecutiveFailures,
      ),
      consecutiveFailures,
      logs,
    };
  });
}

export function filterProviderRows(
  rows: ProviderPerformanceRow[],
  filters: ProviderPerformanceFilters,
) {
  const query = filters.search.trim().toLowerCase();
  return rows.filter((row) => {
    if (filters.category !== "all" && row.provider.category !== filters.category)
      return false;
    if (filters.status !== "all" && row.health !== filters.status) return false;
    if (query && !row.provider.name.toLowerCase().includes(query)) return false;
    return true;
  });
}

export function summarizeProviderRows(
  rows: ProviderPerformanceRow[],
): ProviderPerformanceSummary {
  const health: ProviderHealthCounts = {
    healthy: 0,
    degraded: 0,
    unavailable: 0,
    "no-data": 0,
  };
  let totalRequests = 0;
  let successful = 0;
  let failed = 0;
  let pending = 0;
  let activeProviders = 0;

  for (const row of rows) {
    health[row.health] += 1;
    const metrics = row.metrics;
    totalRequests += metrics.totalRequests;
    successful += metrics.successful;
    failed += metrics.failed;
    pending += metrics.pending;
    if (metrics.totalRequests > 0) activeProviders += 1;
  }

  return {
    totalProviders: rows.length,
    activeProviders,
    totalRequests,
    successful,
    failed,
    pending,
    overallSuccessRatePct:
      totalRequests > 0 ? (successful / totalRequests) * 100 : null,
    overallFailureRatePct:
      totalRequests > 0 ? (failed / totalRequests) * 100 : null,
    health,
  };
}

export function computeProviderServiceBreakdown(
  row: ProviderPerformanceRow,
): ProviderServiceBreakdown[] {
  const services = row.provider.services;
  if (!services || services.length === 0) {
    return [{ service: "All services", metrics: row.metrics }];
  }
  return services.map((service) => {
    const logs = row.logs.filter((log) => log.service === service);
    return {
      service,
      metrics: computeProviderMetrics(logs),
    };
  });
}

export function computeProviderFailureReasons(
  logs: ProviderRequestLog[],
): ProviderFailureReasonItem[] {
  const counts = new Map<string, number>();
  let total = 0;
  for (const log of logs) {
    if (log.outcome !== "failed") continue;
    total += 1;
    const reason = log.failureReason ?? "Unspecified failure";
    counts.set(reason, (counts.get(reason) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([reason, count]) => ({
      reason,
      count,
      sharePct: total > 0 ? (count / total) * 100 : 0,
    }))
    .sort((left, right) => right.count - left.count || left.reason.localeCompare(right.reason));
}

export function computeProviderFailureAnalysisRows(
  rows: ProviderPerformanceRow[],
  periodLabel: string,
): ProviderFailureAnalysisRow[] {
  const counts = new Map<
    string,
    {
      reason: string;
      providerId: string;
      providerName: string;
      service: string;
      occurrences: number;
      occurrenceRecords: ProviderFailureOccurrence[];
    }
  >();
  let totalFailures = 0;

  for (const row of rows) {
    for (const log of row.logs) {
      if (log.outcome !== "failed") continue;
      totalFailures += 1;
      const reason = log.failureReason ?? "Unspecified failure";
      const key = `${row.provider.id}__${log.service}__${reason}`;
      const occurrence = {
        id: log.id,
        service: log.service,
        requestedAt: log.requestedAt,
      };
      const existing = counts.get(key);
      if (existing) {
        existing.occurrences += 1;
        existing.occurrenceRecords.push(occurrence);
      } else {
        counts.set(key, {
          reason,
          providerId: row.provider.id,
          providerName: row.provider.name,
          service: log.service,
          occurrences: 1,
          occurrenceRecords: [occurrence],
        });
      }
    }
  }

  return [...counts.entries()]
    .map(([key, entry]) => ({
      id: key,
      ...entry,
      occurrenceRecords: [...entry.occurrenceRecords].sort(
        (left, right) =>
          new Date(right.requestedAt).getTime() -
          new Date(left.requestedAt).getTime(),
      ),
      sharePct: totalFailures > 0 ? (entry.occurrences / totalFailures) * 100 : 0,
      periodLabel,
    }))
    .sort(
      (left, right) =>
        right.occurrences - left.occurrences ||
        left.providerName.localeCompare(right.providerName) ||
        left.service.localeCompare(right.service) ||
        left.reason.localeCompare(right.reason),
    );
}

export function computeProviderPerformanceHistory(
  row: ProviderPerformanceRow,
  fromMs: number,
  toMs: number,
  bucketCount = 6,
): ProviderHistoryBucket[] {
  if (toMs <= fromMs || bucketCount <= 0) return [];
  const span = toMs - fromMs;
  const useDate = span > 24 * 60 * 60 * 1000;
  const formatter = new Intl.DateTimeFormat("en-GB", {
    ...(useDate
      ? { day: "2-digit", month: "short" }
      : { hour: "2-digit", minute: "2-digit" }),
  });

  return Array.from({ length: bucketCount }, (_, index) => {
    const start = fromMs + (span * index) / bucketCount;
    const end = fromMs + (span * (index + 1)) / bucketCount;
    const logs = row.logs.filter((log) => {
      const timestamp = new Date(log.requestedAt).getTime();
      return (
        timestamp >= start &&
        (index === bucketCount - 1 ? timestamp <= end : timestamp < end)
      );
    });
    const metrics = computeProviderMetrics(logs);
    return {
      key: `bucket_${index}`,
      label: formatter.format(new Date(start + (end - start) / 2)),
      totalRequests: metrics.totalRequests,
      successful: metrics.successful,
      failed: metrics.failed,
      successRatePct: metrics.successRatePct,
      avgResponseTimeMs: metrics.avgResponseTimeMs,
    };
  });
}

export function getProviderPeriodWindow({
  period,
  anchorIso,
  customFrom,
  customTo,
}: {
  period: ProviderReportingPeriod;
  anchorIso: string;
  customFrom: string;
  customTo: string;
}): ProviderPeriodWindow {
  if (period === "custom") {
    const fromMs = new Date(customFrom).getTime();
    const toMs = new Date(customTo).getTime();
    const valid =
      Number.isFinite(fromMs) &&
      Number.isFinite(toMs) &&
      fromMs <= toMs &&
      Boolean(customFrom) &&
      Boolean(customTo);
    return {
      fromMs: valid ? fromMs : 0,
      toMs: valid ? toMs : 0,
      label: "Custom range",
      valid,
    };
  }
  const option = PROVIDER_PERIOD_OPTIONS.find((entry) => entry.id === period);
  const toMs = new Date(anchorIso).getTime();
  const fromMs = toMs - (option?.minutes ?? 1440) * 60_000;
  return {
    fromMs,
    toMs,
    label: option?.label ?? "Last 24 hours",
    valid: Number.isFinite(fromMs) && Number.isFinite(toMs),
  };
}

export function toDateTimeLocalValue(date: Date) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function formatProviderPercent(value: number | null) {
  if (value === null || !Number.isFinite(value)) return "—";
  return `${value.toFixed(1)}%`;
}

export function formatProviderResponseTime(value: number | null) {
  if (value === null || !Number.isFinite(value)) return "—";
  return `${Math.round(value).toLocaleString("en-GB")} ms`;
}

export function formatProviderCount(value: number | null, noData = false) {
  if (noData || value === null) return "—";
  return value.toLocaleString("en-GB");
}

export function formatProviderRefreshTimestamp(timestamp: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date(timestamp));
}

export function formatProviderLastActivity(timestamp: string | null) {
  if (!timestamp) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(timestamp));
}
