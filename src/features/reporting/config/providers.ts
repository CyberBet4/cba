import type {
  ProviderConfig,
  ProviderHealthStatus,
  ProviderRefreshFrequency,
  ProviderReportingPeriod,
  ProviderServiceCategory,
} from "@/features/reporting/types";

/**
 * Illustrative provider inventory supplied for the prototype. Names,
 * classifications and duplicate configurations are preserved exactly.
 */
export const PROVIDER_CONFIGS: ProviderConfig[] = [
  { id: "buypower", name: "BUYPOWER", category: "unclassified", availability: "available" },
  { id: "interswitch-1", name: "INTERSWITCH — 1", category: "unclassified", availability: "unknown" },
  {
    id: "monnify",
    name: "MONNIFY",
    category: "disbursements",
    services: ["Name Enquiry", "Single Transfer", "TSQ"],
    availability: "available",
  },
  { id: "nibss-fbn", name: "NIBSS-FBN", category: "bank-transfer", availability: "available" },
  { id: "ninepsb", name: "NINEPSB", category: "bank-transfer", availability: "available" },
  { id: "nibsseasypay", name: "NIBSSEASYPAY", category: "unclassified", availability: "available" },
  { id: "opay", name: "OPAY", category: "unclassified", availability: "unavailable" },
  { id: "remita", name: "REMITA", category: "bank-transfer", availability: "available" },
  { id: "thermolinks-1", name: "THERMOLINKS — 1", category: "unclassified", availability: "unknown" },
  { id: "vtpass", name: "VTPASS", category: "unclassified", availability: "available" },
  { id: "zenith", name: "ZENITH", category: "bank-transfer", availability: "available" },
  { id: "bleeprs", name: "BLEEPRS", category: "sms", availability: "available" },
  { id: "dojah", name: "DOJAH", category: "unclassified", availability: "available" },
  { id: "firstcentral", name: "FIRSTCENTRAL", category: "unclassified", availability: "available" },
  {
    id: "huggingface",
    name: "HUGGINGFACE",
    category: "ocr",
    availability: "available",
  },
  {
    id: "hydrogen",
    name: "HYDROGEN",
    category: "bank-transfer",
    services: ["Name Enquiry", "Transfer", "TSQ", "Settlement Balance"],
    availability: "available",
  },
  { id: "icell", name: "ICELL", category: "sms", availability: "available" },
  { id: "interswitch-2", name: "INTERSWITCH — 2", category: "unclassified", availability: "unknown" },
  { id: "irecharge", name: "IRECHARGE", category: "vas", availability: "available" },
  { id: "mkel", name: "MKEL", category: "unclassified", availability: "unknown" },
  {
    id: "mockidentity",
    name: "MOCKIDENTITY",
    category: "identity-verification",
    services: ["BVN Lookup", "NIN Lookup"],
    availability: "available",
  },
  { id: "nibss-uba", name: "NIBSS_UBA", category: "bank-transfer", availability: "available" },
  { id: "nibssnps", name: "NIBSSNPS", category: "bank-transfer", availability: "available" },
  { id: "nip-fcmb", name: "NIP-FCMB", category: "bank-transfer", availability: "available" },
  { id: "paddleocr", name: "PADDLEOCR", category: "ocr", availability: "available" },
  { id: "payaza", name: "PAYAZA", category: "card-collection", availability: "available" },
  { id: "prembly", name: "PREMBLY", category: "unclassified", availability: "unknown" },
  {
    id: "thermolinks-2",
    name: "THERMOLINKS — 2",
    category: "sms",
    availability: "available",
  },
  { id: "transferbridge", name: "TRANSFERBRIDGE", category: "bank-transfer", availability: "available" },
  { id: "vfd", name: "VFD", category: "bank-transfer", availability: "available" },
  { id: "youverify", name: "YOUVERIFY", category: "facial-verification", availability: "available" },
];

/**
 * Illustrative configuration values only. Production thresholds require
 * confirmation against confirmed provider service levels.
 */
export const PROVIDER_HEALTH_THRESHOLDS = {
  minSuccessRatePct: 97,
  maxAvgResponseTimeMs: 1500,
  outageConsecutiveFailures: 4,
  minRequestsForEvaluation: 1,
} as const;

