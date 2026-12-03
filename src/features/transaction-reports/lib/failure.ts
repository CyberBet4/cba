import { addAmount, type CurrencyTotals } from "@/features/transaction-reports/lib/format";
import { TRANSACTION_SOURCES } from "@/features/transaction-reports/config/sources";
import type {
  TransactionRecord,
  TransactionSourceId,
} from "@/features/transaction-reports/types";

/**
 * Failure reasons are read from source metadata when the source records one.
 * The current mock dataset does not record failure reasons, so this deliberately
 * returns nothing rather than inventing explanations.
 */
const FAILURE_REASON_KEYS = [
  "failure reason",
  "failure_reason",
  "failure code",
  "error code",
  "decline reason",
  "provider response",
  "error",
];

export function getFailureReason(
  transaction: TransactionRecord,
): string | null {
  if (transaction.status !== "failed") return null;

  for (const [key, value] of Object.entries(transaction.metadata)) {
    if (!value.trim()) continue;
    if (FAILURE_REASON_KEYS.includes(key.trim().toLowerCase())) {
      return value.trim();
    }
  }

  return null;
}

export interface FailureReasonMetric {
  reason: string;
  count: number;
  totals: CurrencyTotals;
}

export function aggregateFailureReasons(
  transactions: TransactionRecord[],
): FailureReasonMetric[] {
  const byReason = new Map<string, FailureReasonMetric>();

  for (const transaction of transactions) {
    if (transaction.status !== "failed") continue;

    const reason = getFailureReason(transaction);
    if (!reason) continue;

    const existing = byReason.get(reason);
    if (existing) {
      existing.count += 1;
      addAmount(existing.totals, transaction);
    } else {
      byReason.set(reason, {
        reason,
        count: 1,
        totals: { [transaction.amount.currency]: transaction.amount.minor },
      });
    }
  }

  return [...byReason.values()].sort(
    (left, right) => right.count - left.count,
  );
}

export interface FailureCodeMetric {
  code: string;
  message: string;
  count: number;
  totals: CurrencyTotals;
  bySource: Record<TransactionSourceId, number>;
}

export function aggregateFailureCodes(
  transactions: TransactionRecord[],
): FailureCodeMetric[] {
  const byCode = new Map<string, FailureCodeMetric>();

  for (const transaction of transactions) {
    if (transaction.status !== "failed" || !transaction.failure) continue;

    const { code, message } = transaction.failure;
    const key = `${code}\u0000${message}`;
    const existing = byCode.get(key);
    if (existing) {
      existing.count += 1;
      existing.bySource[transaction.sourceId] += 1;
      addAmount(existing.totals, transaction);
    } else {
      const bySource = Object.fromEntries(
        TRANSACTION_SOURCES.map((source) => [source.id, 0]),
      ) as Record<TransactionSourceId, number>;
      bySource[transaction.sourceId] = 1;
      byCode.set(key, {
        code,
        message,
        count: 1,
        totals: { [transaction.amount.currency]: transaction.amount.minor },
        bySource,
      });
    }
  }

  return [...byCode.values()].sort(
    (left, right) =>
      right.count - left.count || left.code.localeCompare(right.code),
  );
}
