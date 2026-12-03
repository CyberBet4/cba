import type {
  AccountCategoryId,
  AccountType,
  ReportingCategoryId,
  TierRequestStatus,
  TransactionChannelId,
} from "@/features/reporting/types";

export interface ChannelConfig {
  id: TransactionChannelId;
  label: string;
  shortLabel: string;
  description: string;
  referencePrefix: string;
  /** Only confirmed category models get a type breakdown. */
  categoryModel: "mobile-services" | "teller-operations" | "pending";
}

export const TRANSACTION_CHANNELS: ChannelConfig[] = [
  {
    id: "mobile",
    label: "Mobile Transactions",
    shortLabel: "Mobile",
    description: "Transactions initiated from the mobile banking channel.",
    referencePrefix: "MOB",
    categoryModel: "mobile-services",
  },
  {
    id: "pos",
    label: "POS Transactions",
    shortLabel: "POS",
    description:
      "Point-of-sale transactions. Terminal-level reporting awaits discovery.",
    referencePrefix: "POS",
    categoryModel: "pending",
  },
  {
    id: "api",
    label: "API Transactions (BaaS)",
    shortLabel: "API / BaaS",
    description:
      "Transactions initiated through API/BaaS integrations. Categories await discovery.",
    referencePrefix: "API",
    categoryModel: "pending",
  },
  {
    id: "ussd",
    label: "USSD Transactions",
    shortLabel: "USSD",
    description:
      "Transactions initiated through the USSD channel. Categories await discovery.",
    referencePrefix: "USSD",
    categoryModel: "pending",
  },
  {
    id: "teller",
    label: "Teller Transactions",
    shortLabel: "Teller",
    description:
      "Transactions recorded by tellers. Teller Operations is a breakdown of this channel.",
    referencePrefix: "TLR",
    categoryModel: "teller-operations",
  },
];

export const MOBILE_SERVICES = [
  { id: "transfers", label: "Transfers" },
  { id: "airtime", label: "Airtime" },
  { id: "data", label: "Data" },
  { id: "bill-payments", label: "Bill Payments" },
  { id: "other-services", label: "Other Services" },
] as const;

export const TELLER_OPERATIONS = [
  { id: "deposits", label: "Deposits" },
  { id: "withdrawals", label: "Withdrawals" },
  { id: "transfers", label: "Transfers" },
  { id: "cheques", label: "Cheques" },
] as const;

export const ACCOUNT_TYPES: Array<{ id: AccountType; label: string }> = [
  { id: "savings", label: "Savings" },
  { id: "current", label: "Current" },
  { id: "wallet", label: "Wallet" },
  { id: "loan", label: "Loan" },
];

export interface AccountCategoryConfig {
  id: AccountCategoryId;
  label: string;
  shortLabel: string;
  description: string;
}

/** Six reporting categories requested for the Accounts report. */
export const ACCOUNT_CATEGORIES: AccountCategoryConfig[] = [
  {
    id: "virtual",
    label: "Virtual Accounts",
    shortLabel: "Virtual",
    description:
      "Digitally issued accounts used for collections, wallets and virtual account references.",
  },
  {
    id: "savings",
    label: "Savings Accounts",
    shortLabel: "Savings",
    description:
      "Savings accounts held by individual customers for deposits and withdrawals.",
  },
  {
    id: "current",
    label: "Current Accounts",
    shortLabel: "Current",
    description:
      "Current accounts used for day-to-day transactional banking.",
  },
  {
    id: "corporate-current",
    label: "Corporate Current Accounts",
    shortLabel: "Corporate",
    description:
      "Current accounts held by business and corporate customers.",
  },
  {
    id: "pos-static",
    label: "POS Static Accounts",
    shortLabel: "POS Static",
    description:
      "Static accounts assigned to POS terminals and merchant collection points.",
  },
  {
    id: "other",
    label: "Other Accounts",
    shortLabel: "Other",
    description:
      "Accounts that do not fall into the five primary reporting categories.",
  },
];

export function getAccountCategoryConfig(id: AccountCategoryId) {
  return ACCOUNT_CATEGORIES.find((entry) => entry.id === id);
}

export const TIER_REQUEST_STATUSES: Array<{
  id: TierRequestStatus;
  label: string;
}> = [
  { id: "approved", label: "Approved" },
  { id: "declined", label: "Declined" },
  { id: "pending", label: "Pending review" },
];

export function getChannelConfig(channel: TransactionChannelId) {
  return (
    TRANSACTION_CHANNELS.find((entry) => entry.id === channel) ??
    TRANSACTION_CHANNELS[0]
  );
}

export interface ReportingCategoryConfig {
  id: ReportingCategoryId;
  title: string;
  description: string;
  href: string;
  /** Inventory categories do not use the global date filter for totals. */
  usesDateFilter: boolean;
}

export const REPORTING_CATEGORIES: ReportingCategoryConfig[] = [
  {
    id: "transactions",
    title: "Transactions",
    description:
      "Volume, value, channel performance and failure analysis across transaction channels.",
    href: "/reports/transactions/overview",
    usesDateFilter: true,
  },
  {
    id: "disputes",
    title: "Disputes",
    description:
      "Dispute activity by channel, status and resolution progress. Illustrative status model pending QA.",
    href: "/reports/disputes",
    usesDateFilter: true,
  },
  {
    id: "customers",
    title: "Customers",
    description:
      "Registered and onboarding customers, new registrations and tier requests.",
    href: "/reports/customers",
    usesDateFilter: true,
  },
  {
    id: "tier-upgrades",
    title: "Tier Upgrade Requests",
    description:
      "Tier upgrade request volume, status and originating channels. Illustrative status model pending QA.",
    href: "/reports/tier-upgrades",
    usesDateFilter: true,
  },
  {
    id: "accounts",
    title: "Accounts",
    description:
      "Account inventory, active/inactive mix and accounts created in the period.",
    href: "/reports/accounts",
    usesDateFilter: true,
  },
  {
    id: "products",
    title: "Products",
    description:
      "Product inventory and configuration summary. Current snapshot only.",
    href: "/reports/products",
    usesDateFilter: false,
  },
  {
    id: "teller-operations",
    title: "Teller Operations",
    description:
      "Deposits, withdrawals, transfers and cheque operations within Teller Transactions.",
    href: "/reports/teller-operations",
    usesDateFilter: true,
  },
];

export function getCategoryConfig(category: ReportingCategoryId) {
  return REPORTING_CATEGORIES.find((entry) => entry.id === category);
}
