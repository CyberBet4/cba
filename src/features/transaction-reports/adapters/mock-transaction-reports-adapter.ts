"use client";

import {
  getServiceConfig,
  MOBILE_BANKING_SERVICES,
  SOURCE_ACTIVITY_TYPES,
  TRANSACTION_SOURCES,
} from "@/features/transaction-reports/config/sources";
import { FAILURE_RESPONSE_CODES } from "@/features/transaction-reports/config/failures";
import type {
  TransactionFilters,
  TransactionFinancials,
  TransactionRecord,
  TransactionReportsAdapter,
  TransactionReportData,
  TransactionServiceId,
  TransactionSourceId,
  TransactionStatus,
} from "@/features/transaction-reports/types";

/**
 * ---------------------------------------------------------------------------
 * ILLUSTRATIVE TRANSACTION DATA — NOT PRODUCTION DATA
 * ---------------------------------------------------------------------------
 * The dataset is generated locally and is not connected to BAAS, Mobile
 * Banking, POS, Physical Bank or any CBA backend. It exists to exercise the
 * report UI, filters, charts and reconciliation behavior. No API, settlement
 * rule, synchronisation process or financial logic is implied.
 * ---------------------------------------------------------------------------
 */

export const MOCK_REPORT_ERROR_REFERENCE = "ERR-REPORT";
export const MOCK_CURRENCY = "NGN";

const CUSTOMER_FIXTURES = [
  "A. Okafor",
  "M. Bello",
  "C. Adeyemi",
  "T. Ibrahim",
  "N. Eze",
  "S. Balogun",
  "K. Musa",
  "O. Adebayo",
  "R. Nwosu",
  "F. Lawal",
  "J. Okonkwo",
  "H. Sani",
];

/**
 * Illustrative financial fields aligned to the reporting definitions:
 * revenue from transfers/BAAS, commissions from airtime/data/bills, transfer
 * fees, and provider costs for airtime/data/bills. These are fixture values,
 * not business rules. Loans are not present in the mock transaction data.
 */
function buildFinancials(
  amountMinor: number,
  serviceId: TransactionServiceId,
  sourceId: string,
): TransactionFinancials | undefined {
  if (sourceId === "baas") {
    return { revenueMinor: Math.round(amountMinor * 0.012) };
  }

  if (serviceId === "airtime") {
    return {
      commissionMinor: Math.round(amountMinor * 0.025),
      providerCostMinor: Math.round(amountMinor * 0.018),
    };
  }

  if (serviceId === "data") {
    return {
      commissionMinor: Math.round(amountMinor * 0.04),
      providerCostMinor: Math.round(amountMinor * 0.032),
    };
  }

  if (serviceId === "bill-payments") {
    return {
      commissionMinor: 2_000,
      providerCostMinor: 1_000,
    };
  }

  if (serviceId === "transfers") {
    return {
      revenueMinor: Math.round(amountMinor * 0.015),
      feeMinor: 5_000,
    };
  }

  return undefined;
}

function pad(value: number, length = 4) {
  return String(value).padStart(length, "0");
}

function toDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function statusForIndex(index: number): TransactionStatus {
  // Deterministic, source-agnostic mix so service-level rates are not all
  // identical. Fixture distribution only: roughly 70% successful, 20% pending,
  // 10% failed.
  const bucket = (index * 37 + 11) % 100;
  if (bucket < 70) return "successful";
  if (bucket < 90) return "pending";
  return "failed";
}

function failureForIndex(
  sourceId: TransactionSourceId,
  index: number,
  status: TransactionStatus,
) {
  if (status !== "failed") return undefined;
  const codes = FAILURE_RESPONSE_CODES[sourceId];
  const entry = codes[index % codes.length];
  return { code: entry.code, message: entry.message };
}

