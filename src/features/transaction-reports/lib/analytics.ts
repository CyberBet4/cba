import {
  MOBILE_BANKING_SERVICES,
  TRANSACTION_SOURCES,
} from "@/features/transaction-reports/config/sources";
import {
  addAmount,
  formatShortDate,
  parseDateInput,
  toDateInputValue,
  type CurrencyTotals,
} from "@/features/transaction-reports/lib/format";
import type {
  TransactionFilters,
  TransactionRecord,
  TransactionServiceId,
  TransactionSourceId,
  TransactionStatus,
} from "@/features/transaction-reports/types";

export interface ReportOverview {
  total: number;
  successful: number;
  pending: number;
  failed: number;
  successRate: number;
  totals: CurrencyTotals;
  averageValue: CurrencyTotals;
  disputed: number;
  disputedTotals: CurrencyTotals;
}

export interface SourceMetrics {
  sourceId: TransactionSourceId;
  count: number;
  successful: number;
  pending: number;
  failed: number;
  totals: CurrencyTotals;
  failedTotals: CurrencyTotals;
  disputed: number;
  disputedTotals: CurrencyTotals;
  financials: FinancialSummary;
}


export interface DisputeChannelMetrics {
  sourceId: TransactionSourceId;
  total: number;
  open: number;
  resolved: number;
}

export interface DisputeTrendPoint {
  date: string;
  label: string;
  total: number;
  open: number;
  resolved: number;
  openBySource: Record<TransactionSourceId, number>;
  resolvedBySource: Record<TransactionSourceId, number>;
}

export interface DisputeResolutionSummary {
  total: number;
  open: number;
  resolved: number;
  resolutionRate: number | null;
  byChannel: DisputeChannelMetrics[];
  trend: DisputeTrendPoint[];
}

function emptySourceCounts(): Record<TransactionSourceId, number> {
  return Object.fromEntries(
    TRANSACTION_SOURCES.map((source) => [source.id, 0]),
  ) as Record<TransactionSourceId, number>;
}

export function computeDisputeResolution(
  transactions: TransactionRecord[],
  dateFrom: string,
  dateTo: string,
): DisputeResolutionSummary {
  const disputed = transactions.filter(
    (transaction) => transaction.dispute?.disputed,
  );
  const resolved = disputed.filter(
    (transaction) => transaction.dispute?.status === "resolved",
  );
  const open = disputed.filter(
    (transaction) => transaction.dispute?.status === "open",
  );
  const byChannel = TRANSACTION_SOURCES.map((source) => {
    const rows = disputed.filter(
      (transaction) => transaction.sourceId === source.id,
    );
    return {
      sourceId: source.id,
      total: rows.length,
      open: rows.filter(
        (transaction) => transaction.dispute?.status === "open",
      ).length,
      resolved: rows.filter(
        (transaction) => transaction.dispute?.status === "resolved",
      ).length,
    };
  });

  const start = parseDateInput(dateFrom);
  const end = parseDateInput(dateTo);
  const trend: DisputeTrendPoint[] = [];
  if (start && end && start.getTime() <= end.getTime()) {
    for (
      let cursor = new Date(start.getFullYear(), start.getMonth(), start.getDate());
      cursor.getTime() <= end.getTime();
      cursor = new Date(
        cursor.getFullYear(),
        cursor.getMonth(),
        cursor.getDate() + 1,
      )
    ) {
      const date = toDateInputValue(cursor);
      const rows = disputed.filter(
        (transaction) =>
          toDateInputValue(new Date(transaction.timestamp)) === date,
      );
      const openBySource = emptySourceCounts();
      const resolvedBySource = emptySourceCounts();
      for (const transaction of rows) {
        if (transaction.dispute?.status === "resolved") {
          resolvedBySource[transaction.sourceId] += 1;
        } else {
          openBySource[transaction.sourceId] += 1;
        }
      }
      trend.push({
        date,
        label: formatShortDate(date),
        total: rows.length,
        open: rows.filter(
          (transaction) => transaction.dispute?.status === "open",
        ).length,
        resolved: rows.filter(
          (transaction) => transaction.dispute?.status === "resolved",
        ).length,
        openBySource,
        resolvedBySource,
      });
    }
  }

  return {
    total: disputed.length,
    open: open.length,
    resolved: resolved.length,
    resolutionRate:
      disputed.length === 0 ? null : (resolved.length / disputed.length) * 100,
    byChannel,
    trend,
  };
}

