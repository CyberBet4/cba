export type TransactionSourceId =
  | "baas"
  | "mobile-banking"
  | "pos"
  | "physical-bank";

export type TransactionStatus = "successful" | "pending" | "failed";

export type TransactionServiceId =
  | "airtime"
  | "data"
  | "bill-payments"
  | "transfers"
  | "other-services"
  | "unclassified";

export interface TransactionAmount {
  /** Minor units (kobo for NGN); avoids floating point totals. */
  minor: number;
  currency: string;
}

/**
 * Optional financial fields attached to a transaction. Monetary values are in
 * the transaction's currency and in minor units. A missing field means the
 * source/service has no confirmed value; it is not the same as zero.
 */
export interface TransactionFinancials {
  revenueMinor?: number;
  commissionMinor?: number;
  feeMinor?: number;
  providerCostMinor?: number;
}

export interface TransactionRecord {
  /** Internal CBA identifier, preserved separately from source reference. */
  id: string;
  sourceId: TransactionSourceId;
  /** Confirmed service/activity only where the source model supports it. */
  serviceId: TransactionServiceId;
  /** Reference assigned by the originating source system. */
  sourceReference: string;
  timestamp: string;
  type: string;
  accountNumber: string;
  customerId: string;
  customerName: string;
  description: string;
  amount: TransactionAmount;
  status: TransactionStatus;
  /** Present only where the prototype models a financial value. */
  financials?: TransactionFinancials;
  /** Illustrative response code and message; present only on failed records. */
  failure?: {
    code: string;
    message: string;
  };
  /** Source-specific fields; illustrative values in the prototype. */
  metadata: Record<string, string>;
  /**
   * Illustrative dispute marker. The prototype has no dispute status,
   * resolution or operational workflow model.
   */
  dispute?: {
    disputed: boolean;
    /** Illustrative reporting status only; not an operational workflow. */
    status?: "open" | "resolved";
  };
}

export interface TransactionFilters {
  dateFrom: string;
  dateTo: string;
  source: "all" | TransactionSourceId;
  service: "all" | TransactionServiceId;
  status: "all" | TransactionStatus;
  reference: string;
  account: string;
}

export interface TransactionReportData {
  transactions: TransactionRecord[];
  generatedAt: string;
}

/**
 * Adapter boundary for the eventual transaction reporting integration.
 * The proposed model is frontend-only; no endpoint, schema or sync rule is
 * implied. A real service can return filtered records and, later, aggregates.
 */
export interface TransactionReportsAdapter {
  getReport(filters: TransactionFilters): Promise<TransactionReportData>;
}
