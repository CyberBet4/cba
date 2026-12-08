import {
  ACCOUNT_CATEGORIES,
  MOBILE_SERVICES,
  TELLER_OPERATIONS,
  TRANSACTION_CHANNELS,
} from "@/features/reporting/config/categories";
import { MOBILE_APP_RELEASES } from "@/features/reporting/config/mobile-app";
import type {
  AccountCategoryId,
  AccountRecord,
  AccountType,
  ChannelTransaction,
  CustomerRecord,
  DisputeRecord,
  MobileAppPlatform,
  ProductRecord,
  ReportingAdapter,
  ReportingSnapshot,
  TierUpgradeRequest,
  TransactionChannelId,
  TransactionStatus,
} from "@/features/reporting/types";

/**
 * ILLUSTRATIVE REPORTING DATA — NOT PRODUCTION DATA
 * -------------------------------------------------
 * Local frontend fixtures only. No CBA endpoint, schema, product rule or
 * operational action is implied. All statuses and categories are illustrative
 * and must be confirmed during QA.
 */

const CUSTOMER_NAMES = [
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
  "D. Umeh",
  "B. Ali",
  "E. Chukwu",
  "G. Adeleke",
];

const PRODUCT_TYPES: Array<{ id: AccountType; label: string }> = [
  { id: "savings", label: "Savings" },
  { id: "current", label: "Current" },
  { id: "wallet", label: "Wallet" },
  { id: "loan", label: "Loan" },
];

const CURRENCY = "NGN";

/**
 * Deterministic category ranges keep the illustrative category totals stable:
 * 48 virtual, 64 savings, 56 current, 36 corporate current, 32 POS static and
 * 28 other accounts. They sum to the 264 account records.
 */
const ACCOUNT_CATEGORY_RANGES: Array<{
  id: AccountCategoryId;
  end: number;
}> = [
  { id: "virtual", end: 48 },
  { id: "savings", end: 112 },
  { id: "current", end: 168 },
  { id: "corporate-current", end: 204 },
  { id: "pos-static", end: 236 },
  { id: "other", end: 264 },
];

function accountCategoryForIndex(index: number): AccountCategoryId {
  return (
    ACCOUNT_CATEGORY_RANGES.find((range) => index < range.end)?.id ?? "other"
  );
}

function accountCategoryLabel(category: AccountCategoryId) {
  return (
    ACCOUNT_CATEGORIES.find((entry) => entry.id === category)?.label ?? category
  );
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

function daysAgo(days: number) {
  const today = new Date();
  return new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() - days,
    9 + (days % 8),
    (days * 7) % 60,
  );
}

function statusForIndex(index: number): TransactionStatus {
  const bucket = (index * 37 + 11) % 100;
  if (bucket < 70) return "successful";
  if (bucket < 90) return "pending";
  return "failed";
}

const MOBILE_DEVICE_MODELS: Record<MobileAppPlatform, string[]> = {
  android: [
    "Samsung Galaxy A54",
    "Tecno Camon 20",
    "Infinix Note 30",
    "Xiaomi Redmi Note 12",
  ],
  ios: ["iPhone 13", "iPhone 14", "iPhone 15", "iPhone SE (3rd gen)"],
};

const MOBILE_OS_VERSIONS: Record<MobileAppPlatform, string[]> = {
  android: ["Android 13", "Android 14", "Android 15"],
  ios: ["iOS 17.2", "iOS 17.5", "iOS 18.1"],
};

function mobileAppForIndex(index: number) {
  const platform: MobileAppPlatform = index % 5 < 3 ? "android" : "ios";
  const releaseBucket = index % 20;
  const releaseIndex =
    releaseBucket < 11
      ? 0
      : releaseBucket < 16
        ? 1
        : releaseBucket < 19
          ? 2
          : 3;
  const release = MOBILE_APP_RELEASES[platform][releaseIndex];
  const unknownVersion = index % 12 === 0;
  const models = MOBILE_DEVICE_MODELS[platform];
  const osVersions = MOBILE_OS_VERSIONS[platform];
  const lastVersionUpdateDays =
    [3, 22, 48, 78][releaseIndex] + (index % 6);
  const lastSeenDays = unknownVersion
    ? (index * 3) % 59
    : Math.min((index * 3) % 59, lastVersionUpdateDays);
  const lastSeen = daysAgo(lastSeenDays);
  const lastVersionUpdate = daysAgo(lastVersionUpdateDays);

  return {
    platform,
    version: unknownVersion ? null : release.version,
    buildNumber: unknownVersion ? null : release.buildNumber,
    deviceModel: models[index % models.length],
    osVersion: osVersions[index % osVersions.length],
    lastSeenAt: lastSeen.toISOString(),
    lastVersionUpdateAt: unknownVersion
      ? null
      : lastVersionUpdate.toISOString(),
  };
}