export interface StatusDistribution {
  successful: number;
  pending: number;
  failed: number;
  total: number;
}

export interface DailyActivity {
  date: string;
  label: string;
  count: number;
  totals: CurrencyTotals;
}

function activityTypeId(label: string) {
  return (
    label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "unclassified"
  );
}

export interface HourlyTypeCount {
  id: string;
  label: string;
  count: number;
}

export interface HourlyActivity {
  hour: number;
  label: string;
  count: number;
  bySource: Record<TransactionSourceId, number>;
  types: HourlyTypeCount[];
}

export function computeHourlyActivity(
  transactions: TransactionRecord[],
): HourlyActivity[] {
  const hours = Array.from({ length: 24 }, (_, hour) => {
    const bySource = Object.fromEntries(
      TRANSACTION_SOURCES.map((source) => [source.id, 0]),
    ) as Record<TransactionSourceId, number>;
    return {
      hour,
      label: `${String(hour).padStart(2, "0")}:00`,
      count: 0,
      bySource,
      typeMap: new Map<string, { label: string; count: number }>(),
    };
  });

  for (const transaction of transactions) {
    const hour = new Date(transaction.timestamp).getHours();
    const entry = hours[hour];
    if (!entry) continue;
    entry.count += 1;
    entry.bySource[transaction.sourceId] += 1;
    const type = entry.typeMap.get(transaction.type) ?? {
      label: transaction.type,
      count: 0,
    };
    type.count += 1;
    entry.typeMap.set(transaction.type, type);
  }

  return hours.map((entry) => ({
    hour: entry.hour,
    label: entry.label,
    count: entry.count,
    bySource: entry.bySource,
    types: [...entry.typeMap.entries()]
      .map(([label, value]) => ({
        id: activityTypeId(label),
        label,
        count: value.count,
      }))
      .sort(
        (left, right) =>
          right.count - left.count || left.label.localeCompare(right.label),
      ),
  }));
}

export interface TransactionTypeMetrics {
  id: string;
  label: string;
  count: number;
  successful: number;
  pending: number;
  failed: number;
  successRate: number;
  failureRate: number | null;
  totals: CurrencyTotals;
  failedTotals: CurrencyTotals;
}

export function computeTransactionTypeMetrics(
  transactions: TransactionRecord[],
): TransactionTypeMetrics[] {
  const byType = new Map<string, TransactionRecord[]>();
  for (const transaction of transactions) {
    const rows = byType.get(transaction.type) ?? [];
    rows.push(transaction);
    byType.set(transaction.type, rows);
  }

  return [...byType.entries()]
    .map(([label, rows]) => {
      const successful = rows.filter(
        (transaction) => transaction.status === "successful",
      );
      const pending = rows.filter(
        (transaction) => transaction.status === "pending",
      );
      const failed = rows.filter(
        (transaction) => transaction.status === "failed",
      );
      const eligible = successful.length + failed.length;
      return {
        id: activityTypeId(label),
        label,
        count: rows.length,
        successful: successful.length,
        pending: pending.length,
        failed: failed.length,
        successRate: rows.length === 0 ? 0 : successful.length / rows.length,
        failureRate:
          eligible === 0 ? null : (failed.length / eligible) * 100,
        totals: rows.reduce<CurrencyTotals>(
          (accumulator, transaction) => addAmount(accumulator, transaction),
          emptyTotals(),
        ),
        failedTotals: failed.reduce<CurrencyTotals>(
          (accumulator, transaction) => addAmount(accumulator, transaction),
          emptyTotals(),
        ),
      };
    })
    .sort(
      (left, right) =>
        right.count - left.count || left.label.localeCompare(right.label),
    );
}

export interface FinancialMetric {
  totals: CurrencyTotals;
  /** Number of transactions that contributed a value for this metric. */
  count: number;
}

export interface FinancialSummary {
  revenue: FinancialMetric;
  commissions: FinancialMetric;
  fees: FinancialMetric;
  providerCosts: FinancialMetric;
  /** Revenue + commissions − attributable direct costs. */
  grossProfit: FinancialMetric;
}

export interface GrossMarginRate {
  currency: string;
  percent: number;
  incomeMinor: number;
  grossProfitMinor: number;
}

export interface MobileServiceMetrics {
  serviceId: TransactionServiceId;
  label: string;
  count: number;
  successful: number;
  pending: number;
  failed: number;
  successRate: number;
  failureRate: number;
  totals: CurrencyTotals;
  failedTotals: CurrencyTotals;
  financials: FinancialSummary;
}

