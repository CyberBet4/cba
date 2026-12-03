import {
  getServiceConfig,
  getSourceConfig,
} from "@/features/transaction-reports/config/sources";
import { getFailureReason } from "@/features/transaction-reports/lib/failure";
import { maskAccount } from "@/features/transaction-reports/lib/format";
import type { TransactionRecord } from "@/features/transaction-reports/types";

function escapeCsvValue(value: string | number) {
  const text = String(value);
  if (/[",\n\r]/.test(text)) {
    return `"${text.replaceAll('"', '""')}"`;
  }
  return text;
}

const CSV_HEADERS = [
  "Source",
  "Service",
  "Source reference",
  "Internal ID",
  "Timestamp",
  "Type",
  "Status",
  "Customer",
  "Customer ID",
  "Account (masked)",
  "Description",
  "Amount (minor units)",
  "Currency",
  "Revenue (minor units)",
  "Commission (minor units)",
  "Fee (minor units)",
  "Provider cost (minor units)",
  "Failure reason",
  "Data classification",
] as const;

/**
 * Builds a CSV of the filtered records. Only confirmed financial values are
 * exported; missing values remain blank rather than being coerced to zero.
 */
export function buildTransactionsCsv(transactions: TransactionRecord[]) {
  const rows = transactions.map((transaction) => [
    getSourceConfig(transaction.sourceId).label,
    getServiceConfig(transaction.serviceId).label,
    transaction.sourceReference,
    transaction.id,
    transaction.timestamp,
    transaction.type,
    transaction.status,
    transaction.customerName,
    transaction.customerId,
    maskAccount(transaction.accountNumber),
    transaction.description,
    transaction.amount.minor,
    transaction.amount.currency,
    transaction.financials?.revenueMinor ?? "",
    transaction.financials?.commissionMinor ?? "",
    transaction.financials?.feeMinor ?? "",
    transaction.financials?.providerCostMinor ?? "",
    getFailureReason(transaction) ?? "",
    "Illustrative prototype",
  ]);

  return [CSV_HEADERS, ...rows]
    .map((row) => row.map(escapeCsvValue).join(","))
    .join("\r\n");
}

export function downloadTransactionsCsv(
  transactions: TransactionRecord[],
  fileNameDate = new Date(),
) {
  const blob = new Blob([buildTransactionsCsv(transactions)], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const date = [
    fileNameDate.getFullYear(),
    String(fileNameDate.getMonth() + 1).padStart(2, "0"),
    String(fileNameDate.getDate()).padStart(2, "0"),
  ].join("-");

  link.href = url;
  link.download = `cba-transactions-${date}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