function customerPhone(index: number) {
  const first = String(3000000 + index * 137).slice(-3);
  const second = String(1000 + index * 37).slice(-4);
  return `+234 803 ${first} ${second}`;
}

function buildCustomers(): CustomerRecord[] {
  return Array.from({ length: 144 }, (_, index) => {
    const channel = TRANSACTION_CHANNELS[index % 5].id;
    const createdAt = daysAgo((index * 11) % 121);

    return {
      id: `customer_record_${pad(index + 1, 3)}`,
      customerId: `cus_${1000 + index}`,
      name: CUSTOMER_NAMES[index % CUSTOMER_NAMES.length],
      state: index % 8 === 0 ? "onboarding" : "registered",
      tier: 1 + (index % 3),
      channel,
      phone: customerPhone(index),
      mobileApp: mobileAppForIndex(index),
      createdAt: createdAt.toISOString(),
    };
  });
}

function buildProducts(): ProductRecord[] {
  return Array.from({ length: 12 }, (_, index) => {
    const type = PRODUCT_TYPES[index % PRODUCT_TYPES.length];
    const isDefault = index % 4 === 0;
    const active = index % 7 !== 0;
    const legacy = index % 9 === 0;
    const interestEnabled = type.id === "savings" || type.id === "loan";

    return {
      id: `product_${pad(index + 1, 3)}`,
      name: `${type.label} Product ${pad(index + 1, 2)}`,
      description: `Illustrative ${type.label.toLowerCase()} product configuration.`,
      type: type.id,
      accountingCode: `${type.id.toUpperCase()}-${pad(100 + index)}`,
      stampDutyEnabled: index % 3 === 0,
      stampDutyAmountMinor: index % 3 === 0 ? 5_000 : 0,
      camfEnabled: index % 4 === 0,
      camfAmountMinor: index % 4 === 0 ? 10_000 : 0,
      interestEnabled,
      interestRate: interestEnabled ? Number((2.5 + (index % 5) * 0.75).toFixed(2)) : null,
      isDefault,
      customName: isDefault ? `${type.label} Default` : "",
      negativeBalanceAllowed: type.id === "wallet" || index % 6 === 0,
      extraDocumentsRequired: type.id === "loan" || index % 5 === 0,
      legacy,
      active,
    };
  });
}

function buildAccounts(customers: CustomerRecord[]): AccountRecord[] {
  return Array.from({ length: 264 }, (_, index) => {
    const customer = customers[index % customers.length];
    const type = PRODUCT_TYPES[index % PRODUCT_TYPES.length].id;
    const category = accountCategoryForIndex(index);
    const createdAt = daysAgo((index * 7) % 121);

    return {
      id: `account_record_${pad(index + 1, 4)}`,
      accountNumber: String(2000000000 + ((index * 7919) % 799999999)),
      customerId: customer.customerId,
      customerName: customer.name,
      type,
      category,
      productName: `${accountCategoryLabel(category)} Product ${pad(
        (index % 12) + 1,
        2,
      )}`,
      status: index % 6 === 0 ? "inactive" : "active",
      currency: CURRENCY,
      createdAt: createdAt.toISOString(),
      openedChannel: customer.channel,
    };
  });
}

/**
 * Reuses the commission rates already present in the Transaction Reports
 * prototype: airtime 2.5%, data 4%, bill payments NGN 20.00. Commission is
 * recorded only for successful mobile transactions, matching the existing
 * illustrative model. These are fixtures, not production commission rules.
 */
function illustrativeCommissionMinor(
  typeId: string,
  channel: TransactionChannelId,
  status: TransactionStatus,
  amountMinor: number,
) {
  if (status !== "successful" || channel !== "mobile") return undefined;
  if (typeId === "airtime") return Math.round(amountMinor * 0.025);
  if (typeId === "data") return Math.round(amountMinor * 0.04);
  if (typeId === "bill-payments") return 2_000;
  return undefined;
}