export interface FailureSummary {
  failed: number;
  /** Finalised transactions: successful + failed. Pending is excluded. */
  eligible: number;
  total: number;
  /** Failed ÷ eligible × 100. Null when there are no finalised transactions. */
  rate: number | null;
  failedTotals: CurrencyTotals;
}

export interface DailyFailureActivity {
  date: string;
  label: string;
  failed: number;
  eligible: number;
  rate: number | null;
  failedTotals: CurrencyTotals;
  failedBySource: Record<TransactionSourceId, number>;
}

function emptyTotals(): CurrencyTotals {
  return {};
}

export function emptyFinancialMetric(): FinancialMetric {
  return { totals: emptyTotals(), count: 0 };
}

export function emptyFinancialSummary(): FinancialSummary {
  return {
    revenue: emptyFinancialMetric(),
    commissions: emptyFinancialMetric(),
    fees: emptyFinancialMetric(),
    providerCosts: emptyFinancialMetric(),
    grossProfit: emptyFinancialMetric(),
  };
}

function addFinancialValue(
  metric: FinancialMetric,
  value: number | undefined,
  transaction: TransactionRecord,
) {
  if (value === undefined) return;
  metric.count += 1;
  metric.totals[transaction.amount.currency] =
    (metric.totals[transaction.amount.currency] ?? 0) + value;
}

/**
 * Financial aggregation is deliberately conservative:
 * - only successful transactions can carry recognized financial values;
 * - fees are reported in their own metric and are not added to profit;
 * - gross profit is calculated only when income (revenue or commission) and
 *   provider cost are both present for the same transaction.
 */
export function aggregateFinancials(
  transactions: TransactionRecord[],
): FinancialSummary {
  const summary = emptyFinancialSummary();

  for (const transaction of transactions) {
    if (transaction.status !== "successful" || !transaction.financials) {
      continue;
    }

    const { revenueMinor, commissionMinor, feeMinor, providerCostMinor } =
      transaction.financials;

    addFinancialValue(summary.revenue, revenueMinor, transaction);
    addFinancialValue(summary.commissions, commissionMinor, transaction);
    addFinancialValue(summary.fees, feeMinor, transaction);
    addFinancialValue(summary.providerCosts, providerCostMinor, transaction);

    if (
      providerCostMinor !== undefined &&
      (revenueMinor !== undefined || commissionMinor !== undefined)
    ) {
      addFinancialValue(
        summary.grossProfit,
        (revenueMinor ?? 0) + (commissionMinor ?? 0) - providerCostMinor,
        transaction,
      );
    }
  }

  return summary;
}

/**
 * Gross margin uses total confirmed income (service revenue + commissions) as
 * the denominator. Currencies are never combined; a currency with no confirmed
 * income or profit is excluded.
 */
export function computeGrossMarginRates(
  summary: FinancialSummary,
): GrossMarginRate[] {
  if (summary.grossProfit.count === 0) return [];

  const currencies = new Set([
    ...Object.keys(summary.revenue.totals),
    ...Object.keys(summary.commissions.totals),
    ...Object.keys(summary.grossProfit.totals),
  ]);

  return [...currencies]
    .map((currency) => {
      const incomeMinor =
        (summary.revenue.totals[currency] ?? 0) +
        (summary.commissions.totals[currency] ?? 0);
      const grossProfitMinor =
        summary.grossProfit.totals[currency] ?? 0;

      if (incomeMinor <= 0) return null;

      return {
        currency,
        percent: (grossProfitMinor / incomeMinor) * 100,
        incomeMinor,
        grossProfitMinor,
      };
    })
    .filter((rate): rate is GrossMarginRate => rate !== null);
}


export interface FinancialBreakdownRow {
  id: string;
  label: string;
  totals: CurrencyTotals;
  count: number;
}

export interface FinancialBreakdowns {
  revenue: FinancialBreakdownRow[];
  commissions: FinancialBreakdownRow[];
  fees: FinancialBreakdownRow[];
  providerCosts: FinancialBreakdownRow[];
}

type FinancialField =
  | "revenueMinor"
  | "commissionMinor"
  | "feeMinor"
  | "providerCostMinor";

const FINANCIAL_CATEGORIES: Record<
  FinancialField,
  Array<{
    id: string;
    label: string;
    sourceId?: TransactionSourceId;
    serviceId?: TransactionServiceId;
  }>
