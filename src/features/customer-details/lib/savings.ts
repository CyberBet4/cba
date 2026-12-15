import {
  getSavingsProduct,
  SAVINGS_PRODUCTS,
} from "@/features/customer-details/mock-data";
import type {
  CustomerDetailsData,
  InterestRecord,
  SafeboxProduct,
  SafeboxSubscription,
  SavingsFrequency,
  SavingsProduct,
  SavingsSubscription,
  SavingsTransaction,
  SpendSaveProduct,
  SpendSaveSubscription,
  TargetSavingsProduct,
  TargetSavingsSubscription,
} from "@/features/customer-details/types";

export function isTargetSubscription(
  subscription: SavingsSubscription,
): subscription is TargetSavingsSubscription {
  return subscription.productType === "target";
}

export function isSafeboxSubscription(
  subscription: SavingsSubscription,
): subscription is SafeboxSubscription {
  return subscription.productType === "safebox";
}

export function isSpendSaveSubscription(
  subscription: SavingsSubscription,
): subscription is SpendSaveSubscription {
  return subscription.productType === "spend-save";
}

export function activeSavingsProducts(type?: SavingsProduct["type"]) {
  return SAVINGS_PRODUCTS.filter(
    (product) =>
      product.status === "active" && (!type || product.type === type),
  );
}

export function getProductForSubscription(subscription: SavingsSubscription) {
  return getSavingsProduct(subscription.productId);
}

export interface InterestTotals {
  /** Accrued but not yet posted (net of forfeitures/adjustments). */
  accruedUnposted: number;
  posted: number;
  forfeited: number;
  adjustments: number;
}

/**
 * Interest is derived from the interest records so cards and details always
 * agree. Posted interest and unposted accrued interest are never combined
 * silently.
 */
export function interestTotalsForSubscription(
  records: InterestRecord[],
  subscriptionId: string,
): InterestTotals {
  return records
    .filter((record) => record.subscriptionId === subscriptionId)
    .reduce<InterestTotals>(
      (totals, record) => {
        const forfeiture = record.forfeiture ?? 0;
        const adjustment = record.adjustment ?? 0;
        totals.forfeited += forfeiture;
        totals.adjustments += adjustment;
        if (record.postedDate && record.postedAmount !== undefined) {
          totals.posted += record.postedAmount;
        } else {
          totals.accruedUnposted +=
            record.accruedAmount - forfeiture + adjustment;
        }
        return totals;
      },
      { accruedUnposted: 0, posted: 0, forfeited: 0, adjustments: 0 },
    );
}

export function targetProgress(subscription: TargetSavingsSubscription) {
  if (subscription.targetAmount <= 0) return 0;
  return Math.min(
    100,
    Math.max(0, (subscription.amountSaved / subscription.targetAmount) * 100),
  );
}

export function targetOutstanding(subscription: TargetSavingsSubscription) {
  return Math.max(0, subscription.targetAmount - subscription.amountSaved);
}

export interface SpendSaveTotals {
  successfulCount: number;
  failedCount: number;
  totalSaved: number;
}

/**
 * Spend & Save totals are derived from the savings ledger: only successful
 * Savings Deduction records count toward the savings balance. Failed
 * deductions are counted separately and never increase savings.
 */
export function spendSaveTotalsForSubscription(
  transactions: SavingsTransaction[],
  subscriptionId: string,
): SpendSaveTotals {
  const relevant = transactions.filter(
    (transaction) => transaction.subscriptionId === subscriptionId,
  );
  const successful = relevant.filter(
    (transaction) =>
      transaction.type === "Savings Deduction" &&
      transaction.status === "successful",
  );
  const failed = relevant.filter(
    (transaction) =>
      transaction.type === "Failed Savings Deduction" ||
      (transaction.status === "failed" &&
        transaction.type === "Savings Deduction"),
  );
  return {
    successfulCount: successful.length,
    failedCount: failed.length,
    totalSaved: successful.reduce(
      (sum, transaction) => sum + transaction.amount,
      0,
    ),
  };
}

/** Balance of a savings subscription without cross-currency aggregation. */
export function subscriptionBalance(
  subscription: SavingsSubscription,
  savingsTransactions: SavingsTransaction[],
) {
  if (subscription.productType === "target") {
    return subscription.amountSaved;
  }
  if (subscription.productType === "safebox") {
    return subscription.currentBalance;
  }
  return spendSaveTotalsForSubscription(
    savingsTransactions,
    subscription.id,
  ).totalSaved;
}

export function subscriptionIsActive(subscription: SavingsSubscription) {
  if (subscription.productType === "target") {
    return subscription.status === "active";
  }
  if (subscription.productType === "safebox") {
    return subscription.status === "enabled";
  }
  return subscription.status === "active";
}

export interface CurrencySavingsTotals {
  totalBalanceByCurrency: Record<string, number>;
  postedInterestByCurrency: Record<string, number>;
  accruedUnpostedByCurrency: Record<string, number>;
  activeSubscriptions: number;
  failedContributions: number;
}