function buildTransactions(
  accounts: AccountRecord[],
): ChannelTransaction[] {
  const transactions: ChannelTransaction[] = [];
  const sequences: Record<string, number> = {};
  let index = 0;

  for (let dayOffset = 89; dayOffset >= 0; dayOffset -= 1) {
    const perDay =
      12 + ((dayOffset * 7) % 5) - (dayOffset >= 60 ? 2 : dayOffset >= 30 ? 1 : 0);

    for (let slot = 0; slot < perDay; slot += 1) {
      const channel = TRANSACTION_CHANNELS[index % 5];
      const account = accounts[(index * 3) % accounts.length];
      const timestamp = daysAgo(dayOffset);
      timestamp.setHours(7 + (index % 12), (index * 7) % 60, 0, 0);
      const mobileService = MOBILE_SERVICES[
        Math.floor(index / 5) % MOBILE_SERVICES.length
      ];
      const tellerOperation = TELLER_OPERATIONS[
        Math.floor(index / 5) % TELLER_OPERATIONS.length
      ];
      const type =
        channel.categoryModel === "mobile-services"
          ? mobileService.label
          : channel.categoryModel === "teller-operations"
            ? tellerOperation.label
            : `${channel.shortLabel} transaction`;
      const typeId =
        channel.categoryModel === "mobile-services"
          ? mobileService.id
          : channel.categoryModel === "teller-operations"
            ? tellerOperation.id
            : "unclassified";
      const sequence = (sequences[channel.id] ?? 0) + 1;
      sequences[channel.id] = sequence;
      const amountMajor = 5_000 + ((index * 7_919) % 900_000);
      const amountMinor = amountMajor * 100 + (index % 100);
      const status = statusForIndex(index);
      const commissionMinor = illustrativeCommissionMinor(
        typeId,
        channel.id,
        status,
        amountMinor,
      );
      const dateKey = toDateKey(timestamp);

      transactions.push({
        id: `report_txn_${dateKey}_${pad(index + 1, 5)}`,
        reference: `${channel.referencePrefix}-${dateKey.replaceAll("-", "")}-${pad(sequence)}`,
        timestamp: timestamp.toISOString(),
        channel: channel.id,
        type,
        typeId,
        customerId: account.customerId,
        customerName: account.customerName,
        accountNumber: account.accountNumber,
        amount: {
          minor: amountMinor,
          currency: CURRENCY,
        },
        commission:
          commissionMinor === undefined
            ? undefined
            : { minor: commissionMinor, currency: CURRENCY },
        status,
        metadata:
          channel.categoryModel === "pending"
            ? { Classification: "Category pending discovery" }
            : {},
      });

      index += 1;
    }
  }

  return transactions;
}

function buildDisputes(transactions: ChannelTransaction[]): DisputeRecord[] {
  return Array.from({ length: 84 }, (_, index) => {
    const transaction = transactions[(index * 17) % transactions.length];
    const raised = new Date(transaction.timestamp);
    raised.setDate(raised.getDate() + (index % 3));
    const status =
      index % 5 === 0 ? "open" : index % 5 === 4 ? "pending" : "resolved";
    const resolved = status === "resolved" ? new Date(raised) : null;
    if (resolved) resolved.setDate(resolved.getDate() + 2 + (index % 5));

    return {
      id: `dispute_record_${pad(index + 1, 3)}`,
      reference: `DSP-${pad(1000 + index)}`,
      transactionReference: transaction.reference,
      channel: transaction.channel,
      customerName: transaction.customerName,
      dateRaised: raised.toISOString(),
      status,
      resolutionDate: resolved?.toISOString() ?? null,
    };
  });
}

function buildTierRequests(customers: CustomerRecord[]): TierUpgradeRequest[] {
  const channels: TransactionChannelId[] = ["mobile", "api", "pos", "ussd"];
  return Array.from({ length: 58 }, (_, index) => {
    const customer = customers[(index * 3) % customers.length];
    const submitted = daysAgo((index * 3) % 90);
    const status =
      index % 5 < 2 ? "approved" : index % 5 === 2 ? "declined" : "pending";
    const reviewed = status === "pending" ? null : new Date(submitted);
    if (reviewed) reviewed.setDate(reviewed.getDate() + 1 + (index % 4));

    return {
      id: `tier_request_${pad(index + 1, 3)}`,
      reference: `TIR-${pad(2000 + index)}`,
      customerId: customer.customerId,
      customerName: customer.name,
      currentTier: customer.tier,
      requestedTier: Math.min(3, customer.tier + 1),
      channel: channels[index % channels.length],
      submittedAt: submitted.toISOString(),
      status,
      reviewedAt: reviewed?.toISOString() ?? null,
    };
  });
}

function createSnapshot(): ReportingSnapshot {
  const customers = buildCustomers();
  const products = buildProducts();
  const accounts = buildAccounts(customers);
  const transactions = buildTransactions(accounts);

  return {
    generatedAt: new Date().toISOString(),
    transactions,
    disputes: buildDisputes(transactions),
    customers,
    tierRequests: buildTierRequests(customers),
    accounts,
    products,
  };
}

const SNAPSHOT = createSnapshot();

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export const mockReportingAdapter: ReportingAdapter = {
  async getSnapshot() {
    await delay(300);
    return SNAPSHOT;
  },
};