> = {
  revenueMinor: [
    { id: "transfers", label: "Transfers", serviceId: "transfers" },
    { id: "baas", label: "BAAS system activities", sourceId: "baas" },
  ],
  commissionMinor: [
    { id: "airtime", label: "Airtime", serviceId: "airtime" },
    { id: "data", label: "Data subscriptions", serviceId: "data" },
    {
      id: "bill-payments",
      label: "Bill payments",
      serviceId: "bill-payments",
    },
  ],
  feeMinor: [{ id: "transfers", label: "Transfers", serviceId: "transfers" }],
  providerCostMinor: [
    { id: "airtime", label: "Airtime", serviceId: "airtime" },
    { id: "data", label: "Data subscriptions", serviceId: "data" },
    {
      id: "bill-payments",
      label: "Bill payments",
      serviceId: "bill-payments",
    },
  ],
};

function buildFinancialBreakdown(
  transactions: TransactionRecord[],
  field: FinancialField,
): FinancialBreakdownRow[] {
  return FINANCIAL_CATEGORIES[field].map((category) => {
    const rows = transactions.filter(
      (transaction) =>
        transaction.status === "successful" &&
        transaction.financials?.[field] !== undefined &&
        (!category.sourceId || transaction.sourceId === category.sourceId) &&
        (!category.serviceId || transaction.serviceId === category.serviceId),
    );
    const totals = rows.reduce<CurrencyTotals>((accumulator, transaction) => {
      const value = transaction.financials?.[field];
      if (value === undefined) return accumulator;
      accumulator[transaction.amount.currency] =
        (accumulator[transaction.amount.currency] ?? 0) + value;
      return accumulator;
    }, emptyTotals());

    return {
      id: category.id,
      label: category.label,
      totals,
      count: rows.length,
    };
  });
}

export function computeFinancialBreakdowns(
  transactions: TransactionRecord[],
): FinancialBreakdowns {
  return {
    revenue: buildFinancialBreakdown(transactions, "revenueMinor"),
    commissions: buildFinancialBreakdown(transactions, "commissionMinor"),
    fees: buildFinancialBreakdown(transactions, "feeMinor"),
    providerCosts: buildFinancialBreakdown(transactions, "providerCostMinor"),
  };
}

export function computeOverview(
  transactions: TransactionRecord[],
): ReportOverview {
  const totals: CurrencyTotals = {};
  const disputedTotals: CurrencyTotals = {};
  const disputedTransactions = transactions.filter(
    (transaction) => transaction.dispute?.disputed,
  );

  const overview = transactions.reduce<ReportOverview>(
    (current, transaction) => {
      current.total += 1;
      current[transaction.status] += 1;
      addAmount(totals, transaction);
      return current;
    },
    {
      total: 0,
      successful: 0,
      pending: 0,
      failed: 0,
      successRate: 0,
      totals,
      averageValue: {},
      disputed: disputedTransactions.length,
      disputedTotals,
    },
  );

  for (const transaction of disputedTransactions) {
    addAmount(disputedTotals, transaction);
  }

  overview.successRate =
    overview.total === 0 ? 0 : overview.successful / overview.total;
  overview.averageValue = Object.fromEntries(
    Object.entries(overview.totals).map(([currency, minor]) => [
      currency,
      Math.round(minor / overview.total),
    ]),
  );

  return overview;
}

export function computeSourceMetrics(
  transactions: TransactionRecord[],
): SourceMetrics[] {
  return TRANSACTION_SOURCES.map((source) => {
    const sourceTransactions = transactions.filter(
      (transaction) => transaction.sourceId === source.id,
    );
    const totals = sourceTransactions.reduce<CurrencyTotals>(
      (accumulator, transaction) => addAmount(accumulator, transaction),
      emptyTotals(),
    );
    const failedTotals = sourceTransactions
      .filter((transaction) => transaction.status === "failed")
      .reduce<CurrencyTotals>(
        (accumulator, transaction) => addAmount(accumulator, transaction),
        emptyTotals(),
      );
    const disputedTransactions = sourceTransactions.filter(
      (transaction) => transaction.dispute?.disputed,
    );
    const disputedTotals = disputedTransactions.reduce<CurrencyTotals>(
      (accumulator, transaction) => addAmount(accumulator, transaction),
      emptyTotals(),
    );

    return {
      sourceId: source.id,
      count: sourceTransactions.length,
      successful: sourceTransactions.filter(
        (transaction) => transaction.status === "successful",
      ).length,
      pending: sourceTransactions.filter(
        (transaction) => transaction.status === "pending",
      ).length,
      failed: sourceTransactions.filter(
        (transaction) => transaction.status === "failed",
      ).length,
      totals,
      failedTotals,
      disputed: disputedTransactions.length,
      disputedTotals,
      financials: aggregateFinancials(sourceTransactions),
    };
  });
}

