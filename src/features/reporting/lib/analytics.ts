import {
  ACCOUNT_CATEGORIES,
  ACCOUNT_TYPES,
  MOBILE_SERVICES,
  TELLER_OPERATIONS,
  TRANSACTION_CHANNELS,
  TIER_REQUEST_STATUSES,
} from "@/features/reporting/config/categories";
import {
  formatShortDate,
  localDateKey,
  parseDateInput,
  toDateInputValue,
  type CurrencyTotals,
} from "@/features/reporting/lib/format";
import { getComparisonPeriod, comparableCurrencyTotals, percentageChange } from "@/features/reporting/lib/period";
import type {
  AccountCategoryId,
  AccountRecord,
  AccountType,
  ChannelTransaction,
  CustomerRecord,
  DisputeRecord,
  DisputeStatus,
  ProductRecord,
  ReportingAmount,
  ReportingSnapshot,
  TierRequestStatus,
  TierUpgradeRequest,
  TransactionChannelId,
  TransactionStatus,
} from "@/features/reporting/types";

export interface DailyPoint {
  date: string;
  label: string;
  count: number;
  totals: CurrencyTotals;
}

export interface BreakdownItem {
  id: string;
  label: string;
  count: number;
  totals?: CurrencyTotals;
}

export interface ChannelSummary {
  channel: TransactionChannelId;
  label: string;
  count: number;
  totals: CurrencyTotals;
  successful: number;
  pending: number;
  failed: number;
  successRate: number;
  failedRate: number | null;
  failedTotals: CurrencyTotals;
}

export interface FailureSummary {
  failed: number;
  eligible: number;
  total: number;
  rate: number | null;
  failedTotals: CurrencyTotals;
}

export interface FailureTypeMetric {
  id: string;
  label: string;
  total: number;
  failed: number;
  failureRate: number | null;
  failedTotals: CurrencyTotals;
}

export interface FailureDailyPoint {
  date: string;
  label: string;
  failed: number;
  eligible: number;
  rate: number | null;
  failedTotals: CurrencyTotals;
}

export interface DisputeSummary {
  total: number;
  open: number;
  resolved: number;
  pending: number;
  byChannel: BreakdownItem[];
  byStatus: BreakdownItem[];
  trend: DailyPoint[];
}

export interface CustomerSummary {
  registered: number;
  onboarding: number;
  newCustomers: number;
  tierRequests: number;
  registrationTrend: DailyPoint[];
  stateBreakdown: BreakdownItem[];
  tierStatus: BreakdownItem[];
  tierChannels: BreakdownItem[];
}

export interface TierRequestSummary {
  total: number;
  approved: number;
  declined: number;
  pending: number;
  byStatus: BreakdownItem[];
  byChannel: BreakdownItem[];
  trend: DailyPoint[];
}

export interface AccountSummary {
  total: number;
  active: number;
  inactive: number;
  created: number;
  createdTrend: DailyPoint[];
  byType: BreakdownItem[];
  byCategory: BreakdownItem[];
  byChannel: BreakdownItem[];
}

export interface AccountCategoryBreakdown {
  id: AccountCategoryId;
  label: string;
  shortLabel: string;
  description: string;
  total: number;
  active: number;
  inactive: number;
  /** Percentage of the report total, 0–100. */
  share: number;
}

export interface AccountReportingSummary {
  total: number;
  active: number;
  inactive: number;
  categories: AccountCategoryBreakdown[];
}

export interface AccountActivityType {
  id: string;
  label: string;
  count: number;
  totals: CurrencyTotals;
}

export interface AccountCategoryActivitySummary {
  total: number;
  totals: CurrencyTotals;
  accountsWithActivity: number;
  types: AccountActivityType[];
  trend: DailyPoint[];
}

export type CommissionTrendGranularity = "daily" | "weekly" | "monthly";

export interface CommissionCategoryMetric {
  id: AccountCategoryId;
  label: string;
  shortLabel: string;
  totals: CurrencyTotals;
  minor: number;
  /** Percentage of total commission, 0–100. */
  share: number;
}

export interface CommissionTrendPoint {
  date: string;
  label: string;
  totals: CurrencyTotals;
  minor: number;
}

export interface CommissionAccountPerformance {
  accountNumber: string;
  customerName: string;
  category: AccountCategoryId;
  categoryLabel: string;
  totals: CurrencyTotals;
  minor: number;
  /** All transactions for the account in the selected period. */
  transactionCount: number;
}

