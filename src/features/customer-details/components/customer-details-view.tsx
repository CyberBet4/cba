"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { reportingAdapter } from "@/features/reporting/adapters";
import type { CustomerRecord, ReportingSnapshot } from "@/features/reporting/types";
import { usePrototypeSession } from "@/features/auth/hooks/use-prototype-session";
import {
  createCustomerDetailsData,
  getCustomer,
  MOCK_NOW,
  PROTOTYPE_ADMINISTRATOR,
} from "@/features/customer-details/mock-data";
import {
  calculateDisableOutcome,
  calculateNextDepositDate,
  calculateSuggestedContribution,
} from "@/features/customer-details/lib/savings";
import { formatNaira } from "@/features/customer-details/lib/format";
import {
  administratorAccountId,
  getKycPolicySnapshot,
  hasPerformVerificationLookupPermission,
  hasResetVerificationLimitPermission,
  hasUpdateVerificationInformationPermission,
  resetLimitReachedMessage,
} from "@/features/customer-details/lib/kyc";
import {
  VERIFICATION_LOOKUP_FAILURE,
  identifierKeyFor,
  maskVerificationIdentifier,
  simulateVerificationLookup,
  validateVerificationIdentifier,
} from "@/features/customer-details/lib/kyc-verification";
import type { KycLookupResult } from "@/features/customer-details/lib/kyc-verification";
import {
  appendKycReset,
  buildCustomerManagementData,
  consumeKycException,
  createKycResetRequest,
  createKycSeedActivity,
  createKycVerifications,
  getKycExceptionApprovals,
  getKycResets,
} from "@/features/customer-details/mock-customer-sections";
import {
  AddressUpdatesTab,
  BonusStructuresTab,
  DocumentsTab,
  NotificationsTab,
  SecurityTab,
} from "@/features/customer-details/components/customer-management-tabs";
import { KycTab } from "@/features/customer-details/components/kyc-tab";
import type {
  KycResetRequestResult,
  KycResetResult,
} from "@/features/customer-details/components/kyc-tab";
import { formatDate } from "@/features/reporting/lib/format";
import type {
  ActivityLogEntry,
  ContributionScheduleEntry,
  Customer,
  CustomerDetailsData,
  CustomerManagementData,
  InterestRecord,
  KycLookupRecord,
  KycVerificationRecord,
  NotificationChannel,
  SafeboxSubscription,
  SavingsFrequency,
  SavingsSubscription,
  SavingsTransaction,
  SpendSaveSubscription,
  TargetSavingsSubscription,
} from "@/features/customer-details/types";
import { ActivityLogTab } from "@/features/customer-details/components/activity-log-tab";
import { AccountsTab } from "@/features/customer-details/components/accounts-tab";
import { OverviewTab } from "@/features/customer-details/components/overview-tab";
import { SavingsTab } from "@/features/customer-details/components/savings-tab";
import { SubscribeSavingsDialog } from "@/features/customer-details/components/subscribe-savings-dialog";
import { SavingsAccountDrawer } from "@/features/customer-details/components/savings-account-drawer";
import { TransactionsTab } from "@/features/customer-details/components/transactions-tab";
import { TransactionDetailDrawer } from "@/features/customer-details/components/transaction-detail-drawer";
import { InlineNotice } from "@/features/customer-details/components/shared";
import { getSavingsProduct } from "@/features/customer-details/mock-data";
import type { UnifiedTransaction } from "@/features/customer-details/types";
import { cn } from "@/lib/utils";

type CustomerTab =
  | "overview"
  | "accounts"
  | "transactions"
  | "savings"
  | "kyc"
  | "documents"
  | "security"
  | "notifications"
  | "bonuses"
  | "activity"
  | "addresses";

const TABS: Array<{ id: CustomerTab; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "accounts", label: "Accounts" },
  { id: "transactions", label: "Transactions" },
  { id: "savings", label: "Savings" },
  { id: "kyc", label: "KYC" },
  { id: "documents", label: "Documents" },
  { id: "security", label: "Security" },
  { id: "notifications", label: "Notifications" },
  { id: "bonuses", label: "Bonus Structures" },
  { id: "activity", label: "Activity Log" },
  { id: "addresses", label: "Address Updates" },
];

let kycResetSequence = 0;
function nextKycResetReference(type: "BVN" | "NIN", at: string) {
  kycResetSequence += 1;
  return `RST-${type}-${new Date(at).getFullYear()}-${String(100 + kycResetSequence)}`;
}

function withKycActivity(
  base: CustomerDetailsData,
  customer: Customer | null,
): CustomerDetailsData {
  if (!customer) return base;
  const verifications = createKycVerifications(customer);
  const seed = createKycSeedActivity(customer, verifications);
  return {
    ...base,
    activityLog: [...seed, ...base.activityLog].sort(
      (left, right) =>
        new Date(right.at).getTime() - new Date(left.at).getTime(),
    ),
  };
}

function emptyDetails(): CustomerDetailsData {
  return {
    subscriptions: [],
    bankingTransactions: [],
    savingsTransactions: [],
    schedules: [],
    interestRecords: [],
    activityLog: [],
  };
}