export function computeMobileServiceMetrics(
  transactions: TransactionRecord[],
): MobileServiceMetrics[] {
  return MOBILE_BANKING_SERVICES.map((service) => {
    const serviceTransactions = transactions.filter(
      (transaction) =>
        transaction.sourceId === "mobile-banking" &&
        transaction.serviceId === service.id,
    );
    const successful = serviceTransactions.filter(
      (transaction) => transaction.status === "successful",
    ).length;
    const failed = serviceTransactions.filter(
      (transaction) => transaction.status === "failed",
    ).length;
    const totals = serviceTransactions.reduce<CurrencyTotals>(
      (accumulator, transaction) => addAmount(accumulator, transaction),
      emptyTotals(),
    );
    const failedTotals = serviceTransactions
      .filter((transaction) => transaction.status === "failed")
      .reduce<CurrencyTotals>(
        (accumulator, transaction) => addAmount(accumulator, transaction),
        emptyTotals(),
      );
    const eligible = successful + failed;

    return {
      serviceId: service.id,
      label: service.label,
      count: serviceTransactions.length,
      successful,
      pending: serviceTransactions.filter(
        (transaction) => transaction.status === "pending",
      ).length,
      failed,
      successRate:
        serviceTransactions.length === 0
          ? 0
          : successful / serviceTransactions.length,
      failureRate: eligible === 0 ? 0 : failed / eligible,
      totals,
      failedTotals,
      financials: aggregateFinancials(serviceTransactions),
    };
  });
}

export function computeFailureSummary(
  transactions: TransactionRecord[],
): FailureSummary {
  const failedTransactions = transactions.filter(
    (transaction) => transaction.status === "failed",
  );
  const finalised = transactions.filter(
    (transaction) =>
      transaction.status === "successful" || transaction.status === "failed",
  );
  const failedTotals = failedTransactions.reduce<CurrencyTotals>(
    (accumulator, transaction) => addAmount(accumulator, transaction),
    emptyTotals(),
  );

  return {
    failed: failedTransactions.length,
    eligible: finalised.length,
    total: transactions.length,
    rate:
      finalised.length === 0
        ? null
        : (failedTransactions.length / finalised.length) * 100,
    failedTotals,
  };
}

export function computeStatusDistribution(
  transactions: TransactionRecord[],
): StatusDistribution {
  const counts: Record<TransactionStatus, number> = {
    successful: 0,
    pending: 0,
    failed: 0,
  };

  for (const transaction of transactions) {
    counts[transaction.status] += 1;
  }

  return { ...counts, total: transactions.length };
}

export function computeDailyActivity(
  transactions: TransactionRecord[],
  filters: Pick<TransactionFilters, "dateFrom" | "dateTo">,
): DailyActivity[] {
  let start = filters.dateFrom ? parseDateInput(filters.dateFrom) : null;
  let end = filters.dateTo ? parseDateInput(filters.dateTo) : null;

  if (!start || !end) {
    const dates = transactions
      .map((transaction) => new Date(transaction.timestamp))
      .sort((left, right) => left.getTime() - right.getTime());

    start = start ?? dates[0] ?? null;
    end = end ?? dates[dates.length - 1] ?? null;
  }

  if (!start || !end) return [];
  if (start.getTime() > end.getTime()) {
    const swap = start;
    start = end;
    end = swap;
  }

  const byDay = new Map<string, { count: number; totals: CurrencyTotals }>();

  for (
    let cursor = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    cursor.getTime() <= end.getTime();
    cursor = new Date(
      cursor.getFullYear(),
      cursor.getMonth(),
      cursor.getDate() + 1,
    )
  ) {
    byDay.set(toDateInputValue(cursor), {
      count: 0,
      totals: emptyTotals(),
    });
  }

  for (const transaction of transactions) {
    const date = new Date(transaction.timestamp);
    const key = toDateInputValue(date);
    const entry = byDay.get(key);
    if (!entry) continue;
    entry.count += 1;
    addAmount(entry.totals, transaction);
  }

  return [...byDay.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([date, entry]) => ({
      date,
      label: formatShortDate(date),
      count: entry.count,
      totals: entry.totals,
    }));
}