export interface AccountCommissionSummary {
  total: CurrencyTotals;
  totalMinor: number;
  /** Single reporting currency, or null when totals contain mixed currencies. */
  currency: string | null;
  commissionTransactions: number;
  accountsWithCommission: number;
  categories: CommissionCategoryMetric[];
  trend: CommissionTrendPoint[];
  /** Accounts with recorded commission, ranked highest to lowest. */
  accounts: CommissionAccountPerformance[];
  trendGranularity: CommissionTrendGranularity;
}

export interface CommissionChannelMetric {
  channel: TransactionChannelId;
  label: string;
  shortLabel: string;
  totals: CurrencyTotals;
  minor: number;
  share: number;
  transactionCount: number;
}

export interface CommissionRecordRow {
  id: string;
  reference: string;
  accountNumber: string;
  customerName: string;
  category: AccountCategoryId;
  categoryLabel: string;
  channel: TransactionChannelId;
  channelLabel: string;
  type: string;
  timestamp: string;
  commission: ReportingAmount;
}

export interface CommissionReportSummary {
  totalAllTime: CurrencyTotals;
  totalAllTimeMinor: number;
  period: AccountCommissionSummary;
  previous: AccountCommissionSummary | null;
  change: number | null;
  highestCategory: CommissionCategoryMetric | null;
  channels: CommissionChannelMetric[];
  records: CommissionRecordRow[];
  currency: string | null;
}

export interface ProductSummary {
  total: number;
  active: number;
  inactive: number;
  default: number;
  byType: BreakdownItem[];
}

export interface TellerOperationSummary {
  id: string;
  label: string;
  count: number;
  totals: CurrencyTotals;
}

export interface TellerSummary {
  total: number;
  totals: CurrencyTotals;
  operations: TellerOperationSummary[];
  trend: DailyPoint[];
}

function emptyTotals(): CurrencyTotals {
  return {};
}

function addAmount(totals: CurrencyTotals, transaction: ChannelTransaction) {
  totals[transaction.amount.currency] =
    (totals[transaction.amount.currency] ?? 0) + transaction.amount.minor;
}

export function inRange(timestamp: string, dateFrom: string, dateTo: string) {
  const key = localDateKey(timestamp);
  return key >= dateFrom && key <= dateTo;
}

export function filterTransactions(
  transactions: ChannelTransaction[],
  dateFrom: string,
  dateTo: string,
  channel?: TransactionChannelId,
) {
  return transactions.filter(
    (transaction) =>
      (!channel || transaction.channel === channel) &&
      inRange(transaction.timestamp, dateFrom, dateTo),
  );
}

export function filterDisputes(
  disputes: DisputeRecord[],
  dateFrom: string,
  dateTo: string,
) {
  return disputes.filter((dispute) =>
    inRange(dispute.dateRaised, dateFrom, dateTo),
  );
}

export function filterCustomers(
  customers: CustomerRecord[],
  dateFrom: string,
  dateTo: string,
) {
  return customers.filter((customer) =>
    inRange(customer.createdAt, dateFrom, dateTo),
  );
}

export function filterTierRequests(
  requests: TierUpgradeRequest[],
  dateFrom: string,
  dateTo: string,
) {
  return requests.filter((request) =>
    inRange(request.submittedAt, dateFrom, dateTo),
  );
}

export function filterAccounts(
  accounts: AccountRecord[],
  dateFrom: string,
  dateTo: string,
) {
  return accounts.filter((account) =>
    inRange(account.createdAt, dateFrom, dateTo),
  );
}

