import type {
  TransactionServiceId,
  TransactionSourceId,
  TransactionStatus,
} from "@/features/transaction-reports/types";

export interface TransactionSourceConfig {
  id: TransactionSourceId;
  label: string;
  shortLabel: string;
  referencePrefix: string;
  description: string;
  /** Whether service/activity categories are confirmed for this source. */
  serviceModel: "confirmed" | "pending";
}

export interface TransactionServiceConfig {
  id: TransactionServiceId;
  label: string;
  shortLabel: string;
  description: string;
  sourceId?: TransactionSourceId;
}

/**
 * Initial sources observed for reporting. Additional sources can be added here
 * without changing the table/chart implementations.
 */
export const TRANSACTION_SOURCES: TransactionSourceConfig[] = [
  {
    id: "baas",
    label: "BAAS",
    shortLabel: "BAAS",
    referencePrefix: "BAAS",
    description:
      "Banking-as-a-Service transactions. Services and financial model pending discovery.",
    serviceModel: "pending",
  },
  {
    id: "mobile-banking",
    label: "Mobile Banking",
    shortLabel: "Mobile",
    referencePrefix: "MOB",
    description: "Transactions originating from mobile banking.",
    serviceModel: "confirmed",
  },
  {
    id: "pos",
    label: "POS",
    shortLabel: "POS",
    referencePrefix: "POS",
    description:
      "Point-of-sale transactions. Terminal identifiers, merchants and activity categories pending discovery.",
    serviceModel: "pending",
  },
  {
    id: "physical-bank",
    label: "Physical Bank",
    shortLabel: "Physical",
    referencePrefix: "PHB",
    description:
      "Transactions recorded at a physical branch. Activities and financial metrics pending discovery.",
    serviceModel: "pending",
  },
];

/** Confirmed Mobile Banking services. These must never be used by other sources. */
export const MOBILE_BANKING_SERVICES: TransactionServiceConfig[] = [
  {
    id: "airtime",
    label: "Airtime",
    shortLabel: "Airtime",
    description: "Airtime purchases.",
    sourceId: "mobile-banking",
  },
  {
    id: "data",
    label: "Data",
    shortLabel: "Data",
    description: "Data subscriptions.",
    sourceId: "mobile-banking",
  },
  {
    id: "bill-payments",
    label: "Bill Payments",
    shortLabel: "Bills",
    description: "Bill payment transactions.",
    sourceId: "mobile-banking",
  },
  {
    id: "transfers",
    label: "Transfers",
    shortLabel: "Transfers",
    description: "Mobile transfers.",
    sourceId: "mobile-banking",
  },
  {
    id: "other-services",
    label: "Other Services",
    shortLabel: "Other",
    description: "Other mobile service activity.",
    sourceId: "mobile-banking",
  },
];

export interface TransactionActivityTypeConfig {
  id: string;
  label: string;
  sourceId: TransactionSourceId;
}

/**
 * ILLUSTRATIVE ACTIVITY TYPES — NOT CONFIRMED PRODUCT CATEGORIES
 * --------------------------------------------------------------
 * These source-specific fixture labels exercise the Phase 5 transaction-type
 * reporting. They do not replace the product discovery still required for
 * BAAS, POS or Physical Bank.
 */
export const SOURCE_ACTIVITY_TYPES: Record<
  TransactionSourceId,
  TransactionActivityTypeConfig[]
> = {
  baas: [
    {
      id: "interbank-transfer",
      label: "Interbank Transfer",
      sourceId: "baas",
    },
    {
      id: "baas-collection",
      label: "BaaS Collection",
      sourceId: "baas",
    },
  ],
  "mobile-banking": MOBILE_BANKING_SERVICES.map((service) => ({
    id: service.id,
    label: service.label,
    sourceId: "mobile-banking",
  })),
  pos: [
    {
      id: "pos-withdrawal",
      label: "POS Withdrawal",
      sourceId: "pos",
    },
    {
      id: "pos-purchase",
      label: "POS Purchase",
      sourceId: "pos",
    },
  ],
  "physical-bank": [
    {
      id: "cash-withdrawal",
      label: "Cash Withdrawal",
      sourceId: "physical-bank",
    },
    {
      id: "cash-deposit",
      label: "Cash Deposit",
      sourceId: "physical-bank",
    },
    {
      id: "interbank-transfer",
      label: "Interbank Transfer",
      sourceId: "physical-bank",
    },
  ],
};

/**
 * BaaS, POS and Physical Banking activities are not modelled yet. Their
 * transactions remain attributable to their source but carry this neutral
 * service marker.
 */
export const UNCLASSIFIED_SERVICE: TransactionServiceConfig = {
  id: "unclassified",
  label: "Unclassified / pending discovery",
  shortLabel: "Unclassified",
  description: "Source activities await product discovery.",
};

export const TRANSACTION_STATUSES: Array<{
  value: TransactionStatus;
  label: string;
}> = [
  { value: "successful", label: "Successful" },
  { value: "pending", label: "Pending" },
  { value: "failed", label: "Failed" },
];

export function getSourceConfig(
  sourceId: TransactionSourceId,
): TransactionSourceConfig {
  return (
    TRANSACTION_SOURCES.find((source) => source.id === sourceId) ?? {
      id: sourceId,
      label: sourceId,
      shortLabel: sourceId,
      referencePrefix: sourceId,
      description: "Source details pending.",
      serviceModel: "pending",
    }
  );
}

export function getServiceConfig(
  serviceId: TransactionServiceId,
): TransactionServiceConfig {
  return (
    MOBILE_BANKING_SERVICES.find((service) => service.id === serviceId) ??
    (serviceId === "unclassified"
      ? UNCLASSIFIED_SERVICE
      : { ...UNCLASSIFIED_SERVICE, id: serviceId, label: serviceId })
  );
}

export function isMobileBankingService(
  serviceId: TransactionServiceId,
): boolean {
  return MOBILE_BANKING_SERVICES.some((service) => service.id === serviceId);
}

export function isTransactionSourceId(
  value: string,
): value is TransactionSourceId {
  return TRANSACTION_SOURCES.some((source) => source.id === value);
}