export const PROVIDER_CATEGORY_LABELS: Record<ProviderServiceCategory, string> = {
  "bank-transfer": "Bank Transfer",
  disbursements: "Disbursements",
  vas: "VAS",
  "card-collection": "Card Collection",
  "identity-verification": "Identity Verification",
  "facial-verification": "Facial Verification",
  ocr: "OCR / Document Processing",
  sms: "SMS",
  unclassified: "Unclassified",
};

export const PROVIDER_CATEGORY_OPTIONS: Array<{
  id: ProviderServiceCategory;
  label: string;
}> = (
  Object.keys(PROVIDER_CATEGORY_LABELS) as ProviderServiceCategory[]
).map((id) => ({ id, label: PROVIDER_CATEGORY_LABELS[id] }));

export const PROVIDER_HEALTH_LABELS: Record<ProviderHealthStatus, string> = {
  healthy: "Healthy",
  degraded: "Degraded",
  unavailable: "Unavailable",
  "no-data": "No Data",
};

export const PROVIDER_HEALTH_ORDER: ProviderHealthStatus[] = [
  "healthy",
  "degraded",
  "unavailable",
  "no-data",
];

export const PROVIDER_HEALTH_COLORS: Record<ProviderHealthStatus, string> = {
  healthy: "var(--success)",
  degraded: "var(--warning)",
  unavailable: "var(--destructive)",
  "no-data": "var(--muted-foreground)",
};

export const PROVIDER_HEALTH_OPTIONS: Array<{
  id: ProviderHealthStatus;
  label: string;
}> = PROVIDER_HEALTH_ORDER.map((id) => ({
  id,
  label: PROVIDER_HEALTH_LABELS[id],
}));

export const PROVIDER_PERIOD_OPTIONS: Array<{
  id: ProviderReportingPeriod;
  label: string;
  minutes?: number;
}> = [
  { id: "30m", label: "Last 30 minutes", minutes: 30 },
  { id: "1h", label: "Last 1 hour", minutes: 60 },
  { id: "6h", label: "Last 6 hours", minutes: 360 },
  { id: "24h", label: "Last 24 hours", minutes: 1440 },
  { id: "custom", label: "Custom range" },
];

export const PROVIDER_REFRESH_OPTIONS: Array<{
  id: ProviderRefreshFrequency;
  label: string;
  minutes: number;
}> = [
  { id: "30m", label: "Every 30 minutes", minutes: 30 },
  { id: "1h", label: "Every 1 hour", minutes: 60 },
  { id: "2h", label: "Every 2 hours", minutes: 120 },
  { id: "4h", label: "Every 4 hours", minutes: 240 },
  { id: "1d", label: "Every 1 day", minutes: 1440 },
];

export const PROVIDER_FAILURE_REASON_COLORS = [
  "var(--destructive)",
  "var(--warning)",
  "var(--foreground)",
  "var(--muted-foreground)",
  "var(--ring)",
  "var(--primary)",
];

export const PROVIDER_CATEGORY_METRIC_LABELS: Partial<
  Record<
    ProviderServiceCategory,
    {
      successful?: string;
      failed?: string;
      pending?: string;
      total?: string;
      rate?: string;
      time?: string;
    }
  >
> = {
  "bank-transfer": {
    successful: "Successful transfers",
    failed: "Failed transfers",
    pending: "Pending transfers",
    rate: "Success rate",
    time: "Response time",
  },
  disbursements: {
    successful: "Successful disbursements",
    failed: "Failed disbursements",
    pending: "Pending disbursements",
  },
  vas: {
    successful: "Successful purchases",
    failed: "Failed purchases",
    pending: "Pending transactions",
  },
  "card-collection": {
    successful: "Successful collections",
    failed: "Declined payments",
    rate: "Failure rate",
  },
  "identity-verification": {
    successful: "Successful lookups",
    failed: "Failed lookups",
    time: "Response time",
  },
  "facial-verification": {
    successful: "Successful verifications",
    failed: "Failed verifications",
    time: "Response time",
  },
  ocr: {
    successful: "Successful extractions",
    failed: "Failed extractions",
    time: "Processing time",
  },
  sms: {
    total: "Messages submitted",
    successful: "Delivered",
    failed: "Failed",
    rate: "Delivery rate",
  },
};

export const PROVIDER_AVAILABILITY_LABELS = {
  available: "Available",
  unavailable: "Unavailable",
  unknown: "Unknown",
} as const;