function createMockTransactions(): TransactionRecord[] {
  const today = new Date();
  const records: TransactionRecord[] = [];
  const sourceSequences: Record<string, number> = {};
  let index = 0;

  // Variable daily volume keeps the activity chart useful for review and makes
  // the previous 30-day period differ from the current one.
  for (let dayOffset = 89; dayOffset >= 0; dayOffset -= 1) {
    const perDay =
      5 +
      ((dayOffset * 7) % 5) -
      (dayOffset >= 60 ? 2 : dayOffset >= 30 ? 1 : 0);

    for (let slot = 0; slot < perDay; slot += 1) {
      const source = TRANSACTION_SOURCES[index % TRANSACTION_SOURCES.length];
      const timestamp = new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate() - dayOffset,
        8 + (index % 8),
        (index * 7) % 60,
        0,
        0,
      );
      const customer = CUSTOMER_FIXTURES[index % CUSTOMER_FIXTURES.length];
      const mobileService =
        source.id === "mobile-banking"
          ? MOBILE_BANKING_SERVICES[index % MOBILE_BANKING_SERVICES.length]
          : null;
      const serviceId: TransactionServiceId = mobileService
        ? mobileService.id
        : "unclassified";
      const activityTypes = SOURCE_ACTIVITY_TYPES[source.id];
      const activityType = activityTypes[index % activityTypes.length];
      const type = activityType.label;
      const amountMajor = 20_000 + ((index * 37_913) % 1_800_000);
      const amountMinor = amountMajor * 100 + (index % 100);
      const dateKey = toDateKey(timestamp);
      const sourceSequence = (sourceSequences[source.id] ?? 0) + 1;
      sourceSequences[source.id] = sourceSequence;
      const status = statusForIndex(index);
      const service = getServiceConfig(serviceId);

      records.push({
        id: `cba_txn_${dateKey}_${pad(index + 1, 5)}`,
        sourceId: source.id,
        serviceId,
        sourceReference: `${source.referencePrefix}-${dateKey.replaceAll("-", "")}-${pad(sourceSequence)}`,
        timestamp: timestamp.toISOString(),
        type,
        accountNumber: String(1000000000 + ((index * 7919) % 899999999)),
        customerId: `cus_${1000 + (index % CUSTOMER_FIXTURES.length)}`,
        customerName: customer,
        description: `${type} — ${customer}`,
        amount: { minor: amountMinor, currency: MOCK_CURRENCY },
        status,
        financials:
          status === "successful"
            ? buildFinancials(amountMinor, serviceId, source.id)
            : undefined,
        failure: failureForIndex(source.id, index, status),
        metadata:
          source.id === "mobile-banking"
            ? { Channel: "Mobile app", Service: service.label }
            : { Classification: "Illustrative activity type" },
        // Illustrative dispute marker only. No dispute status or resolution
        // workflow is modelled in the transaction-report fixtures.
        dispute:
          index % 23 === 0
            ? { disputed: true, status: index % 3 === 0 ? "open" : "resolved" }
            : undefined,
      });

      index += 1;
    }
  }

  return records;
}

const MOCK_TRANSACTIONS = createMockTransactions();

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function localDateKey(timestamp: string) {
  return toDateKey(new Date(timestamp));
}

async function getReport(filters: TransactionFilters): Promise<TransactionReportData> {
  await delay(350 + Math.random() * 200);

  if (
    filters.reference.trim().toUpperCase() === MOCK_REPORT_ERROR_REFERENCE
  ) {
    throw new Error(
      "The reports service could not be reached. This is a prototype error state.",
    );
  }

  const reference = filters.reference.trim().toLowerCase();
  const account = filters.account.trim().toLowerCase();

  const transactions = MOCK_TRANSACTIONS.filter((transaction) => {
    const dateKey = localDateKey(transaction.timestamp);

    if (filters.dateFrom && dateKey < filters.dateFrom) return false;
    if (filters.dateTo && dateKey > filters.dateTo) return false;
    if (filters.source !== "all" && transaction.sourceId !== filters.source) {
      return false;
    }
    if (filters.service !== "all" && transaction.serviceId !== filters.service) {
      return false;
    }
    if (filters.status !== "all" && transaction.status !== filters.status) {
      return false;
    }
    if (
      reference &&
      !transaction.sourceReference.toLowerCase().includes(reference) &&
      !transaction.id.toLowerCase().includes(reference)
    ) {
      return false;
    }
    if (
      account &&
      !transaction.accountNumber.includes(account) &&
      !transaction.customerId.toLowerCase().includes(account) &&
      !transaction.customerName.toLowerCase().includes(account)
    ) {
      return false;
    }

    return true;
  });

  return {
    transactions,
    generatedAt: new Date().toISOString(),
  };
}

export const mockTransactionReportsAdapter: TransactionReportsAdapter = {
  getReport,
};
