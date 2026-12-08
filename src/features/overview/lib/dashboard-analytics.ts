import {
  formatShortDate,
  parseDateInput,
  toDateInputValue,
} from "@/features/transaction-reports/lib/format";
import type { TransactionRecord } from "@/features/transaction-reports/types";

export type DashboardGranularity = "daily" | "weekly" | "monthly";

export interface DashboardActivityPoint {
  key: string;
  label: string;
  count: number;
}

function granularityForDays(days: number): DashboardGranularity {
  if (days <= 45) return "daily";
  if (days <= 120) return "weekly";
  return "monthly";
}

function bucketKey(date: Date, granularity: DashboardGranularity) {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  if (granularity === "monthly") {
    return toDateInputValue(new Date(start.getFullYear(), start.getMonth(), 1));
  }
  if (granularity === "weekly") {
    const offset = (start.getDay() + 6) % 7;
    start.setDate(start.getDate() - offset);
  }
  return toDateInputValue(start);
}

function bucketLabel(key: string, granularity: DashboardGranularity) {
  const date = parseDateInput(key);
  if (!date) return key;
  if (granularity === "monthly") {
    return new Intl.DateTimeFormat("en-GB", {
      month: "short",
      year: "numeric",
    }).format(date);
  }
  if (granularity === "weekly") return `w/c ${formatShortDate(key)}`;
  return formatShortDate(key);
}

export function computeDashboardActivity(
  transactions: TransactionRecord[],
  dateFrom: string,
  dateTo: string,
  days: number,
): { granularity: DashboardGranularity; points: DashboardActivityPoint[] } {
  const granularity = granularityForDays(days);
  const buckets = new Map<string, number>();
  const start = parseDateInput(dateFrom);
  const end = parseDateInput(dateTo);

  if (start && end) {
    for (
      let cursor = start;
      cursor.getTime() <= end.getTime();
      cursor = new Date(
        cursor.getFullYear(),
        cursor.getMonth(),
        cursor.getDate() + 1,
      )
    ) {
      const key = bucketKey(cursor, granularity);
      if (!buckets.has(key)) buckets.set(key, 0);
    }
  }

  for (const transaction of transactions) {
    const key = bucketKey(new Date(transaction.timestamp), granularity);
    if (buckets.has(key)) buckets.set(key, (buckets.get(key) ?? 0) + 1);
  }

  return {
    granularity,
    points: [...buckets.entries()]
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, count]) => ({
        key,
        label: bucketLabel(key, granularity),
        count,
      })),
  };
}
