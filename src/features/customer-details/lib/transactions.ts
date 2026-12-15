import type {
  CustomerDetailsData,
  UnifiedTransaction,
} from "@/features/customer-details/types";

/**
 * Builds the read-only unified view from the two existing record sources.
 * Banking records and savings records are kept as separate source systems;
 * this function only projects them into one table and never merges duplicate
 * references or creates a second ledger.
 */
export function buildUnifiedTransactions(
  data: CustomerDetailsData,
): UnifiedTransaction[] {
  const seen = new Set<string>();
  const rows: UnifiedTransaction[] = [];

  for (const transaction of data.bankingTransactions) {
    const key = `banking:${transaction.reference}`;
    if (seen.has(key)) continue;
    seen.add(key);
    rows.push({
      id: transaction.id,
      category: "banking",
      reference: transaction.reference,
      type: transaction.type,
      narration: transaction.narration,
      amount: transaction.amount,
      currency: transaction.currency,
      direction: transaction.direction,
      status: transaction.status,
      date: transaction.date,
      debitAccount: transaction.debitAccount,
      creditAccount: transaction.creditAccount,
      channel: transaction.channel,
      failureReason: transaction.failureReason,
    });
  }

  for (const transaction of data.savingsTransactions) {
    const key = `savings:${transaction.reference}`;
    if (seen.has(key)) continue;
    seen.add(key);
    rows.push({
      id: transaction.id,
      category: "savings",
      reference: transaction.reference,
      type: transaction.type,
      narration: transaction.narration,
      amount: transaction.amount,
      currency: transaction.currency,
      direction: transaction.direction,
      status: transaction.status,
      date: transaction.date,
      debitAccount: transaction.sourceAccount,
      creditAccount: transaction.destinationAccount,
      channel: transaction.channel,
      failureReason: transaction.failureReason,
      savings: transaction,
    });
  }

  return rows.sort(
    (left, right) =>
      new Date(right.date).getTime() - new Date(left.date).getTime() ||
      left.reference.localeCompare(right.reference),
  );
}

export function transactionStatusLabel(status: UnifiedTransaction["status"]) {
  if (status === "successful") return "Successful";
  if (status === "pending") return "Pending";
  return "Failed";
}
