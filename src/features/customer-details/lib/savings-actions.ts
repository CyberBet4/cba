"use client";

import {
  calculateDisableOutcome,
  calculateNextDepositDate,
  type DisableOutcome,
} from "@/features/customer-details/lib/savings";
import {
  getSavingsProductById,
  getSavingsStoreSnapshot,
  updateCustomerSavingsState,
} from "@/features/customer-details/lib/savings-store";
import { CUSTOMERS, MOCK_NOW } from "@/features/customer-details/mock-data";
import { formatNaira } from "@/features/customer-details/lib/format";
import type {
  ActivityLogEntry,
  ContributionScheduleEntry,
  InterestRecord,
  SpendSaveSubscription,
  SavingsFrequency,
  SavingsSubscription,
  SavingsTransaction,
} from "@/features/customer-details/types";

let localActionCounter = 0;
function createActionId(prefix: string) {
  localActionCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${localActionCounter}`;
}

function addScheduleDates(
  startDate: string,
  frequency: SavingsFrequency,
  occurrences: number,
) {
  const dates: string[] = [];
  const date = new Date(`${startDate}T00:00:00`);
  for (let index = 0; index < occurrences; index += 1) {
    if (frequency === "daily") date.setDate(date.getDate() + 1);
    else if (frequency === "weekly") date.setDate(date.getDate() + 7);
    else date.setMonth(date.getMonth() + 1);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    dates.push(`${year}-${month}-${day}`);
  }
  return dates;
}

function nextScheduleEntries(
  subscription: SavingsSubscription,
): ContributionScheduleEntry[] {
  const start = MOCK_NOW.slice(0, 10);
  if (subscription.productType === "target") {
    if (!subscription.autoContribution) return [];
    return addScheduleDates(start, subscription.frequency, 3).map(
      (dueDate, index) => ({
        id: `sch_resume_${subscription.id}_${Date.now()}_${index}`,
        customerId: subscription.customerId,
        subscriptionId: subscription.id,
        dueDate,
        dueTime: "07:30",
        expectedAmount: subscription.suggestedContribution,
        status: "scheduled",
      }),
    );
  }
  if (subscription.productType === "safebox") {
    return addScheduleDates(start, subscription.frequency, 3).map(
      (dueDate, index) => ({
        id: `sch_resume_${subscription.id}_${Date.now()}_${index}`,
        customerId: subscription.customerId,
        subscriptionId: subscription.id,
        dueDate,
        dueTime: subscription.autoDepositTime,
        expectedAmount: subscription.fixedAmount,
        status: "scheduled",
      }),
    );
  }
  return [];
}

export function appendCustomerActivity(
  customerId: string,
  entry: ActivityLogEntry,
) {
  updateCustomerSavingsState(customerId, (current) => ({
    ...current,
    data: {
      ...current.data,
      activityLog: [entry, ...current.data.activityLog],
    },
  }));
}

export function addSubscriptionRecord(
  customerId: string,
  subscription: SavingsSubscription,
  schedules: ContributionScheduleEntry[],
  activity: ActivityLogEntry,
) {
  updateCustomerSavingsState(customerId, (current) => ({
    ...current,
    data: {
      ...current.data,
      subscriptions: [...current.data.subscriptions, subscription],
      schedules: [...current.data.schedules, ...schedules],
      activityLog: [activity, ...current.data.activityLog],
    },
  }));
}

export interface SavingsActionResult {
  ok: boolean;
  error?: string;
  subscription?: SavingsSubscription;
}

export function pauseSavingsAccount(
  customerId: string,
  subscriptionId: string,
  reason: string,
  administrator: string,
): SavingsActionResult {
  const customerState = getSavingsStoreSnapshot().customers[customerId];
  const subscription = customerState?.data.subscriptions.find(
    (entry) => entry.id === subscriptionId,
  );
  if (!subscription) return { ok: false, error: "Savings account is unavailable." };
  const previousValue = subscription.status;
  const now = new Date().toISOString();
  const nextSubscription: SavingsSubscription =
    subscription.productType === "target"
      ? {
          ...subscription,
          status: "paused",
          pausedAt: now,
          pauseReason: reason,
        }
      : subscription.productType === "safebox"
        ? {
            ...subscription,
            status: "paused",
            pausedAt: now,
            pauseReason: reason,
            nextDepositDate: undefined,
          }
        : {
            ...subscription,
            status: "paused",
            pausedAt: now,
            pauseReason: reason,
          };
  const activity: ActivityLogEntry = {
    id: createActionId("act"),
    customerId: subscription.customerId,
    subscriptionId: subscription.id,
    productName: subscription.productName,
    administrator,
    action: "Savings account paused",
    previousValue,
    newValue: "paused",
    at: now,
    outcome: "success",
    reason,
    note:
      subscription.productType === "safebox"
        ? "Automatic deposits stopped. Balance retained; no funds returned to Main Balance."
        : subscription.productType === "target"
          ? "Scheduled contributions stopped. Balance and interest records retained; no funds returned to Main Balance."
          : "Future Spend & Save deductions stopped. Wallet balance retained; original transactions preserved.",
  };
  updateCustomerSavingsState(customerId, (current) => ({
    ...current,
    data: {
      ...current.data,
      subscriptions: current.data.subscriptions.map((entry) =>
        entry.id === subscriptionId ? nextSubscription : entry,
      ),
      schedules: current.data.schedules.filter(
        (entry) =>
          entry.subscriptionId !== subscriptionId ||
          entry.status !== "scheduled",
      ),
      activityLog: [activity, ...current.data.activityLog],
    },
  }));
  return { ok: true, subscription: nextSubscription };
}

export function resumeSavingsAccount(
  customerId: string,
  subscriptionId: string,
  reason: string,
  administrator: string,
): SavingsActionResult {
  const customerState = getSavingsStoreSnapshot().customers[customerId];
  const subscription = customerState?.data.subscriptions.find(
    (entry) => entry.id === subscriptionId,
  );
  if (!subscription) return { ok: false, error: "Savings account is unavailable." };
  const previousValue = subscription.status;
  const now = new Date().toISOString();
  const nextSubscription: SavingsSubscription =
    subscription.productType === "target"
      ? {
          ...subscription,
          status: "active",
          pausedAt: undefined,
          pauseReason: undefined,
        }
      : subscription.productType === "safebox"
        ? {
            ...subscription,
            status: "enabled",
            pausedAt: undefined,
            pauseReason: undefined,
            nextDepositDate: calculateNextDepositDate(
              MOCK_NOW.slice(0, 10),
              subscription.frequency,
            ),
          }
        : {
            ...subscription,
            status: "active",
            pausedAt: undefined,
            pauseReason: undefined,
          };
  const upcoming = nextScheduleEntries(subscription);
  const activity: ActivityLogEntry = {
    id: createActionId("act"),
    customerId: subscription.customerId,
    subscriptionId: subscription.id,
    productName: subscription.productName,
    administrator,
    action: "Savings account resumed",
    previousValue,
    newValue:
      subscription.productType === "safebox" ? "enabled" : "active",
    at: now,
    outcome: "success",
    reason: reason || undefined,
    note: "Automatic schedule or savings deductions reactivated.",
  };
  updateCustomerSavingsState(customerId, (current) => ({
    ...current,
    data: {
      ...current.data,
      subscriptions: current.data.subscriptions.map((entry) =>
        entry.id === subscriptionId ? nextSubscription : entry,
      ),
      schedules: [...current.data.schedules, ...upcoming],
      activityLog: [activity, ...current.data.activityLog],
    },
  }));
  return { ok: true, subscription: nextSubscription };
}

export function disableSavingsAccount(
  customerId: string,
  subscriptionId: string,
  reason: string,
  administrator: string,
): SavingsActionResult & {
  outcome?: DisableOutcome;
  accountNumber?: string;
} {
  const customerState = getSavingsStoreSnapshot().customers[customerId];
  const subscription = customerState?.data.subscriptions.find(
    (entry) => entry.id === subscriptionId,
  );
  if (!customerState || !subscription) {
    return { ok: false, error: "Savings account is unavailable." };
  }
  if (subscription.status === "disabled") {
    return { ok: false, error: "This savings account is already disabled." };
  }
  const accountNumber = getCustomerAccountNumber(customerId);
  const data = customerState.data;
  const outcome = calculateDisableOutcome(
    subscription,
    data.interestRecords,
    data.savingsTransactions,
  );
  const now = new Date().toISOString();
  const previousValue = subscription.status;
  const suffix = Date.now().toString(36).toUpperCase();
  const returnReference = `SVR-${subscription.accountId}-${suffix}`;
  const feeReference = `SVF-${subscription.accountId}-${suffix}`;
  const returnTransaction: SavingsTransaction = {
    id: `stx_close_${suffix}`,
    reference: returnReference,
    customerId: subscription.customerId,
    subscriptionId: subscription.id,
    savingsProduct: subscription.productType,
    type: "Withdrawal",
    direction: "debit",
    amount: outcome.returnAmount,
    currency: subscription.currency,
    status: "successful",
    date: now,
    narration: `${subscription.productName} disabled — remaining balance returned to Main Balance`,
    sourceAccount:
      subscription.productType === "spend-save"
        ? subscription.destinationWallet
        : subscription.accountId,
    destinationAccount: `Main Balance · ${accountNumber}`,
    channel: "System",
    feeAmount: outcome.feeAmount,
    feeNote: outcome.feeLabel,
  };
  const newTransactions: SavingsTransaction[] = [returnTransaction];
  if (outcome.feeAmount > 0) {
    newTransactions.push({
      id: `stx_fee_${suffix}`,
      reference: feeReference,
      customerId: subscription.customerId,
      subscriptionId: subscription.id,
      savingsProduct: subscription.productType,
      type: subscription.productType === "safebox" ? "Breaking Fee" : "Penalty",
      direction: "debit",
      amount: outcome.feeAmount,
      currency: subscription.currency,
      status: "successful",
      date: now,
      narration: `${outcome.feeLabel ?? "Disable fee"} applied on account disable`,
      sourceAccount: subscription.accountId,
      destinationAccount: "CBA Fee Income",
      channel: "System",
    });
  }
  const newInterestRecords: InterestRecord[] = [];
  if (
    outcome.forfeitedInterest > 0 &&
    (subscription.productType === "target" ||
      subscription.productType === "safebox")
  ) {
    newInterestRecords.push({
      id: `int_forfeit_${suffix}`,
      customerId: subscription.customerId,
      subscriptionId: subscription.id,
      productType: subscription.productType,
      accrualPeriod: "Account disable",
      accrualDate: now,
      accruedAmount: 0,
      rate: getSavingsProductById(subscription.productId)?.interestRate ?? 0,
      forfeiture: outcome.forfeitedInterest,
      adjustmentNote:
        "Accrued but unposted interest forfeited on account disable per illustrative product terms.",
    });
  }
  const nextSubscription: SavingsSubscription =
    subscription.productType === "target"
      ? {
          ...subscription,
          status: "disabled",
          disabledAt: now,
          disableReason: reason || undefined,
          returnedAmount: outcome.returnAmount,
          disableFeeAmount: outcome.feeAmount,
        }
      : subscription.productType === "safebox"
        ? {
            ...subscription,
            status: "disabled",
            disabledAt: now,
            disableReason: reason || undefined,
            returnedAmount: outcome.returnAmount,
            disableFeeAmount: outcome.feeAmount,
            currentBalance: 0,
            nextDepositDate: undefined,
          }
        : {
            ...subscription,
            status: "disabled",
            disabledAt: now,
            disableReason: reason || undefined,
            returnedAmount: outcome.returnAmount,
            disableFeeAmount: outcome.feeAmount,
          };
  const activity: ActivityLogEntry = {
    id: createActionId("act"),
    customerId: subscription.customerId,
    subscriptionId: subscription.id,
    productName: subscription.productName,
    administrator,
    action: "Savings account disabled",
    previousValue,
    newValue: "disabled",
    at: now,
    outcome: "success",
    reason: reason || undefined,
    amountReturned: outcome.returnAmount,
    feeAmount: outcome.feeAmount,
    note: `${formatNaira(outcome.returnAmount, outcome.currency)} returned to Main Balance${
      outcome.feeAmount > 0
        ? ` after ${formatNaira(outcome.feeAmount, outcome.currency)} fee`
        : ""
    }${
      outcome.forfeitedInterest > 0
        ? `; ${formatNaira(outcome.forfeitedInterest, outcome.currency)} accrued interest forfeited`
        : ""
    }. Return transaction ${returnReference}.`,
  };
  updateCustomerSavingsState(customerId, (current) => ({
    ...current,
    mainBalance: current.mainBalance + outcome.returnAmount,
    data: {
      ...current.data,
      subscriptions: current.data.subscriptions.map((entry) =>
        entry.id === subscriptionId ? nextSubscription : entry,
      ),
      schedules: current.data.schedules.filter(
        (entry) =>
          entry.subscriptionId !== subscriptionId ||
          entry.status !== "scheduled",
      ),
      savingsTransactions: [
        ...newTransactions,
        ...current.data.savingsTransactions,
      ],
      interestRecords: [...newInterestRecords, ...current.data.interestRecords],
      activityLog: [activity, ...current.data.activityLog],
    },
  }));
  return {
    ok: true,
    subscription: nextSubscription,
    outcome,
    accountNumber,
  };
}

function getCustomerAccountNumber(customerId: string) {
  return CUSTOMERS.find((entry) => entry.id === customerId)?.accountNumber ?? "0000000000";
}

export function updateSpendSaveRule(
  customerId: string,
  subscriptionId: string,
  rule: {
    method: "percentage" | "fixed";
    percentage?: number;
    fixedAmount?: number;
  },
  administrator: string,
): SavingsActionResult {
  const customerState = getSavingsStoreSnapshot().customers[customerId];
  const subscription = customerState?.data.subscriptions.find(
    (entry) => entry.id === subscriptionId,
  );
  if (!subscription || subscription.productType !== "spend-save") {
    return { ok: false, error: "Spend & Save account is unavailable." };
  }
  const target = subscription as SpendSaveSubscription;
  const previous = `${target.method === "percentage" ? `${target.percentage}%` : `₦${target.fixedAmount?.toLocaleString("en-NG")}`} (${target.method})`;
  const updated = `${rule.method === "percentage" ? `${rule.percentage}%` : `₦${rule.fixedAmount?.toLocaleString("en-NG")}`} (${rule.method})`;
  const nextSubscription: SpendSaveSubscription = {
    ...target,
    method: rule.method,
    percentage: rule.method === "percentage" ? rule.percentage : undefined,
    fixedAmount: rule.method === "fixed" ? rule.fixedAmount : undefined,
  };
  const activity: ActivityLogEntry = {
    id: createActionId("act"),
    customerId: target.customerId,
    subscriptionId: target.id,
    productName: target.productName,
    administrator,
    action: "Savings rule updated",
    previousValue: previous,
    newValue: updated,
    at: new Date().toISOString(),
    outcome: "success",
  };
  updateCustomerSavingsState(customerId, (current) => ({
    ...current,
    data: {
      ...current.data,
      subscriptions: current.data.subscriptions.map((entry) =>
        entry.id === subscriptionId ? nextSubscription : entry,
      ),
      activityLog: [activity, ...current.data.activityLog],
    },
  }));
  return { ok: true, subscription: nextSubscription };
}
