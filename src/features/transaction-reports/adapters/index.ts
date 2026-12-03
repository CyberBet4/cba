import { mockTransactionReportsAdapter } from "@/features/transaction-reports/adapters/mock-transaction-reports-adapter";
import type { TransactionReportsAdapter } from "@/features/transaction-reports/types";

/**
 * INTEGRATION POINT
 * -----------------
 * Replace with the confirmed CBA transaction reporting service adapter.
 * No endpoint or aggregation contract is assumed by the UI.
 */
export const transactionReportsAdapter: TransactionReportsAdapter =
  mockTransactionReportsAdapter;
