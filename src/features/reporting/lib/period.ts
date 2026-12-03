import {
  parseDateInput,
  toDateInputValue,
  type CurrencyTotals,
} from "@/features/reporting/lib/format";

const DAY_MS = 86_400_000;

export interface ComparisonPeriod {
  days: number;
  previousFrom: string;
  previousTo: string;
  currentLabel: string;
  previousLabel: string;
}

export function formatPeriodLabel(from: string, to: string) {
  const start = parseDateInput(from);
  const end = parseDateInput(to);
  if (!start || !end) return `${from} – ${to}`;

  const date = (value: Date, includeYear: boolean) =>
    new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
      ...(includeYear ? { year: "numeric" } : {}),
    }).format(value);

  const sameYear = start.getFullYear() === end.getFullYear();
  return `${date(start, !sameYear)} – ${date(end, true)}`;
}

export function getComparisonPeriod(
  dateFrom: string,
  dateTo: string,
): ComparisonPeriod | null {
  const start = parseDateInput(dateFrom);
  const end = parseDateInput(dateTo);
  if (!start || !end || start.getTime() > end.getTime()) return null;

  const days = Math.round((end.getTime() - start.getTime()) / DAY_MS) + 1;
  const previousEnd = new Date(
    start.getFullYear(),
    start.getMonth(),
    start.getDate() - 1,
  );
  const previousStart = new Date(
    previousEnd.getFullYear(),
    previousEnd.getMonth(),
    previousEnd.getDate() - (days - 1),
  );

  return {
    days,
    previousFrom: toDateInputValue(previousStart),
    previousTo: toDateInputValue(previousEnd),
    currentLabel: formatPeriodLabel(dateFrom, dateTo),
    previousLabel: formatPeriodLabel(
      toDateInputValue(previousStart),
      toDateInputValue(previousEnd),
    ),
  };
}

export function percentageChange(
  current: number,
  previous: number,
): number | null {
  if (!Number.isFinite(current) || !Number.isFinite(previous)) return null;
  if (previous === 0) return null;
  return ((current - previous) / previous) * 100;
}

export function percentagePointChange(
  currentRate: number | null,
  previousRate: number | null,
): number | null {
  if (currentRate === null || previousRate === null) return null;
  return currentRate - previousRate;
}

export function comparableCurrencyTotals(
  current: CurrencyTotals,
  previous: CurrencyTotals,
): { currency: string; currentMinor: number; previousMinor: number } | null {
  const currentCurrencies = Object.keys(current);
  const previousCurrencies = Object.keys(previous);
  if (currentCurrencies.length !== 1 || previousCurrencies.length !== 1) {
    return null;
  }
  if (currentCurrencies[0] !== previousCurrencies[0]) return null;

  const currency = currentCurrencies[0];
  return {
    currency,
    currentMinor: current[currency] ?? 0,
    previousMinor: previous[currency] ?? 0,
  };
}

export type ChangeTone =
  | "positive"
  | "negative"
  | "neutral"
  | "unavailable";

export function getChangeTone(
  change: number | null,
  higherIsBetter = true,
): ChangeTone {
  if (change === null || !Number.isFinite(change)) return "unavailable";
  if (change === 0) return "neutral";
  const good = higherIsBetter ? change > 0 : change < 0;
  return good ? "positive" : "negative";
}

export function validateRange(dateFrom: string, dateTo: string) {
  const start = parseDateInput(dateFrom);
  const end = parseDateInput(dateTo);
  if (!start || !end) return "Enter a valid start and end date.";
  if (start.getTime() > end.getTime()) {
    return "The start date must be on or before the end date.";
  }
  if ((end.getTime() - start.getTime()) / DAY_MS > 366) {
    return "The date range cannot exceed 366 days.";
  }
  return null;
}

export function sanitiseReportingRange(range?: {
  from?: string;
  to?: string;
}) {
  const from = range?.from;
  const to = range?.to;
  if (!from || !to) return { dateFrom: undefined, dateTo: undefined };
  if (validateRange(from, to)) return { dateFrom: undefined, dateTo: undefined };
  return { dateFrom: from, dateTo: to };
}