export function summarizeSavings(data: CustomerDetailsData): CurrencySavingsTotals {
  const totals: CurrencySavingsTotals = {
    totalBalanceByCurrency: {},
    postedInterestByCurrency: {},
    accruedUnpostedByCurrency: {},
    activeSubscriptions: 0,
    failedContributions: 0,
  };

  for (const subscription of data.subscriptions) {
    const currency = subscription.currency;
    totals.totalBalanceByCurrency[currency] =
      (totals.totalBalanceByCurrency[currency] ?? 0) +
      subscriptionBalance(subscription, data.savingsTransactions);

    if (subscriptionIsActive(subscription)) {
      totals.activeSubscriptions += 1;
    }

    if (
      subscription.productType === "target" ||
      subscription.productType === "safebox"
    ) {
      const interest = interestTotalsForSubscription(
        data.interestRecords,
        subscription.id,
      );
      totals.postedInterestByCurrency[currency] =
        (totals.postedInterestByCurrency[currency] ?? 0) + interest.posted;
      totals.accruedUnpostedByCurrency[currency] =
        (totals.accruedUnpostedByCurrency[currency] ?? 0) +
        interest.accruedUnposted;
    }
  }

  const failedTransactionRefs = new Set<string>();
  for (const transaction of data.savingsTransactions) {
    if (transaction.status === "failed") {
      totals.failedContributions += 1;
      failedTransactionRefs.add(transaction.reference);
    }
  }
  for (const schedule of data.schedules) {
    if (
      schedule.status === "failed" &&
      !(schedule.transactionRef && failedTransactionRefs.has(schedule.transactionRef))
    ) {
      totals.failedContributions += 1;
    }
  }

  return totals;
}

export function groupCurrencyEntries(record: Record<string, number>) {
  return Object.entries(record).sort(([left], [right]) =>
    left.localeCompare(right),
  );
}

// ---------------------------------------------------------------------------
// Subscription form validation and calculations
// ---------------------------------------------------------------------------

export function monthsBetween(startDate: string, endDate: string) {
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  let months =
    (end.getFullYear() - start.getFullYear()) * 12 +
    (end.getMonth() - start.getMonth());
  if (end.getDate() < start.getDate()) months -= 1;
  return months;
}

export function daysBetween(startDate: string, endDate: string) {
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  return Math.max(
    0,
    Math.round((end.getTime() - start.getTime()) / 86_400_000),
  );
}

/**
 * Suggested contribution = target amount ÷ number of scheduled contributions
 * between start and maturity, rounded up to the nearest ₦100.
 */
export function calculateSuggestedContribution(
  targetAmount: number,
  startDate: string,
  maturityDate: string,
  frequency: SavingsFrequency,
) {
  if (
    !Number.isFinite(targetAmount) ||
    targetAmount <= 0 ||
    !startDate ||
    !maturityDate
  ) {
    return 0;
  }
  const days = daysBetween(startDate, maturityDate);
  if (days <= 0) return 0;
  let contributions: number;
  if (frequency === "daily") {
    contributions = days;
  } else if (frequency === "weekly") {
    contributions = Math.ceil(days / 7);
  } else {
    contributions = Math.max(1, monthsBetween(startDate, maturityDate));
  }
  if (contributions <= 0) return 0;
  return Math.ceil(targetAmount / contributions / 100) * 100;
}

export interface TargetSubscriptionFormValues {
  productId: string;
  targetName: string;
  targetCategory: string;
  targetAmount: string;
  frequency: SavingsFrequency | "";
  startDate: string;
  maturityDate: string;
  autoContribution: boolean;
}

export function validateTargetSubscription(
  product: TargetSavingsProduct | undefined,
  values: TargetSubscriptionFormValues,
) {
  const errors: Record<string, string> = {};
  if (!product) {
    errors.productId = "Select an active Target Savings product.";
    return { errors, suggestedContribution: 0 };
  }
  if (!values.targetName.trim()) {
    errors.targetName = "Enter a target name.";
  }
  if (!values.targetCategory) {
    errors.targetCategory = "Select a target category.";
  }
  const amount = Number(values.targetAmount);
  if (!values.targetAmount || !Number.isFinite(amount) || amount <= 0) {
    errors.targetAmount = "Enter a valid target amount.";
  } else if (amount < product.minAmount || amount > product.maxAmount) {
    errors.targetAmount = `Target amount must be between ₦${product.minAmount.toLocaleString("en-NG")} and ₦${product.maxAmount.toLocaleString("en-NG")}.`;
  }
  if (!values.frequency) {
    errors.frequency = "Select a savings frequency.";
  } else if (!product.frequencies.includes(values.frequency)) {
    errors.frequency = "This frequency is not supported by the selected product.";
  }
  if (!values.startDate) {
    errors.startDate = "Select a start date.";
  }
  if (!values.maturityDate) {
    errors.maturityDate = "Select a maturity date.";
  } else if (values.startDate && values.maturityDate <= values.startDate) {
    errors.maturityDate = "Maturity date must be later than the start date.";
  } else if (values.startDate) {
    const duration = monthsBetween(values.startDate, values.maturityDate);
    if (
      duration < product.minDurationMonths ||
      duration > product.maxDurationMonths
    ) {
      errors.maturityDate = `Savings duration must be between ${product.minDurationMonths} and ${product.maxDurationMonths} month${product.maxDurationMonths === 1 ? "" : "s"}.`;
    }
  }
  if (values.autoContribution && !product.autoContributionSupported) {
    errors.autoContribution =
      "Automatic contribution is not supported by this product.";
  }
  const suggestedContribution =
    !errors.targetAmount && !errors.startDate && !errors.maturityDate && !errors.frequency
      ? calculateSuggestedContribution(
          amount,
          values.startDate,
          values.maturityDate,
          values.frequency as SavingsFrequency,
        )
      : 0;
  return { errors, suggestedContribution };
}

