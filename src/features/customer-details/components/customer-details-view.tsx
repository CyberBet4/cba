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
  calculateNextDepositDate,
  calculateSuggestedContribution,
} from "@/features/customer-details/lib/savings";
import { formatDate } from "@/features/reporting/lib/format";
import type {
  ActivityLogEntry,
  ContributionScheduleEntry,
  Customer,
  CustomerDetailsData,
  SafeboxSubscription,
  SavingsFrequency,
  SavingsSubscription,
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
  | "activity";

const TABS: Array<{ id: CustomerTab; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "accounts", label: "Accounts" },
  { id: "transactions", label: "Transactions" },
  { id: "savings", label: "Savings" },
  { id: "activity", label: "Activity Log" },
];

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
  const [data, setData] = useState<CustomerDetailsData | null>(() =>
    createCustomerDetailsData(customerId),
  );
  const [tab, setTab] = useState<CustomerTab>("overview");
  const [subscribeOpen, setSubscribeOpen] = useState(false);
  const [selectedSubscriptionId, setSelectedSubscriptionId] = useState<
    string | null
  >(null);
  const [selectedTransaction, setSelectedTransaction] =
    useState<UnifiedTransaction | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const customer = staticCustomer ?? fallback;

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
          setFallback(fallbackCustomer(record));
          setData(emptyDetails());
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
      id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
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
      id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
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

  function handleSafeboxStatus(
    subscription: SafeboxSubscription,
    action: "pause" | "resume" | "disable",
  ) {
    const nextStatus =
      action === "pause" ? "paused" : action === "resume" ? "enabled" : "disabled";
    const previousValue = subscription.status;
    const nextDepositDate =
      nextStatus === "enabled"
        ? calculateNextDepositDate(MOCK_NOW.slice(0, 10), subscription.frequency)
        : undefined;
    try {
      updateSubscription(subscription.id, (current) =>
        current.productType === "safebox"
          ? { ...current, status: nextStatus, nextDepositDate }
          : current,
      );
      pushActivity({
        customerId: subscription.customerId,
        subscriptionId: subscription.id,
        productName: subscription.productName,
        action:
          action === "pause"
            ? "Safebox paused"
            : action === "resume"
              ? "Safebox resumed"
              : "Safebox disabled",
        previousValue,
        newValue: nextStatus,
        outcome: "success",
      });
      notify(
        action === "pause"
          ? "Safebox paused."
          : action === "resume"
            ? "Safebox resumed."
            : "Safebox disabled.",
      );
      setActionError(null);
    } catch {
      pushActivity({
        customerId: subscription.customerId,
        subscriptionId: subscription.id,
        productName: subscription.productName,
        action: "Safebox status update failed",
        previousValue,
        newValue: nextStatus,
        outcome: "failed",
      });
      setActionError("The prototype could not update the Safebox status.");
    }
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

  function handleDisableSpendSave(subscription: SpendSaveSubscription) {
    if (subscription.status === "disabled") return;
    updateSubscription(subscription.id, (current) =>
      current.productType === "spend-save"
        ? { ...current, status: "disabled" }
        : current,
    );
    pushActivity({
      customerId: subscription.customerId,
      subscriptionId: subscription.id,
      productName: subscription.productName,
      action: "Spend & Save subscription disabled",
      previousValue: subscription.status,
      newValue: "disabled",
      outcome: "success",
    });
    notify("Spend & Save subscription disabled.");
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
                <p className="text-lg font-semibold tabular-nums text-foreground">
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
            {tab === "activity" ? (
              <ActivityLogTab entries={data.activityLog} />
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
              onSafeboxStatus={handleSafeboxStatus}
              onEditSpendSaveRule={handleSpendSaveRule}
              onDisableSpendSave={handleDisableSpendSave}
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