function dailyRange(
  from: string,
  to: string,
  build: (date: string) => DailyPoint,
) {
  const start = new Date(`${from}T00:00:00`);
  const end = new Date(`${to}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return [];

  const days: DailyPoint[] = [];
  for (
    let cursor = start;
    cursor.getTime() <= end.getTime();
    cursor = new Date(
      cursor.getFullYear(),
      cursor.getMonth(),
      cursor.getDate() + 1,
    )
  ) {
    days.push(build(toDateInputValue(cursor)));
  }
  return days;
}

export function dailyTransactionSeries(
  transactions: ChannelTransaction[],
  dateFrom: string,
  dateTo: string,
) {
  const byDay = new Map<string, DailyPoint>();
  const days = dailyRange(dateFrom, dateTo, (date) => ({
    date,
    label: formatShortDate(date),
    count: 0,
    totals: emptyTotals(),
  }));
  for (const day of days) byDay.set(day.date, day);

  for (const transaction of transactions) {
    const entry = byDay.get(localDateKey(transaction.timestamp));
    if (!entry) continue;
    entry.count += 1;
    addAmount(entry.totals, transaction);
  }

  return days;
}

function countDaily(
  records: Array<{ timestamp: string }>,
  dateFrom: string,
  dateTo: string,
) {
  const byDay = new Map<string, DailyPoint>();
  const days = dailyRange(dateFrom, dateTo, (date) => ({
    date,
    label: formatShortDate(date),
    count: 0,
    totals: emptyTotals(),
  }));
  for (const day of days) byDay.set(day.date, day);

  for (const record of records) {
    const entry = byDay.get(localDateKey(record.timestamp));
    if (entry) entry.count += 1;
  }

  return days;
}

export function computeChannelSummary(
  transactions: ChannelTransaction[],
  channel: TransactionChannelId,
): ChannelSummary {
  const channelTransactions = transactions.filter(
    (transaction) => transaction.channel === channel,
  );
  const successful = channelTransactions.filter(
    (transaction) => transaction.status === "successful",
  ).length;
  const pending = channelTransactions.filter(
    (transaction) => transaction.status === "pending",
  ).length;
  const failedTransactions = channelTransactions.filter(
    (transaction) => transaction.status === "failed",
  );
  const failed = failedTransactions.length;
  const eligible = successful + failed;
  const totals = channelTransactions.reduce<CurrencyTotals>(
    (accumulator, transaction) => {
      addAmount(accumulator, transaction);
      return accumulator;
    },
    emptyTotals(),
  );
  const failedTotals = failedTransactions.reduce<CurrencyTotals>(
    (accumulator, transaction) => {
      addAmount(accumulator, transaction);
      return accumulator;
    },
    emptyTotals(),
  );

  return {
    channel,
    label: TRANSACTION_CHANNELS.find((entry) => entry.id === channel)?.label ?? channel,
    count: channelTransactions.length,
    totals,
    successful,
    pending,
    failed,
    successRate:
      channelTransactions.length === 0
        ? 0
        : successful / channelTransactions.length,
    failedRate: eligible === 0 ? null : (failed / eligible) * 100,
    failedTotals,
  };
}

export function computeAllChannelSummaries(
  transactions: ChannelTransaction[],
  dateFrom: string,
  dateTo: string,
) {
  return TRANSACTION_CHANNELS.map((channel) =>
    computeChannelSummary(
      filterTransactions(transactions, dateFrom, dateTo, channel.id),
      channel.id,
    ),
  );
}

export function computeStatusDistribution(transactions: ChannelTransaction[]) {
  const counts: Record<TransactionStatus, number> = {
    successful: 0,
    pending: 0,
    failed: 0,
  };
  for (const transaction of transactions) counts[transaction.status] += 1;
  return { ...counts, total: transactions.length };
}

export function computeFailureSummary(
  transactions: ChannelTransaction[],
): FailureSummary {
  const failedTransactions = transactions.filter(
    (transaction) => transaction.status === "failed",
  );
  const finalised = transactions.filter(
    (transaction) =>
      transaction.status === "successful" || transaction.status === "failed",
  );
  const failedTotals = failedTransactions.reduce<CurrencyTotals>(
    (accumulator, transaction) => {
      addAmount(accumulator, transaction);
      return accumulator;
    },
    emptyTotals(),
  );

  return {
    failed: failedTransactions.length,
    eligible: finalised.length,
    total: transactions.length,
    rate:
      finalised.length === 0
        ? null
        : (failedTransactions.length / finalised.length) * 100,
    failedTotals,
  };
}

export function dailyFailureSeries(
  transactions: ChannelTransaction[],
  dateFrom: string,
  dateTo: string,
): FailureDailyPoint[] {
  const byDay = new Map<
    string,
    { failed: number; eligible: number; failedTotals: CurrencyTotals }
  >();
  const days = dailyRange(dateFrom, dateTo, (date) => ({
    date,
    label: formatShortDate(date),
    count: 0,
    totals: emptyTotals(),
  }));
  for (const day of days) {
    byDay.set(day.date, {
      failed: 0,
      eligible: 0,
      failedTotals: emptyTotals(),
    });
  }

  for (const transaction of transactions) {
    const entry = byDay.get(localDateKey(transaction.timestamp));
    if (!entry) continue;
    if (
      transaction.status === "successful" ||
      transaction.status === "failed"
    ) {
      entry.eligible += 1;
    }
    if (transaction.status === "failed") {
      entry.failed += 1;
      addAmount(entry.failedTotals, transaction);
    }
  }

  return days.map((day) => {
    const entry = byDay.get(day.date)!;
    return {
      date: day.date,
      label: day.label,
      failed: entry.failed,
      eligible: entry.eligible,
      rate:
        entry.eligible === 0 ? null : (entry.failed / entry.eligible) * 100,
      failedTotals: entry.failedTotals,
    };
  });
}

export function failureByType(
  transactions: ChannelTransaction[],
  channel: TransactionChannelId,
): FailureTypeMetric[] | null {
  const categories =
    channel === "mobile"
      ? MOBILE_SERVICES
      : channel === "teller"
        ? TELLER_OPERATIONS
        : null;
  if (!categories) return null;

  return categories.map((category) => {
    const rows = transactions.filter(
      (transaction) => transaction.typeId === category.id,
    );
    const failedRows = rows.filter(
      (transaction) => transaction.status === "failed",
    );
    const successful = rows.filter(
      (transaction) => transaction.status === "successful",
    ).length;
    const failed = failedRows.length;
    const eligible = successful + failed;
    const failedTotals = failedRows.reduce<CurrencyTotals>(
      (accumulator, transaction) => {
        addAmount(accumulator, transaction);
        return accumulator;
      },
      emptyTotals(),
    );

    return {
      id: category.id,
      label: category.label,
      total: rows.length,
      failed,
      failureRate: eligible === 0 ? null : (failed / eligible) * 100,
      failedTotals,
    };
  });
}

export function computeDisputeSummary(
  disputes: DisputeRecord[],
  dateFrom: string,
  dateTo: string,
): DisputeSummary {
  const period = filterDisputes(disputes, dateFrom, dateTo);
  const statuses: DisputeStatus[] = ["open", "resolved", "pending"];
  const channels: BreakdownItem[] = TRANSACTION_CHANNELS.map((channel) => ({
    id: channel.id,
    label: channel.shortLabel,
    count: period.filter((dispute) => dispute.channel === channel.id).length,
  }));

  return {
    total: period.length,
    open: period.filter((dispute) => dispute.status === "open").length,
    resolved: period.filter((dispute) => dispute.status === "resolved").length,
    pending: period.filter((dispute) => dispute.status === "pending").length,
    byChannel: channels,
    byStatus: statuses.map((status) => ({
      id: status,
      label: status.charAt(0).toUpperCase() + status.slice(1),
      count: period.filter((dispute) => dispute.status === status).length,
    })),
    trend: countDaily(
      period.map((dispute) => ({ timestamp: dispute.dateRaised })),
      dateFrom,
      dateTo,
    ),
  };
}

export function computeCustomerSummary(
  customers: CustomerRecord[],
  tierRequests: TierUpgradeRequest[],
  dateFrom: string,
  dateTo: string,
): CustomerSummary {
  const newCustomers = filterCustomers(customers, dateFrom, dateTo);
  const requests = filterTierRequests(tierRequests, dateFrom, dateTo);
  const channels: TransactionChannelId[] = [
    "mobile",
    "api",
    "pos",
    "ussd",
    "teller",
  ];

  return {
    registered: customers.filter((customer) => customer.state === "registered")
      .length,
    onboarding: customers.filter((customer) => customer.state === "onboarding")
      .length,
    newCustomers: newCustomers.length,
    tierRequests: requests.length,
    registrationTrend: countDaily(
      newCustomers.map((customer) => ({ timestamp: customer.createdAt })),
      dateFrom,
      dateTo,
    ),
    stateBreakdown: [
      {
        id: "registered",
        label: "Registered",
        count: customers.filter((customer) => customer.state === "registered")
          .length,
      },
      {
        id: "onboarding",
        label: "Onboarding",
        count: customers.filter((customer) => customer.state === "onboarding")
          .length,
      },
    ],
    tierStatus: TIER_REQUEST_STATUSES.map((status) => ({
      id: status.id,
      label: status.label,
      count: requests.filter((request) => request.status === status.id).length,
    })),
    tierChannels: channels.map((channel) => ({
      id: channel,
      label: TRANSACTION_CHANNELS.find((entry) => entry.id === channel)?.shortLabel ?? channel,
      count: requests.filter((request) => request.channel === channel).length,
    })),
  };
}

export function computeTierRequestSummary(
  requests: TierUpgradeRequest[],
  dateFrom: string,
  dateTo: string,
): TierRequestSummary {
  const period = filterTierRequests(requests, dateFrom, dateTo);
  const statuses: TierRequestStatus[] = ["approved", "declined", "pending"];

  return {
    total: period.length,
    approved: period.filter((request) => request.status === "approved").length,
    declined: period.filter((request) => request.status === "declined").length,
    pending: period.filter((request) => request.status === "pending").length,
    byStatus: statuses.map((status) => ({
      id: status,
      label: TIER_REQUEST_STATUSES.find((entry) => entry.id === status)?.label ?? status,
      count: period.filter((request) => request.status === status).length,
    })),
    byChannel: TRANSACTION_CHANNELS.map((channel) => ({
      id: channel.id,
      label: channel.shortLabel,
      count: period.filter((request) => request.channel === channel.id).length,
    })),
    trend: countDaily(
      period.map((request) => ({ timestamp: request.submittedAt })),
      dateFrom,
      dateTo,
    ),
  };
}

export function summarizeAccountRecords(
  accounts: AccountRecord[],
): AccountReportingSummary {
  const total = accounts.length;
  const active = accounts.filter((account) => account.status === "active").length;
  const inactive = total - active;

  return {
    total,
    active,
    inactive,
    categories: ACCOUNT_CATEGORIES.map((category) => {
      const categoryAccounts = accounts.filter(
        (account) => account.category === category.id,
      );
      const categoryActive = categoryAccounts.filter(
        (account) => account.status === "active",
      ).length;

      return {
        id: category.id,
        label: category.label,
        shortLabel: category.shortLabel,
        description: category.description,
        total: categoryAccounts.length,
        active: categoryActive,
        inactive: categoryAccounts.length - categoryActive,
        share: total === 0 ? 0 : (categoryAccounts.length / total) * 100,
      };
    }),
  };
}

/**
 * Period-scoped Accounts report. Every figure on the page is derived from the
 * accounts created inside the selected reporting period, so category totals,
 * status totals and the overall total always reconcile.
 */
export function computeAccountReportingSummary(
  accounts: AccountRecord[],
  dateFrom: string,
  dateTo: string,
): AccountReportingSummary {
  return summarizeAccountRecords(filterAccounts(accounts, dateFrom, dateTo));
}

export function computeAccountCategoryReportingSummary(
  accounts: AccountRecord[],
  category: AccountCategoryId,
  dateFrom: string,
  dateTo: string,
): AccountReportingSummary {
  return summarizeAccountRecords(
    filterAccounts(accounts, dateFrom, dateTo).filter(
      (account) => account.category === category,
    ),
  );
}

export function accountCategoryLabel(category: AccountCategoryId) {
  return (
    ACCOUNT_CATEGORIES.find((entry) => entry.id === category)?.label ?? category
  );
}

/** Current inventory snapshot for a single account category. */
export function computeAccountCategoryInventory(
  accounts: AccountRecord[],
  category: AccountCategoryId,
): AccountReportingSummary {
  return summarizeAccountRecords(
    accounts.filter((account) => account.category === category),
  );
}

function activityTypeId(label: string) {
  return (
    label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "unclassified"
  );
}

/**
 * Transaction activity for accounts in one category. Transactions are linked
 * through the account number already present in both reporting records.
 */
export function computeAccountCategoryActivitySummary(
  accounts: AccountRecord[],
  transactions: ChannelTransaction[],
  category: AccountCategoryId,
  dateFrom: string,
  dateTo: string,
): AccountCategoryActivitySummary {
  const accountNumbers = new Set(
    accounts
      .filter((account) => account.category === category)
      .map((account) => account.accountNumber),
  );
  const period = transactions.filter(
    (transaction) =>
      accountNumbers.has(transaction.accountNumber) &&
      inRange(transaction.timestamp, dateFrom, dateTo),
  );

  const totals = period.reduce<CurrencyTotals>((accumulator, transaction) => {
    addAmount(accumulator, transaction);
    return accumulator;
  }, emptyTotals());

  const typeMap = new Map<string, { count: number; totals: CurrencyTotals }>();
  for (const transaction of period) {
    const label = transaction.type || "Unclassified";
    const entry = typeMap.get(label) ?? { count: 0, totals: emptyTotals() };
    entry.count += 1;
    addAmount(entry.totals, transaction);
    typeMap.set(label, entry);
  }

  const types: AccountActivityType[] = Array.from(typeMap.entries())
    .map(([label, entry]) => ({
      id: activityTypeId(label),
      label,
      count: entry.count,
      totals: entry.totals,
    }))
    .sort(
      (left, right) =>
        right.count - left.count || left.label.localeCompare(right.label),
    );

  return {
    total: period.length,
    totals,
    accountsWithActivity: new Set(period.map((transaction) => transaction.accountNumber))
      .size,
    types,
    trend: dailyTransactionSeries(period, dateFrom, dateTo),
  };
}

function addCommissionTotals(
  totals: CurrencyTotals,
  commission: { minor: number; currency: string },
) {
  totals[commission.currency] =
    (totals[commission.currency] ?? 0) + commission.minor;
}

function singleCurrency(totals: CurrencyTotals) {
  const currencies = Object.keys(totals).filter(
    (currency) => (totals[currency] ?? 0) !== 0,
  );
  return currencies.length === 1 ? currencies[0] : null;
}

function commissionTrendGranularity(days: number): CommissionTrendGranularity {
  if (days <= 45) return "daily";
  if (days <= 120) return "weekly";
  return "monthly";
}

function commissionTrendKey(
  date: Date,
  granularity: CommissionTrendGranularity,
) {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  if (granularity === "monthly") {
    return toDateInputValue(new Date(start.getFullYear(), start.getMonth(), 1));
  }
  if (granularity === "weekly") {
    const offset = (start.getDay() + 6) % 7;
    start.setDate(start.getDate() - offset);
  }
  return toDateInputValue(start);
}

function commissionTrendLabel(
  dateKey: string,
  granularity: CommissionTrendGranularity,
) {
  const date = parseDateInput(dateKey);
  if (!date) return dateKey;
  if (granularity === "monthly") {
    return new Intl.DateTimeFormat("en-GB", {
      month: "short",
      year: "numeric",
    }).format(date);
  }
  if (granularity === "weekly") return `w/c ${formatShortDate(dateKey)}`;
  return formatShortDate(dateKey);
}

/**
 * Account commission reporting derived from the illustrative commission field
 * on existing reporting transactions. Rankings are commission-only and are
 * empty when no account-level commission is recorded for the period.
 */
export function computeAccountCommissionSummary(
  accounts: AccountRecord[],
  transactions: ChannelTransaction[],
  dateFrom: string,
  dateTo: string,
): AccountCommissionSummary {
  const period = filterTransactions(transactions, dateFrom, dateTo);
  const accountMap = new Map(
    accounts.map((account) => [account.accountNumber, account]),
  );
  const categoryTotals = new Map<AccountCategoryId, CurrencyTotals>(
    ACCOUNT_CATEGORIES.map((category) => [category.id, emptyTotals()]),
  );
  const total = emptyTotals();
  let commissionTransactions = 0;

  const accountStats = new Map<
    string,
    {
      account: AccountRecord;
      totals: CurrencyTotals;
      transactionCount: number;
    }
  >();

  for (const transaction of period) {
    const account = accountMap.get(transaction.accountNumber);
    if (account) {
      const entry = accountStats.get(account.accountNumber) ?? {
        account,
        totals: emptyTotals(),
        transactionCount: 0,
      };
      entry.transactionCount += 1;
      accountStats.set(account.accountNumber, entry);
    }

    if (!transaction.commission || transaction.commission.minor <= 0) continue;

    commissionTransactions += 1;
    addCommissionTotals(total, transaction.commission);

    if (!account) continue;
    addCommissionTotals(
      categoryTotals.get(account.category)!,
      transaction.commission,
    );
    const entry = accountStats.get(account.accountNumber)!;
    addCommissionTotals(entry.totals, transaction.commission);
  }

  const currency = singleCurrency(total);
  const totalMinor = currency ? (total[currency] ?? 0) : 0;
  const accountRows: CommissionAccountPerformance[] = currency
    ? Array.from(accountStats.values())
        .map((entry) => ({
          accountNumber: entry.account.accountNumber,
          customerName: entry.account.customerName,
          category: entry.account.category,
          categoryLabel: accountCategoryLabel(entry.account.category),
          totals: entry.totals,
          minor: entry.totals[currency] ?? 0,
          transactionCount: entry.transactionCount,
        }))
        .filter((entry) => entry.minor > 0)
        .sort(
          (left, right) =>
            right.minor - left.minor ||
            left.accountNumber.localeCompare(right.accountNumber),
        )
    : [];

  const periodInfo = getComparisonPeriod(dateFrom, dateTo);
  const granularity = commissionTrendGranularity(periodInfo?.days ?? 1);
  const buckets = new Map<
    string,
    { date: string; label: string; totals: CurrencyTotals }
  >();
  const start = parseDateInput(dateFrom);
  const end = parseDateInput(dateTo);
  if (start && end) {
    for (
      let cursor = start;
      cursor.getTime() <= end.getTime();
      cursor = new Date(
        cursor.getFullYear(),
        cursor.getMonth(),
        cursor.getDate() + 1,
      )
    ) {
      const key = commissionTrendKey(cursor, granularity);
      if (!buckets.has(key)) {
        buckets.set(key, {
          date: key,
          label: commissionTrendLabel(key, granularity),
          totals: emptyTotals(),
        });
      }
    }
  }

  for (const transaction of period) {
    if (!transaction.commission || transaction.commission.minor <= 0) continue;
    const key = commissionTrendKey(
      new Date(transaction.timestamp),
      granularity,
    );
    const bucket = buckets.get(key);
    if (bucket) addCommissionTotals(bucket.totals, transaction.commission);
  }

  return {
    total,
    totalMinor,
    currency,
    commissionTransactions,
    accountsWithCommission: accountRows.length,
    categories: ACCOUNT_CATEGORIES.map((category) => {
      const totals = categoryTotals.get(category.id) ?? emptyTotals();
      const minor = currency ? (totals[currency] ?? 0) : 0;
      return {
        id: category.id,
        label: category.label,
        shortLabel: category.shortLabel,
        totals,
        minor,
        share: totalMinor === 0 ? 0 : (minor / totalMinor) * 100,
      };
    }),
    trend: Array.from(buckets.values()).map((bucket) => ({
      date: bucket.date,
      label: bucket.label,
      totals: bucket.totals,
      minor: currency ? (bucket.totals[currency] ?? 0) : 0,
    })),
    accounts: accountRows,
    trendGranularity: granularity,
  };
}

export function computeCommissionReportSummary(
  accounts: AccountRecord[],
  transactions: ChannelTransaction[],
  dateFrom: string,
  dateTo: string,
): CommissionReportSummary {
  const period = computeAccountCommissionSummary(
    accounts,
    transactions,
    dateFrom,
    dateTo,
  );
  const comparison = getComparisonPeriod(dateFrom, dateTo);
  const previous = comparison
    ? computeAccountCommissionSummary(
        accounts,
        transactions,
        comparison.previousFrom,
        comparison.previousTo,
      )
    : null;
  const comparable = previous
    ? comparableCurrencyTotals(period.total, previous.total)
    : null;
  const change = comparable
    ? percentageChange(comparable.currentMinor, comparable.previousMinor)
    : null;

  const totalAllTime = transactions.reduce<CurrencyTotals>(
    (accumulator, transaction) => {
      if (transaction.commission && transaction.commission.minor > 0) {
        addCommissionTotals(accumulator, transaction.commission);
      }
      return accumulator;
    },
    emptyTotals(),
  );
  const allTimeCurrency = singleCurrency(totalAllTime);
  const totalAllTimeMinor = allTimeCurrency
    ? (totalAllTime[allTimeCurrency] ?? 0)
    : 0;

  const accountMap = new Map(
    accounts.map((account) => [account.accountNumber, account]),
  );
  const periodCommissionTransactions = filterTransactions(
    transactions,
    dateFrom,
    dateTo,
  ).filter(
    (transaction) =>
      transaction.commission !== undefined && transaction.commission.minor > 0,
  );
  const channelStats = new Map<
    TransactionChannelId,
    { totals: CurrencyTotals; transactionCount: number }
  >();
  const records: CommissionRecordRow[] = [];

  for (const transaction of periodCommissionTransactions) {
    const entry = channelStats.get(transaction.channel) ?? {
      totals: emptyTotals(),
      transactionCount: 0,
    };
    entry.transactionCount += 1;
    addCommissionTotals(entry.totals, transaction.commission!);
    channelStats.set(transaction.channel, entry);

    const account = accountMap.get(transaction.accountNumber);
    if (!account) continue;
    const channelConfig =
      TRANSACTION_CHANNELS.find((channel) => channel.id === transaction.channel) ??
      TRANSACTION_CHANNELS[0];

    records.push({
      id: transaction.id,
      reference: transaction.reference,
      accountNumber: transaction.accountNumber,
      customerName: transaction.customerName,
      category: account.category,
      categoryLabel: accountCategoryLabel(account.category),
      channel: transaction.channel,
      channelLabel: channelConfig.shortLabel,
      type: transaction.type,
      timestamp: transaction.timestamp,
      commission: transaction.commission!,
    });
  }

  const channels: CommissionChannelMetric[] = Array.from(
    channelStats.entries(),
  )
    .map(([channel, entry]) => {
      const channelConfig =
        TRANSACTION_CHANNELS.find((candidate) => candidate.id === channel) ??
        TRANSACTION_CHANNELS[0];
      const minor = period.currency
        ? (entry.totals[period.currency] ?? 0)
        : 0;
      return {
        channel,
        label: channelConfig.label,
        shortLabel: channelConfig.shortLabel,
        totals: entry.totals,
        minor,
        share:
          period.totalMinor === 0
            ? 0
            : (minor / period.totalMinor) * 100,
        transactionCount: entry.transactionCount,
      };
    })
    .sort((left, right) => right.minor - left.minor);

  const highestCategory =
    period.categories
      .filter((category) => category.minor > 0)
      .sort((left, right) => right.minor - left.minor)[0] ?? null;

  records.sort(
    (left, right) =>
      new Date(right.timestamp).getTime() -
        new Date(left.timestamp).getTime() ||
      left.reference.localeCompare(right.reference),
  );

  return {
    totalAllTime,
    totalAllTimeMinor,
    period,
    previous,
    change,
    highestCategory,
    channels,
    records,
    currency: period.currency,
  };
}

export function computeAccountSummary(
  accounts: AccountRecord[],
  dateFrom: string,
  dateTo: string,
): AccountSummary {
  const created = filterAccounts(accounts, dateFrom, dateTo);
  const channels: TransactionChannelId[] = [
    "mobile",
    "pos",
    "api",
    "ussd",
    "teller",
  ];

  return {
    total: accounts.length,
    active: accounts.filter((account) => account.status === "active").length,
    inactive: accounts.filter((account) => account.status === "inactive").length,
    created: created.length,
    createdTrend: countDaily(
      created.map((account) => ({ timestamp: account.createdAt })),
      dateFrom,
      dateTo,
    ),
    byType: ACCOUNT_TYPES.map((type) => ({
      id: type.id,
      label: type.label,
      count: accounts.filter((account) => account.type === type.id).length,
    })),
    byCategory: ACCOUNT_CATEGORIES.map((category) => ({
      id: category.id,
      label: category.label,
      count: accounts.filter((account) => account.category === category.id)
        .length,
    })),
    byChannel: channels.map((channel) => ({
      id: channel,
      label: TRANSACTION_CHANNELS.find((entry) => entry.id === channel)?.shortLabel ?? channel,
      count: accounts.filter((account) => account.openedChannel === channel).length,
    })),
  };
}

export function computeProductSummary(products: ProductRecord[]): ProductSummary {
  return {
    total: products.length,
    active: products.filter((product) => product.active).length,
    inactive: products.filter((product) => !product.active).length,
    default: products.filter((product) => product.isDefault).length,
    byType: ACCOUNT_TYPES.map((type) => ({
      id: type.id,
      label: type.label,
      count: products.filter((product) => product.type === type.id).length,
    })),
  };
}

export function computeTellerSummary(
  transactions: ChannelTransaction[],
  dateFrom: string,
  dateTo: string,
): TellerSummary {
  const period = filterTransactions(transactions, dateFrom, dateTo, "teller");
  const operations = TELLER_OPERATIONS.map((operation) => {
    const rows = period.filter(
      (transaction) => transaction.typeId === operation.id,
    );
    const totals = rows.reduce<CurrencyTotals>((accumulator, transaction) => {
      addAmount(accumulator, transaction);
      return accumulator;
    }, emptyTotals());

    return {
      id: operation.id,
      label: operation.label,
      count: rows.length,
      totals,
    };
  });

  return {
    total: period.length,
    totals: period.reduce<CurrencyTotals>((accumulator, transaction) => {
      addAmount(accumulator, transaction);
      return accumulator;
    }, emptyTotals()),
    operations,
    trend: dailyTransactionSeries(period, dateFrom, dateTo),
  };
}

export function computeDashboardSummary(snapshot: ReportingSnapshot) {
  const transactions = snapshot.transactions;
  return {
    channelSummaries: computeAllChannelSummaries(
      transactions,
      snapshot.generatedAt.slice(0, 10),
      snapshot.generatedAt.slice(0, 10),
    ),
    productSummary: computeProductSummary(snapshot.products),
  };
}

export function computeTrendTotals(points: DailyPoint[]): CurrencyTotals {
  return points.reduce<CurrencyTotals>((accumulator, point) => {
    for (const [currency, minor] of Object.entries(point.totals)) {
      accumulator[currency] = (accumulator[currency] ?? 0) + minor;
    }
    return accumulator;
  }, emptyTotals());
}

export function accountTypeLabel(type: AccountType) {
  return ACCOUNT_TYPES.find((entry) => entry.id === type)?.label ?? type;
}