export interface SafeboxSubscriptionFormValues {
  productId: string;
  savingsAmount: string;
  frequency: SavingsFrequency | "";
  autoDepositTime: string;
}

export function validateSafeboxSubscription(
  product: SafeboxProduct | undefined,
  values: SafeboxSubscriptionFormValues,
) {
  const errors: Record<string, string> = {};
  if (!product) {
    errors.productId = "Select an active Safebox product.";
    return { errors };
  }
  const amount = Number(values.savingsAmount);
  if (!values.savingsAmount || !Number.isFinite(amount) || amount <= 0) {
    errors.savingsAmount = "Enter a valid savings amount.";
  } else if (amount < product.minAmount || amount > product.maxAmount) {
    errors.savingsAmount = `Savings amount must be between ₦${product.minAmount.toLocaleString("en-NG")} and ₦${product.maxAmount.toLocaleString("en-NG")}.`;
  }
  if (!values.frequency) {
    errors.frequency = "Select a savings frequency.";
  } else if (!product.frequencies.includes(values.frequency)) {
    errors.frequency =
      "This frequency is not supported by the selected Safebox product.";
  }
  if (!values.autoDepositTime) {
    errors.autoDepositTime = "Select an auto-deposit time.";
  }
  return { errors };
}

export interface SpendSaveSubscriptionFormValues {
  productId: string;
  method: "percentage" | "fixed" | "";
  percentage: string;
  fixedAmount: string;
}

export function validateSpendSaveSubscription(
  product: SpendSaveProduct | undefined,
  values: SpendSaveSubscriptionFormValues,
) {
  const errors: Record<string, string> = {};
  if (!product) {
    errors.productId = "Select an active Spend & Save product.";
    return { errors };
  }
  if (!values.method) {
    errors.method = "Select a savings method.";
  } else if (!product.methods.includes(values.method)) {
    errors.method = "This savings method is not supported by the product.";
  } else if (values.method === "percentage") {
    const percentage = Number(values.percentage);
    if (
      !values.percentage ||
      !Number.isFinite(percentage) ||
      percentage < product.percentageMin ||
      percentage > product.percentageMax
    ) {
      errors.percentage = `Savings percentage must be between ${product.percentageMin}% and ${product.percentageMax}%.`;
    }
  } else {
    const amount = Number(values.fixedAmount);
    if (
      !values.fixedAmount ||
      !Number.isFinite(amount) ||
      amount < product.fixedMin ||
      amount > product.fixedMax
    ) {
      errors.fixedAmount = `Savings amount must be between ₦${product.fixedMin.toLocaleString("en-NG")} and ₦${product.fixedMax.toLocaleString("en-NG")}.`;
    }
  }
  return { errors };
}

export function calculateNextDepositDate(
  fromDate: string,
  frequency: SavingsFrequency,
) {
  const date = new Date(`${fromDate}T00:00:00`);
  if (frequency === "daily") date.setDate(date.getDate() + 1);
  else if (frequency === "weekly") date.setDate(date.getDate() + 7);
  else date.setMonth(date.getMonth() + 1);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function subscriptionTypeLabel(
  type: SavingsSubscription["productType"],
) {
  if (type === "target") return "Target Savings";
  if (type === "safebox") return "Safebox Savings";
  return "Spend & Save";
}

export function subscriptionStatusLabel(
  subscription: SavingsSubscription,
) {
  const status = subscription.status;
  if (status === "enabled") return "Enabled";
  if (status === "paused") return "Paused";
  if (status === "disabled") return "Disabled";
  if (status === "active") return "Active";
  if (status === "matured") return "Matured";
  if (status === "withdrawn") return "Withdrawn";
  return status;
}

export function subscriptionStatusTone(
  subscription: SavingsSubscription,
): "success" | "warning" | "destructive" | "muted" {
  const status = subscription.status;
  if (status === "active" || status === "enabled") return "success";
  if (status === "paused") return "warning";
  if (status === "disabled" || status === "withdrawn") return "destructive";
  return "muted";
}