export interface DailySourceActivity {
  date: string;
  label: string;
  total: number;
  bySource: Record<TransactionSourceId, number>;
}

export function computeDailySourceActivity(
  transactions: TransactionRecord[],
  filters: Pick<TransactionFilters, "dateFrom" | "dateTo">,
): DailySourceActivity[] {
  let start = filters.dateFrom ? parseDateInput(filters.dateFrom) : null;
  let end = filters.dateTo ? parseDateInput(filters.dateTo) : null;

  if (!start || !end) {
    const dates = transactions
      .map((transaction) => new Date(transaction.timestamp))
      .sort((left, right) => left.getTime() - right.getTime());
    start = start ?? dates[0] ?? null;
    end = end ?? dates[dates.length - 1] ?? null;
  }

  if (!start || !end) return [];
  if (start.getTime() > end.getTime()) {
    const swap = start;
    start = end;
    end = swap;
  }

  const emptyBySource = () =>
    Object.fromEntries(
      TRANSACTION_SOURCES.map((source) => [source.id, 0]),
    ) as Record<TransactionSourceId, number>;
  const byDay = new Map<
    string,
    { total: number; bySource: Record<TransactionSourceId, number> }
  >();

  for (
    let cursor = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    cursor.getTime() <= end.getTime();
    cursor = new Date(
      cursor.getFullYear(),
      cursor.getMonth(),
      cursor.getDate() + 1,
    )
  ) {
    byDay.set(toDateInputValue(cursor), {
      total: 0,
      bySource: emptyBySource(),
    });
  }

  for (const transaction of transactions) {
    const entry = byDay.get(
      toDateInputValue(new Date(transaction.timestamp)),
    );
    if (!entry) continue;
    entry.total += 1;
    entry.bySource[transaction.sourceId] += 1;
  }

  return [...byDay.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([date, entry]) => ({
      date,
      label: formatShortDate(date),
      total: entry.total,
      bySource: entry.bySource,
    }));
}

export function computeDailyFailureActivity(
  transactions: TransactionRecord[],
  filters: Pick<TransactionFilters, "dateFrom" | "dateTo">,
): DailyFailureActivity[] {
  let start = filters.dateFrom ? parseDateInput(filters.dateFrom) : null;
  let end = filters.dateTo ? parseDateInput(filters.dateTo) : null;

  if (!start || !end) {
    const dates = transactions
      .map((transaction) => new Date(transaction.timestamp))
      .sort((left, right) => left.getTime() - right.getTime());

    start = start ?? dates[0] ?? null;
    end = end ?? dates[dates.length - 1] ?? null;
  }

  if (!start || !end) return [];
  if (start.getTime() > end.getTime()) {
    const swap = start;
    start = end;
    end = swap;
  }

  const byDay = new Map<
    string,
    {
      failed: number;
      eligible: number;
      failedTotals: CurrencyTotals;
      failedBySource: Record<TransactionSourceId, number>;
    }
  >();

  for (
    let cursor = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    cursor.getTime() <= end.getTime();
    cursor = new Date(
      cursor.getFullYear(),
      cursor.getMonth(),
      cursor.getDate() + 1,
    )
  ) {
    byDay.set(toDateInputValue(cursor), {
      failed: 0,
      eligible: 0,
      failedTotals: emptyTotals(),
      failedBySource: emptySourceCounts(),
    });
  }

  for (const transaction of transactions) {
    const entry = byDay.get(toDateInputValue(new Date(transaction.timestamp)));
    if (!entry) continue;

    if (
      transaction.status === "successful" ||
      transaction.status === "failed"
    ) {
      entry.eligible += 1;
    }

    if (transaction.status === "failed") {
      entry.failed += 1;
      entry.failedBySource[transaction.sourceId] += 1;
      addAmount(entry.failedTotals, transaction);
    }
  }

  return [...byDay.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([date, entry]) => ({
      date,
      label: formatShortDate(date),
      failed: entry.failed,
      eligible: entry.eligible,
      rate: entry.eligible === 0 ? null : (entry.failed / entry.eligible) * 100,
      failedTotals: entry.failedTotals,
      failedBySource: entry.failedBySource,
    }));
}