function fallbackCustomer(record: CustomerRecord): Customer {
  return {
    id: record.customerId,
    name: record.name,
    accountNumber: `20${record.customerId.replace(/\D/g, "").padStart(8, "0").slice(-8)}`,
    phone: record.phone || "Unavailable",
    email: `${record.customerId}@example.com`,
    status: "Active",
    registeredAt: record.createdAt,
    accountType: "Personal",
    tier: record.tier,
    currency: "NGN",
    mainBalance: 0,
  };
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

let localIdCounter = 0;
function createLocalId(prefix: string) {
  localIdCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${localIdCounter}`;
}

export type CreateSubscriptionPayload =
  | {
      productType: "target";
      productId: string;
      targetName: string;
      targetCategory: string;
      targetAmount: number;
      frequency: SavingsFrequency;
      startDate: string;
      maturityDate: string;
      autoContribution: boolean;
    }
  | {
      productType: "safebox";
      productId: string;
      savingsAmount: number;
      frequency: SavingsFrequency;
      autoDepositTime: string;
    }
  | {
      productType: "spend-save";
      productId: string;
      method: "percentage" | "fixed";
      percentage?: number;
      fixedAmount?: number;
    };

export function CustomerDetailsView({ customerId }: { customerId: string }) {
  const session = usePrototypeSession();
  const administrator = session?.user.displayName ?? PROTOTYPE_ADMINISTRATOR;
  const staticCustomer = getCustomer(customerId);

  const [fallback, setFallback] = useState<Customer | null>(null);
  const [mainBalance, setMainBalance] = useState<number | null>(null);
  const [management, setManagement] = useState<CustomerManagementData | null>(
    () => (staticCustomer ? buildCustomerManagementData(staticCustomer) : null),
  );
  const [kycRevision, setKycRevision] = useState(0);
  const [data, setData] = useState<CustomerDetailsData | null>(() => {
    const base = createCustomerDetailsData(customerId);
    return base
      ? withKycActivity(base, getCustomer(customerId) ?? null)
      : null;
  });
  const [tab, setTab] = useState<CustomerTab>("overview");
  const [subscribeOpen, setSubscribeOpen] = useState(false);
  const [selectedSubscriptionId, setSelectedSubscriptionId] = useState<
    string | null
  >(null);
  const [selectedTransaction, setSelectedTransaction] =
    useState<UnifiedTransaction | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const customerRecord = staticCustomer ?? fallback;
  const customer = customerRecord
    ? {
        ...customerRecord,
        mainBalance: mainBalance ?? customerRecord.mainBalance,
      }
    : null;

  useEffect(() => {
    if (staticCustomer) return;
    let active = true;
    reportingAdapter
      .getSnapshot()
      .then((snapshot: ReportingSnapshot) => {
        if (!active) return;
        const record = snapshot.customers.find(
          (entry) => entry.customerId === customerId,
        );
        if (record) {
          const nextFallback = fallbackCustomer(record);
          setFallback(nextFallback);
          setData(withKycActivity(emptyDetails(), nextFallback));
          setManagement(buildCustomerManagementData(nextFallback));
        }
      })
      .catch(() => {
        if (active) setFallback(null);
      });
    return () => {
      active = false;
    };
  }, [customerId, staticCustomer]);

  const selectedSubscription = useMemo(
    () =>
      data?.subscriptions.find(
        (subscription) => subscription.id === selectedSubscriptionId,
      ) ?? null,
    [data, selectedSubscriptionId],
  );

  function notify(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(null), 4000);
  }

  function pushActivity(
    entry: Omit<ActivityLogEntry, "id" | "at" | "administrator">,
  ) {
    const record: ActivityLogEntry = {
      ...entry,
      id: createLocalId("act"),
      administrator,
      at: new Date().toISOString(),
    };
    setData((current) =>
      current ? { ...current, activityLog: [record, ...current.activityLog] } : current,
    );
  }

  function handleSubscribe(payload: CreateSubscriptionPayload): {
    subscription?: SavingsSubscription;
    error?: string;
  } {
    if (!customer || !data) {
      return { error: "Customer record is unavailable." };
    }
    const product = getSavingsProduct(payload.productId);
    if (!product || product.status !== "active") {
      return { error: "The selected savings product is not active." };
    }
    const existingOfType = data.subscriptions.filter(
      (item) => item.productType === payload.productType,
    ).length;
    const sequence = String(existingOfType + 1).padStart(2, "0");
    const customerSuffix = customer.id.replace("cus_", "");
    const openedAt = MOCK_NOW;
    let subscription: SavingsSubscription;
    const newSchedules: ContributionScheduleEntry[] = [];

    if (payload.productType === "target" && product.type === "target") {
      const accountId = `TSA-${customerSuffix}-${sequence}`;
      const suggestedContribution = calculateSuggestedContribution(
        payload.targetAmount,
        payload.startDate,
        payload.maturityDate,
        payload.frequency,
      );
      subscription = {
        id: `sub_tgt_${customerSuffix}_${sequence}`,
        productType: "target",
        customerId: customer.id,
        productId: product.id,
        productName: product.name,
        accountId,
        currency: product.currency,
        fundingSource: `Main Balance · ${customer.accountNumber}`,
        openedAt,
        status: "active",
        targetName: payload.targetName.trim(),
        targetCategory: payload.targetCategory,
        targetAmount: payload.targetAmount,
        amountSaved: 0,
        frequency: payload.frequency,
        suggestedContribution,
        startDate: payload.startDate,
        maturityDate: payload.maturityDate,
        autoContribution: payload.autoContribution,
      } satisfies TargetSavingsSubscription;
      if (payload.autoContribution) {
        addScheduleDates(payload.startDate, payload.frequency, 3).forEach(
          (dueDate, index) => {
            newSchedules.push({
              id: `sch_new_${Date.now()}_${index}`,
              customerId: customer.id,
              subscriptionId: subscription.id,
              dueDate,
              dueTime: "07:30",
              expectedAmount: suggestedContribution,
              status: "scheduled",
            });
          },
        );
      }
    } else if (payload.productType === "safebox" && product.type === "safebox") {
      const accountId = `SBX-${customerSuffix}-${sequence}`;
      subscription = {
        id: `sub_sbx_${customerSuffix}_${sequence}`,
        productType: "safebox",
        customerId: customer.id,
        productId: product.id,
        productName: product.name,
        accountId,
        currency: product.currency,
        fundingSource: `Main Balance · ${customer.accountNumber}`,
        openedAt,
        status: "enabled",
        fixedAmount: payload.savingsAmount,
        frequency: payload.frequency,
        autoDepositTime: payload.autoDepositTime,
        totalSaved: 0,
        currentBalance: 0,
        nextDepositDate: calculateNextDepositDate(
          MOCK_NOW.slice(0, 10),
          payload.frequency,
        ),
      } satisfies SafeboxSubscription;
      addScheduleDates(
        MOCK_NOW.slice(0, 10),
        payload.frequency,
        3,
      ).forEach((dueDate, index) => {
        newSchedules.push({
          id: `sch_new_${Date.now()}_sbx_${index}`,
          customerId: customer.id,
          subscriptionId: subscription.id,
          dueDate,
          dueTime: payload.autoDepositTime,
          expectedAmount: payload.savingsAmount,
          status: "scheduled",
        });
      });
    } else if (
      payload.productType === "spend-save" &&
      product.type === "spend-save"
    ) {
      const accountId = `SSV-${customerSuffix}-${sequence}`;
      subscription = {
        id: `sub_sns_${customerSuffix}_${sequence}`,
        productType: "spend-save",
        customerId: customer.id,
        productId: product.id,
        productName: product.name,
        accountId,
        currency: product.currency,
        fundingSource: `Main Balance · ${customer.accountNumber}`,
        openedAt,
        status: "active",
        method: payload.method,
        percentage:
          payload.method === "percentage" ? payload.percentage : undefined,
        fixedAmount: payload.method === "fixed" ? payload.fixedAmount : undefined,
        totalSaved: 0,
        successfulDeductions: 0,
        failedDeductions: 0,
        destinationWallet: `Spend & Save Wallet · ${accountId}`,
        activatedAt: openedAt,
      } satisfies SpendSaveSubscription;
    } else {
      return { error: "Selected product does not match the chosen product type." };
    }

    const activity: ActivityLogEntry = {
      id: createLocalId("act"),
      customerId: customer.id,
      subscriptionId: subscription.id,
      productName: subscription.productName,
      administrator,
      action: "Subscription created",
      newValue: `${subscription.productName} · ${subscription.accountId}`,
      at: new Date().toISOString(),
      outcome: "success",
      note: "No initial debit performed.",
    };

    setData((current) =>
      current
        ? {
            ...current,
            subscriptions: [...current.subscriptions, subscription],
            schedules: [...current.schedules, ...newSchedules],
            activityLog: [activity, ...current.activityLog],
          }
        : current,
    );
    notify(`${subscription.productName} subscription created.`);
    setActionError(null);
    return { subscription };
  }

  function updateSubscription(
    subscriptionId: string,
    updater: (subscription: SavingsSubscription) => SavingsSubscription,
  ) {
    setData((current) =>
      current
        ? {
            ...current,
            subscriptions: current.subscriptions.map((subscription) =>
              subscription.id === subscriptionId
                ? updater(subscription)
                : subscription,
            ),
          }
        : current,
    );
  }

  function nextScheduleEntries(
    subscription: SavingsSubscription,
  ): ContributionScheduleEntry[] {
    const start = MOCK_NOW.slice(0, 10);
    if (subscription.productType === "target") {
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

  function handlePauseSavings(
    subscription: SavingsSubscription,
    reason: string,
  ) {
    const previousValue = subscription.status;
    const now = new Date().toISOString();
    try {
      updateSubscription(subscription.id, (current) => {
        if (current.productType === "target") {
          return {
            ...current,
            status: "paused",
            pausedAt: now,
            pauseReason: reason,
          };
        }
        if (current.productType === "safebox") {
          return {
            ...current,
            status: "paused",
            pausedAt: now,
            pauseReason: reason,
            nextDepositDate: undefined,
          };
        }
        return {
          ...current,
          status: "paused",
          pausedAt: now,
          pauseReason: reason,
        };
      });
      setData((current) =>
        current
          ? {
              ...current,
              schedules: current.schedules.filter(
                (entry) =>
                  entry.subscriptionId !== subscription.id ||
                  entry.status !== "scheduled",
              ),
            }
          : current,
      );
      pushActivity({
        customerId: subscription.customerId,
        subscriptionId: subscription.id,
        productName: subscription.productName,
        action: "Savings account paused",
        previousValue,
        newValue: "paused",
        outcome: "success",
        reason,
        note:
          subscription.productType === "safebox"
            ? "Automatic deposits stopped. Balance retained; no funds returned to Main Balance."
            : subscription.productType === "target"
              ? "Scheduled contributions stopped. Balance and interest records retained; no funds returned to Main Balance."
              : "Future Spend & Save deductions stopped. Wallet balance retained; original transactions preserved.",
      });
      notify(
        `${subscription.productName} paused. Automatic contributions and deductions have stopped.`,
      );
      setActionError(null);
    } catch {
      pushActivity({
        customerId: subscription.customerId,
        subscriptionId: subscription.id,
        productName: subscription.productName,
        action: "Savings account pause failed",
        previousValue,
        newValue: "paused",
        outcome: "failed",
        reason,
      });
      setActionError("The prototype could not pause this savings account.");
    }
  }

  function handleResumeSavings(
    subscription: SavingsSubscription,
    reason: string,
  ) {
    const previousValue = subscription.status;
    try {
      updateSubscription(subscription.id, (current) => {
        if (current.productType === "target") {
          return {
            ...current,
            status: "active",
            pausedAt: undefined,
            pauseReason: undefined,
          };
        }
        if (current.productType === "safebox") {
          return {
            ...current,
            status: "enabled",
            pausedAt: undefined,
            pauseReason: undefined,
            nextDepositDate: calculateNextDepositDate(
              MOCK_NOW.slice(0, 10),
              current.frequency,
            ),
          };
        }
        return {
          ...current,
          status: "active",
          pausedAt: undefined,
          pauseReason: undefined,
        };
      });
      const upcoming = nextScheduleEntries(subscription);
      if (upcoming.length > 0) {
        setData((current) =>
          current
            ? {
                ...current,
                schedules: [...current.schedules, ...upcoming],
              }
            : current,
        );
      }
      pushActivity({
        customerId: subscription.customerId,
        subscriptionId: subscription.id,
        productName: subscription.productName,
        action: "Savings account resumed",
        previousValue,
        newValue:
          subscription.productType === "safebox" ? "enabled" : "active",
        outcome: "success",
        reason: reason || undefined,
        note: "Automatic schedule or savings deductions reactivated.",
      });
      notify(`${subscription.productName} resumed.`);
      setActionError(null);
    } catch {
      pushActivity({
        customerId: subscription.customerId,
        subscriptionId: subscription.id,
        productName: subscription.productName,
        action: "Savings account resume failed",
        previousValue,
        newValue: "active",
        outcome: "failed",
        reason: reason || undefined,
      });
      setActionError("The prototype could not resume this savings account.");
    }
  }

  function handleDisableSavings(
    subscription: SavingsSubscription,
    reason: string,
  ) {
    if (!customer || !data || subscription.status === "disabled") return;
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
      destinationAccount: `Main Balance · ${customer.accountNumber}`,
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
        rate:
          getSavingsProduct(subscription.productId)?.interestRate ?? 0,
        forfeiture: outcome.forfeitedInterest,
        adjustmentNote:
          "Accrued but unposted interest forfeited on account disable per illustrative product terms.",
      });
    }

    updateSubscription(subscription.id, (current) => {
      if (current.productType === "target") {
        return {
          ...current,
          status: "disabled",
          disabledAt: now,
          disableReason: reason || undefined,
          returnedAmount: outcome.returnAmount,
          disableFeeAmount: outcome.feeAmount,
        };
      }
      if (current.productType === "safebox") {
        return {
          ...current,
          status: "disabled",
          disabledAt: now,
          disableReason: reason || undefined,
          returnedAmount: outcome.returnAmount,
          disableFeeAmount: outcome.feeAmount,
          currentBalance: 0,
          nextDepositDate: undefined,
        };
      }
      return {
        ...current,
        status: "disabled",
        disabledAt: now,
        disableReason: reason || undefined,
        returnedAmount: outcome.returnAmount,
        disableFeeAmount: outcome.feeAmount,
      };
    });

    setData((current) =>
      current
        ? {
            ...current,
            schedules: current.schedules.filter(
              (entry) =>
                entry.subscriptionId !== subscription.id ||
                entry.status !== "scheduled",
            ),
            savingsTransactions: [
              ...newTransactions,
              ...current.savingsTransactions,
            ],
            interestRecords: [
              ...newInterestRecords,
              ...current.interestRecords,
            ],
          }
        : current,
    );
    setMainBalance(
      (current) =>
        (current ?? customer.mainBalance) + outcome.returnAmount,
    );
    pushActivity({
      customerId: subscription.customerId,
      subscriptionId: subscription.id,
      productName: subscription.productName,
      action: "Savings account disabled",
      previousValue,
      newValue: "disabled",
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
    });
    notify(
      `${subscription.productName} disabled. ${formatNaira(outcome.returnAmount, outcome.currency)} returned to Main Balance.`,
    );
    setActionError(null);
  }

  function handleSpendSaveRule(
    subscription: SpendSaveSubscription,
    rule: {
      method: "percentage" | "fixed";
      percentage?: number;
      fixedAmount?: number;
    },
  ) {
    const previous = `${subscription.method === "percentage" ? `${subscription.percentage}%` : `₦${subscription.fixedAmount?.toLocaleString("en-NG")}`} (${subscription.method})`;
    const updated = `${rule.method === "percentage" ? `${rule.percentage}%` : `₦${rule.fixedAmount?.toLocaleString("en-NG")}`} (${rule.method})`;
    updateSubscription(subscription.id, (current) =>
      current.productType === "spend-save"
        ? {
            ...current,
            method: rule.method,
            percentage: rule.method === "percentage" ? rule.percentage : undefined,
            fixedAmount: rule.method === "fixed" ? rule.fixedAmount : undefined,
          }
        : current,
    );
    pushActivity({
      customerId: subscription.customerId,
      subscriptionId: subscription.id,
      productName: subscription.productName,
      action: "Savings rule updated",
      previousValue: previous,
      newValue: updated,
      outcome: "success",
    });
    notify("Spend & Save rule updated.");
  }

  function handleKycReset(
    verification: KycVerificationRecord,
    reason: string,
  ): KycResetResult {
    if (!customer) {
      return { ok: false, error: "Customer record is unavailable." };
    }
    if (!hasResetVerificationLimitPermission(session?.user.role)) {
      return {
        ok: false,
        error:
          "Your role does not include the Reset Verification Limit permission.",
      };
    }
    if (!reason.trim()) {
      return { ok: false, error: "Enter the reason for resetting this verification limit." };
    }

    const resets = getKycResets(verification.identifierKey);
    const approvals = getKycExceptionApprovals(verification.identifierKey);
    const now = new Date().toISOString();
    const policy = getKycPolicySnapshot({
      resets,
      approvals,
      now: new Date(now),
    });

    if (!policy.canReset) {
      pushActivity({
        customerId: customer.id,
        action: "Reset limit reached",
        outcome: "failed",
        verificationType: verification.type,
        verificationReference: `${verification.type} ${verification.maskedIdentifier}`,
        previousValue: `${verification.attemptsUsed} attempts used`,
        newValue: "Reset blocked",
        reason,
        note: resetLimitReachedMessage(verification.type),
      });
      return { ok: false, error: resetLimitReachedMessage(verification.type) };
    }

    const useException = !policy.canNormalReset;
    const exception = useException ? policy.approvedException : undefined;
    const reference = nextKycResetReference(verification.type, now);
    const record = {
      id: createLocalId("kyc_rst"),
      reference,
      verificationType: verification.type,
      identifierKey: verification.identifierKey,
      previousAttempts: verification.attemptsUsed,
      newAttempts: 0,
      reason: reason.trim(),
      resetBy: administrator,
      resetByAccountId: administratorAccountId(administrator),
      resetAt: now,
      resetType: useException
        ? ("exception-authorised" as const)
        : ("normal" as const),
      exceptionReference: exception?.reference,
    };
    appendKycReset(record);
    if (exception) {
      consumeKycException({
        identifierKey: verification.identifierKey,
        reference: exception.reference,
        resetReference: reference,
        consumedBy: administrator,
        consumedByAccountId: administratorAccountId(administrator),
        consumedAt: now,
      });
    }

    setManagement((current) =>
      current
        ? {
            ...current,
            kyc: current.kyc.map((entry) =>
              entry.type === verification.type
                ? { ...entry, attemptsUsed: 0 }
                : entry,
            ),
          }
        : current,
    );
    pushActivity({
      customerId: customer.id,
      action: "Verification limit reset",
      outcome: "success",
      verificationType: verification.type,
      verificationReference: `${verification.type} ${verification.maskedIdentifier}`,
      previousValue: `${verification.attemptsUsed} attempts used`,
      newValue: "0 attempts used",
      reason: reason.trim(),
      note: `${useException ? "Exception-authorised reset" : "Normal reset"} ${reference}${
        exception ? ` · Exception approval ${exception.reference} consumed` : ""
      }. Reset reference ${reference}.`,
    });
    if (exception) {
      pushActivity({
        customerId: customer.id,
        action: "Exception approval consumed",
        outcome: "success",
        verificationType: verification.type,
        verificationReference: `${verification.type} ${verification.maskedIdentifier}`,
        previousValue: "approved",
        newValue: "consumed",
        reason: reason.trim(),
        note: `System Administrator approval ${exception.reference} was consumed by reset ${reference}. Approvals are single-use; attempts were reset by the separate reset action.`,
      });
    }
    setKycRevision((current) => current + 1);
    notify(
      useException
        ? `${verification.type} limit reset using exception ${exception?.reference}. Attempts used changed from ${verification.attemptsUsed} to 0.`
        : `${verification.type} limit reset. Attempts used changed from ${verification.attemptsUsed} to 0.`,
    );
    return { ok: true, reset: record, exceptionConsumed: exception };
  }

  async function handleVerifyIdentifier(
    verificationType: "BVN" | "NIN",
    rawIdentifier: string,
  ): Promise<KycLookupResult> {
    if (!customer || !management) {
      return {
        outcome: "blocked",
        failureReason: "Customer KYC data is unavailable.",
        verification: {
          type: verificationType,
          maskedIdentifier: "",
          identifierKey: "",
          identifierMissing: true,
          status: "unverified",
          attemptsUsed: 0,
          maxAttempts: 3,
          lookupHistory: [],
        },
        attemptsRemaining: 0,
        identifierChanged: false,
        existingIdentifierPreserved: false,
      };
    }

    const verification = management.kyc.find(
      (entry) => entry.type === verificationType,
    );
    if (!verification) {
      return {
        outcome: "blocked",
        failureReason: "Verification record is unavailable.",
        verification: {
          type: verificationType,
          maskedIdentifier: "",
          identifierKey: "",
          identifierMissing: true,
          status: "unverified",
          attemptsUsed: 0,
          maxAttempts: 3,
          lookupHistory: [],
        },
        attemptsRemaining: 0,
        identifierChanged: false,
        existingIdentifierPreserved: false,
      };
    }

    const canUpdate = hasUpdateVerificationInformationPermission(
      session?.user.role,
    );
    const canLookup = hasPerformVerificationLookupPermission(
      session?.user.role,
    );
    if (!canUpdate || !canLookup) {
      return {
        outcome: "blocked",
        failureReason:
          "Your role does not include permission to update verification information and perform verification lookups.",
        verification,
        attemptsRemaining: Math.max(
          0,
          verification.maxAttempts - verification.attemptsUsed,
        ),
        identifierChanged: false,
        existingIdentifierPreserved: false,
      };
    }

    const validation = validateVerificationIdentifier(
      verificationType,
      rawIdentifier,
    );
    if (!validation.normalized) {
      return {
        outcome: "blocked",
        failureReason: validation.error,
        verification,
        attemptsRemaining: Math.max(
          0,
          verification.maxAttempts - verification.attemptsUsed,
        ),
        identifierChanged: false,
        existingIdentifierPreserved: false,
      };
    }
    if (verification.attemptsUsed >= verification.maxAttempts) {
      return {
        outcome: "blocked",
        failureReason: `${VERIFICATION_LOOKUP_FAILURE.limitReached} An authorised Reset Verification Limit is required before another lookup can be performed.`,
        verification,
        attemptsRemaining: 0,
        identifierChanged: false,
        existingIdentifierPreserved: false,
      };
    }

    const identifier = validation.normalized;
    const simulation = await simulateVerificationLookup({
      type: verificationType,
      identifier,
    });
    const lookupAt = new Date().toISOString();
    const administratorAccount = administratorAccountId(administrator);
    const masked = maskVerificationIdentifier(identifier);
    const hadIdentifier =
      !verification.identifierMissing && Boolean(verification.identifierKey);
    const oldMasked = verification.maskedIdentifier;
    const oldKey = verification.identifierKey;
    const sameExistingIdentifier =
      hadIdentifier &&
      (verification.identifier
        ? verification.identifier === identifier
        : oldMasked === masked);
    const attemptedKey = sameExistingIdentifier
      ? oldKey
      : identifierKeyFor(verificationType, identifier);
    const identifierChanged = hadIdentifier && !sameExistingIdentifier;
    const nextAttemptNumber = verification.attemptsUsed + 1;
    const existingHistory = verification.lookupHistory.map((entry) => ({
      ...entry,
      maskedIdentifier:
        entry.maskedIdentifier ?? (oldMasked || undefined),
      identifierKey: entry.identifierKey ?? (oldKey || undefined),
    }));

    if (simulation.outcome === "success") {
      const lookupRecord: KycLookupRecord = {
        id: createLocalId("kyc_lkp"),
        verificationType,
        administratorName: administrator,
        administratorAccountId: administratorAccount,
        lookupAt,
        attemptNumber: nextAttemptNumber,
        outcome: "successful",
        maskedIdentifier: masked,
        identifierKey: attemptedKey,
      };
      const previousIdentifiers = [...(verification.previousIdentifiers ?? [])];
      if (identifierChanged) {
        previousIdentifiers.push({
          maskedIdentifier: oldMasked,
          identifierKey: oldKey,
          replacedAt: lookupAt,
          replacedBy: administrator,
        });
      }
      const updated: KycVerificationRecord = {
        ...verification,
        maskedIdentifier: masked,
        identifier,
        identifierKey: attemptedKey,
        identifierMissing: false,
        status: "verified",
        attemptsUsed: nextAttemptNumber,
        lookupHistory: [...existingHistory, lookupRecord],
        previousIdentifiers:
          previousIdentifiers.length > 0 ? previousIdentifiers : undefined,
      };
      setManagement((current) =>
        current
          ? {
              ...current,
              kyc: current.kyc.map((entry) =>
                entry.type === verificationType ? updated : entry,
              ),
            }
          : current,
      );
      pushActivity({
        customerId: customer.id,
        action: "Verification lookup performed",
        outcome: "success",
        verificationType,
        verificationReference: `${verificationType} ${masked}`,
        previousValue: `${verification.attemptsUsed} attempts used`,
        newValue: `${nextAttemptNumber} attempts used`,
        note: `Simulated ${verificationType} verification succeeded. ${
          verification.identifierMissing
            ? "Identifier added"
            : identifierChanged
              ? "Identifier updated"
              : "Identifier verified"
        } and status set to Verified. Lookup attempt ${nextAttemptNumber} by ${administrator} (${administratorAccount}).${
          identifierChanged
            ? ` Previous identifier ${oldMasked} retained in history and excluded from the current identifier's reset allowance.`
            : ""
        }`,
      });
      setKycRevision((current) => current + 1);
      notify(`${verificationType} verified successfully.`);
      return {
        outcome: "success",
        verification: updated,
        lookupRecord,
        lookupAt,
        attemptsRemaining: Math.max(
          0,
          updated.maxAttempts - updated.attemptsUsed,
        ),
        identifierChanged,
        existingIdentifierPreserved: false,
      };
    }

    const failureReason =
      simulation.failureReason ?? "Verification lookup failed.";
    const lookupRecord: KycLookupRecord = {
      id: createLocalId("kyc_lkp"),
      verificationType,
      administratorName: administrator,
      administratorAccountId: administratorAccount,
      lookupAt,
      attemptNumber: nextAttemptNumber,
      outcome: "failed",
      maskedIdentifier: masked,
      identifierKey: attemptedKey,
      failureReason,
    };
    const updated: KycVerificationRecord = {
      ...verification,
      attemptsUsed: nextAttemptNumber,
      lookupHistory: [...existingHistory, lookupRecord],
    };
    setManagement((current) =>
      current
        ? {
            ...current,
            kyc: current.kyc.map((entry) =>
              entry.type === verificationType ? updated : entry,
            ),
          }
        : current,
    );
    pushActivity({
      customerId: customer.id,
      action: "Verification lookup failed",
      outcome: "failed",
      verificationType,
      verificationReference: `${verificationType} ${masked}`,
      previousValue: `${verification.attemptsUsed} attempts used`,
      newValue: `${nextAttemptNumber} attempts used`,
      reason: failureReason,
      note: `Simulated ${verificationType} verification lookup attempt ${nextAttemptNumber} by ${administrator} (${administratorAccount}) failed: ${failureReason} ${
        hadIdentifier
          ? `Existing identifier ${oldMasked} was preserved and remains ${verification.status}.`
          : "No identifier was saved."
      }`,
    });
    setKycRevision((current) => current + 1);
    notify(`Verification unsuccessful: ${failureReason}`);
    return {
      outcome: "failure",
      failureReason,
      verification: updated,
      lookupRecord,
      lookupAt,
      attemptsRemaining: Math.max(
        0,
        updated.maxAttempts - updated.attemptsUsed,
      ),
      identifierChanged: false,
      existingIdentifierPreserved: hadIdentifier,
    };
  }

  function handleRequestAdditionalReset(
    verification: KycVerificationRecord,
    reason: string,
  ): KycResetRequestResult {
    if (!customer) {
      return { ok: false, error: "Customer record is unavailable." };
    }
    if (!hasResetVerificationLimitPermission(session?.user.role)) {
      return {
        ok: false,
        error:
          "Your role does not include permission to request an additional reset.",
      };
    }
    if (verification.type !== "BVN") {
      return {
        ok: false,
        error: "Additional reset requests are supported for BVN verification only.",
      };
    }
    if (
      verification.identifierMissing ||
      !verification.identifierKey ||
      !verification.maskedIdentifier
    ) {
      return {
        ok: false,
        error: "A valid BVN must be recorded before requesting an additional reset.",
      };
    }
    if (!reason.trim()) {
      return {
        ok: false,
        error: "Enter the reason for requesting an additional reset.",
      };
    }
    const resets = getKycResets(verification.identifierKey);
    const approvals = getKycExceptionApprovals(verification.identifierKey);
    const policy = getKycPolicySnapshot({
      resets,
      approvals,
      now: new Date(),
    });
    if (!policy.normalLimitReached) {
      return {
        ok: false,
        error:
          "The normal reset allowance is still available. Use Reset Verification Limit instead.",
      };
    }
    const result = createKycResetRequest({
      customerId: customer.id,
      customerName: customer.name,
      accountNumber: customer.accountNumber,
      maskedIdentifier: verification.maskedIdentifier,
      identifierKey: verification.identifierKey,
      requestedBy: administrator,
      requestedByAccountId: administratorAccountId(administrator),
      requestReason: reason.trim(),
      resetCountAtRequest: policy.resetsLast24h,
    });
    if (!result.ok || !result.request) {
      return {
        ok: false,
        error: result.error ?? "The additional reset request could not be created.",
        existingPending: result.existingPending,
      };
    }
    pushActivity({
      customerId: customer.id,
      action: "Additional reset requested",
      outcome: "success",
      verificationType: "BVN",
      verificationReference: `BVN ${verification.maskedIdentifier}`,
      previousValue: `Reset count ${policy.resetsLast24h}`,
      newValue: `Request ${result.request.requestReference} · pending`,
      reason: reason.trim(),
      note: `Additional reset request ${result.request.requestReference} submitted for System Administrator review. The normal reset restriction remains in place.`,
    });
    setKycRevision((current) => current + 1);
    notify(
      `Additional reset request ${result.request.requestReference} submitted for System Administrator review.`,
    );
    return { ok: true, request: result.request };
  }

  function handleNotificationToggle(
    preferenceId: string,
    channel: NotificationChannel,
    enabled: boolean,
  ) {
    setManagement((current) => {
      if (!current) return current;
      const preference = current.notifications.preferences.find(
        (entry) => entry.id === preferenceId,
      );
      const next = {
        ...current,
        notifications: {
          ...current.notifications,
          preferences: current.notifications.preferences.map((entry) =>
            entry.id === preferenceId
              ? {
                  ...entry,
                  channels: { ...entry.channels, [channel]: enabled },
                }
              : entry,
          ),
        },
      };
      notify(
        `${preference?.category ?? "Notification"} ${channel} preference ${enabled ? "enabled" : "disabled"} (prototype).`,
      );
      return next;
    });
  }

  return (
    <div className="space-y-5" data-testid="customer-profile">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4">
          <Link
            href="/customers"
            className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Back to Customers
          </Link>
          <Link
            href="/reports/mobile-app-versions"
            className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Back to Mobile App Versions
          </Link>
        </div>
        <Link
          href="/customers/tier-upgrade-requests"
          className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground hover:text-foreground"
        >
          Tier Upgrade Requests
          <ExternalLink className="size-3" aria-hidden="true" />
        </Link>
      </div>

      {!customer || !data ? (
        <div className="rounded-xl border border-border bg-card p-6">
          <h1 className="text-lg font-semibold text-foreground">
            Customer not found
          </h1>
          <p className="mt-1 text-[12px] text-muted-foreground">
            No illustrative customer record matches{" "}
            <strong>{customerId}</strong>.
          </p>
        </div>
      ) : (
        <>
          <div className="rounded-xl border border-border bg-card p-4 shadow-xs sm:p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="flex min-w-0 items-start gap-3">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-surface-sunken text-[13px] font-semibold text-foreground">
                  {customer.name
                    .split(" ")
                    .map((part) => part[0])
                    .slice(0, 2)
                    .join("")}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-xl font-semibold tracking-[-0.02em] text-foreground">
                      {customer.name}
                    </h1>
                    <Badge
                      variant={
                        customer.status === "Active"
                          ? "success"
                          : customer.status === "Dormant"
                            ? "warning"
                            : "destructive"
                      }
                    >
                      {customer.status}
                    </Badge>
                    <Badge variant="outline">{customer.accountType}</Badge>
                    <Badge variant="warning">Illustrative data</Badge>
                  </div>
                  <dl className="mt-2 grid gap-x-5 gap-y-1.5 text-[10px] sm:grid-cols-2 xl:grid-cols-4">
                    <div className="flex gap-1.5">
                      <dt className="text-muted-foreground">Customer ID:</dt>
                      <dd className="font-medium text-foreground">
                        {customer.id}
                      </dd>
                    </div>
                    <div className="flex gap-1.5">
                      <dt className="text-muted-foreground">Account number:</dt>
                      <dd className="font-medium tabular-nums text-foreground">
                        {customer.accountNumber}
                      </dd>
                    </div>
                    <div className="flex gap-1.5">
                      <dt className="text-muted-foreground">Phone:</dt>
                      <dd className="font-medium text-foreground">
                        {customer.phone}
                      </dd>
                    </div>
                    <div className="flex min-w-0 gap-1.5">
                      <dt className="text-muted-foreground">Email:</dt>
                      <dd className="truncate font-medium text-foreground">
                        {customer.email}
                      </dd>
                    </div>
                    <div className="flex gap-1.5">
                      <dt className="text-muted-foreground">Registered:</dt>
                      <dd className="font-medium text-foreground">
                        {formatDate(customer.registeredAt)}
                      </dd>
                    </div>
                    <div className="flex gap-1.5">
                      <dt className="text-muted-foreground">Tier:</dt>
                      <dd className="font-medium text-foreground">
                        Tier {customer.tier}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>
              <div className="flex shrink-0 flex-col items-start gap-1 rounded-lg border border-border bg-surface-sunken px-3.5 py-2.5">
                <p className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                  Main Balance ({customer.currency})
                </p>
                <p
                  className="text-lg font-semibold tabular-nums text-foreground"
                  data-testid="customer-main-balance"
                >
                  ₦
                  {customer.mainBalance.toLocaleString("en-NG", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </p>
              </div>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Customer details sections"
            className="flex gap-1 overflow-x-auto border-b border-border"
          >
            {TABS.map((entry) => (
              <button
                key={entry.id}
                type="button"
                role="tab"
                id={`customer-tab-${entry.id}`}
                aria-selected={tab === entry.id}
                aria-controls={`customer-panel-${entry.id}`}
                onClick={() => setTab(entry.id)}
                data-testid={`customer-tab-${entry.id}`}
                className={cn(
                  "relative -mb-px shrink-0 border-b-2 px-3 py-2.5 text-[12px] font-medium transition-colors focus-visible:ring-[2px] focus-visible:ring-ring/20 focus-visible:outline-none",
                  tab === entry.id
                    ? "border-foreground text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {entry.label}
                {entry.id === "savings" && data.subscriptions.length > 0 ? (
                  <span className="ml-1.5 rounded-full bg-muted px-1.5 py-0.5 text-[9px] tabular-nums text-muted-foreground">
                    {data.subscriptions.length}
                  </span>
                ) : null}
              </button>
            ))}
          </div>

          {actionError ? (
            <InlineNotice tone="destructive" testId="customer-action-error">
              {actionError}
            </InlineNotice>
          ) : null}

          <div
            role="tabpanel"
            id={`customer-panel-${tab}`}
            aria-labelledby={`customer-tab-${tab}`}
          >
            {tab === "overview" ? (
              <OverviewTab
                customer={customer}
                data={data}
                customerId={customerId}
                onGoToTab={(next) => setTab(next)}
                onOpenTransaction={(transaction) =>
                  setSelectedTransaction(transaction)
                }
              />
            ) : null}
            {tab === "accounts" ? (
              <AccountsTab
                customer={customer}
                data={data}
                onGoToTab={(next) => setTab(next)}
                onOpenSubscription={(id) => setSelectedSubscriptionId(id)}
              />
            ) : null}
            {tab === "transactions" ? (
              <TransactionsTab
                data={data}
                onOpenTransaction={(transaction) =>
                  setSelectedTransaction(transaction)
                }
              />
            ) : null}
            {tab === "savings" ? (
              <SavingsTab
                customer={customer}
                data={data}
                onSubscribe={() => setSubscribeOpen(true)}
                onSelectSubscription={(id) => setSelectedSubscriptionId(id)}
                onGoToTransactions={() => setTab("transactions")}
              />
            ) : null}
            {tab === "kyc" ? (
              management ? (
                <KycTab
                  customer={customer}
                  verifications={management.kyc}
                  role={session?.user.role}
                  revision={kycRevision}
                  onResetVerification={handleKycReset}
                  onVerifyIdentifier={handleVerifyIdentifier}
                  onRequestAdditionalReset={handleRequestAdditionalReset}
                />
              ) : (
                <InlineNotice>Loading customer management data…</InlineNotice>
              )
            ) : null}
            {tab === "documents" ? (
              management ? (
                <DocumentsTab
                  customer={customer}
                  documents={management.documents}
                />
              ) : (
                <InlineNotice>Loading customer management data…</InlineNotice>
              )
            ) : null}
            {tab === "security" ? (
              management ? (
                <SecurityTab
                  customer={customer}
                  security={management.security}
                />
              ) : (
                <InlineNotice>Loading customer management data…</InlineNotice>
              )
            ) : null}
            {tab === "notifications" ? (
              management ? (
                <NotificationsTab
                  customer={customer}
                  notifications={management.notifications}
                  onTogglePreference={handleNotificationToggle}
                />
              ) : (
                <InlineNotice>Loading customer management data…</InlineNotice>
              )
            ) : null}
            {tab === "bonuses" ? (
              management ? (
                <BonusStructuresTab
                  customer={customer}
                  bonusStructures={management.bonusStructures}
                />
              ) : (
                <InlineNotice>Loading customer management data…</InlineNotice>
              )
            ) : null}
            {tab === "activity" ? (
              <ActivityLogTab entries={data.activityLog} />
            ) : null}
            {tab === "addresses" ? (
              management ? (
                <AddressUpdatesTab
                  customer={customer}
                  addresses={management.addresses}
                />
              ) : (
                <InlineNotice>Loading customer management data…</InlineNotice>
              )
            ) : null}
          </div>

          {subscribeOpen ? (
            <SubscribeSavingsDialog
              customer={customer}
              onCancel={() => setSubscribeOpen(false)}
              onSubmit={handleSubscribe}
            />
          ) : null}

          {selectedSubscription ? (
            <SavingsAccountDrawer
              subscription={selectedSubscription}
              data={data}
              customer={customer}
              onClose={() => setSelectedSubscriptionId(null)}
              onPause={handlePauseSavings}
              onResume={handleResumeSavings}
              onDisable={handleDisableSavings}
              onEditSpendSaveRule={handleSpendSaveRule}
            />
          ) : null}

          {selectedTransaction ? (
            <TransactionDetailDrawer
              transaction={selectedTransaction}
              data={data}
              onClose={() => setSelectedTransaction(null)}
            />
          ) : null}

          {toast ? (
            <div
              role="status"
              data-testid="customer-toast"
              className="fixed right-4 bottom-4 z-[70] max-w-sm rounded-lg border border-border bg-card px-4 py-3 text-[11px] text-foreground shadow-lg"
            >
              {toast}
            </div>
          ) : null}

          <div className="flex items-center gap-3">
            <p className="text-[10px] leading-4 text-muted-foreground">
              All customer, savings, product and transaction records on this
              page are illustrative prototype data held in memory. Actions
              (subscriptions, account controls, rule changes) update this demo
              only and are not persisted to a backend.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
