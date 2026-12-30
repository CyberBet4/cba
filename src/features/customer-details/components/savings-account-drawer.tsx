"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Pencil,
  Wallet,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  useAnimatedDialogClose,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  DisableSavingsDialog,
  PauseResumeDialog,
} from "@/features/customer-details/components/account-control-dialogs";
import {
  EmptyState,
  Field,
  InlineNotice,
  SectionCard,
  SideDrawer,
  StatusBadge,
  transactionTone,
} from "@/features/customer-details/components/shared";
import { formatDate, formatDateTime } from "@/features/reporting/lib/format";
import {
  formatFrequency,
  formatNaira,
  formatPercentValue,
  formatTitleCase,
} from "@/features/customer-details/lib/format";
import {
  calculateDisableOutcome,
  interestTotalsForSubscription,
  isSafeboxSubscription,
  isSpendSaveSubscription,
  isTargetSubscription,
  spendSaveTotalsForSubscription,
  subscriptionStatusLabel,
  subscriptionStatusTone,
  targetOutstanding,
  targetProgress,
  validateSpendSaveSubscription,
} from "@/features/customer-details/lib/savings";
import { getSavingsProductById } from "@/features/customer-details/lib/savings-store";
import type {
  Customer,
  CustomerDetailsData,
  InterestRecord,
  SafeboxSubscription,
  SavingsSubscription,
  SavingsTransaction,
  SpendSaveProduct,
  SpendSaveSubscription,
  TargetSavingsSubscription,
} from "@/features/customer-details/types";
import { cn } from "@/lib/utils";

function HistoryFilters({
  type,
  status,
  from,
  to,
  onTypeChange,
  onStatusChange,
  onFromChange,
  onToChange,
  typeOptions,
}: {
  type: string;
  status: string;
  from: string;
  to: string;
  onTypeChange: (value: string) => void;
  onStatusChange: (value: string) => void;
  onFromChange: (value: string) => void;
  onToChange: (value: string) => void;
  typeOptions: string[];
}) {
  return (
    <div className="mb-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
      <div className="space-y-1">
        <Label htmlFor="history-type" className="text-[10px]">
          Transaction type
        </Label>
        <Select
          id="history-type"
          data-testid="history-filter-type"
          value={type}
          onChange={(event) => onTypeChange(event.target.value)}
        >
          <option value="all">All types</option>
          {typeOptions.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </Select>
      </div>
      <div className="space-y-1">
        <Label htmlFor="history-status" className="text-[10px]">
          Status
        </Label>
        <Select
          id="history-status"
          data-testid="history-filter-status"
          value={status}
          onChange={(event) => onStatusChange(event.target.value)}
        >
          <option value="all">All statuses</option>
          <option value="successful">Successful</option>
          <option value="pending">Pending</option>
          <option value="failed">Failed</option>
        </Select>
      </div>
      <div className="space-y-1">
        <Label htmlFor="history-from" className="text-[10px]">
          From date
        </Label>
        <Input
          id="history-from"
          data-testid="history-filter-from"
          type="date"
          value={from}
          onChange={(event) => onFromChange(event.target.value)}
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor="history-to" className="text-[10px]">
          To date
        </Label>
        <Input
          id="history-to"
          data-testid="history-filter-to"
          type="date"
          value={to}
          onChange={(event) => onToChange(event.target.value)}
        />
      </div>
    </div>
  );
}

function filterTransactions(
  rows: SavingsTransaction[],
  filters: { type: string; status: string; from: string; to: string },
) {
  return rows.filter((row) => {
    if (filters.type !== "all" && row.type !== filters.type) return false;
    if (filters.status !== "all" && row.status !== filters.status) return false;
    const dateKey = row.date.slice(0, 10);
    if (filters.from && dateKey < filters.from) return false;
    if (filters.to && dateKey > filters.to) return false;
    return true;
  });
}

function SavingsHistoryTable({
  rows,
  showOriginal = false,
  emptyMessage,
  testId,
}: {
  rows: SavingsTransaction[];
  showOriginal?: boolean;
  emptyMessage: string;
  testId?: string;
}) {
  if (rows.length === 0) {
    return (
      <div
        className="rounded-lg border border-dashed border-border bg-surface-sunken px-4 py-5 text-center text-[10px] text-muted-foreground"
        data-testid={testId}
      >
        {emptyMessage}
      </div>
    );
  }
  return (
    <div className="overflow-x-auto" data-testid={testId}>
      <table className="w-full min-w-[760px] text-left text-[10px]">
        <thead>
          <tr className="border-b border-border text-[9px] tracking-[0.05em] text-muted-foreground uppercase">
            <th className="py-2 pr-2 font-medium">Reference</th>
            <th className="py-2 pr-2 font-medium">Type</th>
            <th className="py-2 pr-2 text-right font-medium">Amount</th>
            <th className="py-2 pr-2 font-medium">Debit account</th>
            <th className="py-2 pr-2 font-medium">Credit account</th>
            <th className="py-2 pr-2 font-medium">Date</th>
            <th className="py-2 pr-2 font-medium">Status</th>
            <th className="py-2 font-medium">Narration</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((row) => (
            <tr key={row.id} data-testid={`history-row-${row.reference}`}>
              <td className="py-2 pr-2 align-top font-medium tabular-nums text-foreground">
                {row.reference}
                {showOriginal && row.originalTransactionRef ? (
                  <p className="mt-0.5 text-[9px] font-normal text-muted-foreground">
                    Original: {row.originalTransactionRef}
                  </p>
                ) : null}
              </td>
              <td className="py-2 pr-2 align-top text-foreground">{row.type}</td>
              <td className="py-2 pr-2 text-right align-top tabular-nums text-foreground">
                {row.direction === "credit" ? "+" : "−"}
                {formatNaira(row.amount, row.currency)}
              </td>
              <td className="py-2 pr-2 align-top text-muted-foreground">
                {row.sourceAccount}
              </td>
              <td className="py-2 pr-2 align-top text-muted-foreground">
                {row.destinationAccount}
              </td>
              <td className="py-2 pr-2 align-top whitespace-nowrap text-muted-foreground">
                {formatDateTime(row.date)}
              </td>
              <td className="py-2 pr-2 align-top">
                <StatusBadge tone={transactionTone(row.status)}>
                  {formatTitleCase(row.status)}
                </StatusBadge>
              </td>
              <td className="py-2 align-top text-muted-foreground">
                {row.narration}
                {row.failureReason ? (
                  <p className="mt-0.5 text-[9px] text-destructive">
                    Failure reason: {row.failureReason}
                  </p>
                ) : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function FilterableHistory({
  title,
  description,
  rows,
  emptyMessage,
  testId,
  showOriginal,
}: {
  title: string;
  description: string;
  rows: SavingsTransaction[];
  emptyMessage: string;
  testId: string;
  showOriginal?: boolean;
}) {
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const typeOptions = useMemo(
    () => [...new Set(rows.map((row) => row.type))],
    [rows],
  );
  const filtered = filterTransactions(rows, { type, status, from, to });

  return (
    <SectionCard title={title} description={description} testId={testId}>
      <HistoryFilters
        type={type}
        status={status}
        from={from}
        to={to}
        onTypeChange={setType}
        onStatusChange={setStatus}
        onFromChange={setFrom}
        onToChange={setTo}
        typeOptions={typeOptions}
      />
      <p className="mb-2 text-[9px] text-muted-foreground">
        Showing {filtered.length} of {rows.length} record
        {rows.length === 1 ? "" : "s"}.
      </p>
      <SavingsHistoryTable
        rows={filtered}
        emptyMessage={rows.length === 0 ? emptyMessage : "No records match the selected filters."}
        testId={`${testId}-table`}
        showOriginal={showOriginal}
      />
    </SectionCard>
  );
}

function InterestHistorySection({
  records,
  currency,
}: {
  records: InterestRecord[];
  currency: string;
}) {
  const sorted = [...records].sort(
    (left, right) =>
      new Date(right.accrualDate).getTime() -
      new Date(left.accrualDate).getTime(),
  );
  const totals = records.reduce(
    (acc, record) => {
      if (record.postedDate && record.postedAmount !== undefined) {
        acc.posted += record.postedAmount;
      } else {
        acc.accrued +=
          record.accruedAmount -
          (record.forfeiture ?? 0) +
          (record.adjustment ?? 0);
      }
      acc.forfeited += record.forfeiture ?? 0;
      return acc;
    },
    { posted: 0, accrued: 0, forfeited: 0 },
  );

  return (
    <SectionCard
      title="Interest history"
      description="Accrued (unposted) interest and posted interest are recorded separately with accrual period, rate, postings, adjustments and forfeitures."
      testId="interest-history"
    >
      <div className="mb-3 grid gap-2 sm:grid-cols-3">
        <div className="rounded-md border border-border bg-surface-sunken px-3 py-2">
          <p className="text-[9px] tracking-[0.05em] text-muted-foreground uppercase">
            Accrued (not yet posted)
          </p>
          <p className="mt-0.5 text-[12px] font-semibold tabular-nums text-foreground">
            {formatNaira(totals.accrued, currency)}
          </p>
        </div>
        <div className="rounded-md border border-border bg-surface-sunken px-3 py-2">
          <p className="text-[9px] tracking-[0.05em] text-muted-foreground uppercase">
            Posted interest
          </p>
          <p className="mt-0.5 text-[12px] font-semibold tabular-nums text-foreground">
            {formatNaira(totals.posted, currency)}
          </p>
        </div>
        <div className="rounded-md border border-border bg-surface-sunken px-3 py-2">
          <p className="text-[9px] tracking-[0.05em] text-muted-foreground uppercase">
            Forfeited
          </p>
          <p className="mt-0.5 text-[12px] font-semibold tabular-nums text-foreground">
            {formatNaira(totals.forfeited, currency)}
          </p>
        </div>
      </div>
      {sorted.length === 0 ? (
        <EmptyState
          title="No interest history yet"
          description="Interest accrual records will appear here once the savings account starts earning interest."
          testId="interest-history-empty"
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-[10px]">
            <thead>
              <tr className="border-b border-border text-[9px] tracking-[0.05em] text-muted-foreground uppercase">
                <th className="py-2 pr-2 font-medium">Accrual period</th>
                <th className="py-2 pr-2 font-medium">Accrual date</th>
                <th className="py-2 pr-2 text-right font-medium">
                  Accrued
                </th>
                <th className="py-2 pr-2 font-medium">Posting date</th>
                <th className="py-2 pr-2 text-right font-medium">
                  Posted
                </th>
                <th className="py-2 pr-2 text-right font-medium">Rate</th>
                <th className="py-2 font-medium">Adjustment / forfeiture</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {sorted.map((record) => (
                <tr key={record.id} data-testid={`interest-row-${record.id}`}>
                  <td className="py-2 pr-2 align-top font-medium text-foreground">
                    {record.accrualPeriod}
                  </td>
                  <td className="py-2 pr-2 align-top whitespace-nowrap text-muted-foreground">
                    {formatDateTime(record.accrualDate)}
                  </td>
                  <td className="py-2 pr-2 text-right align-top tabular-nums text-foreground">
                    {formatNaira(record.accruedAmount, currency)}
                  </td>
                  <td className="py-2 pr-2 align-top whitespace-nowrap text-muted-foreground">
                    {record.postedDate
                      ? formatDateTime(record.postedDate)
                      : record.postedAmount !== undefined
                        ? "—"
                        : "Not yet posted"}
                  </td>
                  <td className="py-2 pr-2 text-right align-top tabular-nums text-foreground">
                    {record.postedAmount !== undefined
                      ? formatNaira(record.postedAmount, currency)
                      : "—"}
                  </td>
                  <td className="py-2 pr-2 text-right align-top tabular-nums text-muted-foreground">
                    {record.rate}% p.a.
                  </td>
                  <td className="py-2 align-top text-muted-foreground">
                    {record.forfeiture
                      ? `Forfeited ${formatNaira(record.forfeiture, currency)}`
                      : ""}
                    {record.adjustment
                      ? `${record.forfeiture ? " · " : ""}Adjustment ${formatNaira(record.adjustment, currency)}`
                      : ""}
                    {record.adjustmentNote ? (
                      <p className="mt-0.5 text-[9px]">{record.adjustmentNote}</p>
                    ) : null}
                    {!record.forfeiture && !record.adjustment && !record.adjustmentNote
                      ? "—"
                      : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </SectionCard>
  );
}

function ScheduleSection({
  rows,
  title,
  description,
  testId,
}: {
  rows: CustomerDetailsData["schedules"];
  title: string;
  description: string;
  testId: string;
}) {
  const sorted = [...rows].sort(
    (left, right) =>
      new Date(left.dueDate).getTime() - new Date(right.dueDate).getTime(),
  );
  return (
    <SectionCard title={title} description={description} testId={testId}>
      {sorted.length === 0 ? (
        <EmptyState
          title="No schedule entries"
          description="No contribution or deposit schedule is configured for this subscription."
          testId={`${testId}-empty`}
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-left text-[10px]">
            <thead>
              <tr className="border-b border-border text-[9px] tracking-[0.05em] text-muted-foreground uppercase">
                <th className="py-2 pr-2 font-medium">Expected date</th>
                <th className="py-2 pr-2 font-medium">Time</th>
                <th className="py-2 pr-2 text-right font-medium">
                  Expected amount
                </th>
                <th className="py-2 pr-2 text-right font-medium">
                  Actual amount
                </th>
                <th className="py-2 pr-2 font-medium">Status</th>
                <th className="py-2 font-medium">Reference / failure</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {sorted.map((entry) => (
                <tr key={entry.id} data-testid={`schedule-row-${entry.id}`}>
                  <td className="py-2 pr-2 align-top whitespace-nowrap text-foreground">
                    {formatDate(`${entry.dueDate}T00:00:00`)}
                  </td>
                  <td className="py-2 pr-2 align-top text-muted-foreground">
                    {entry.dueTime ?? "—"}
                  </td>
                  <td className="py-2 pr-2 text-right align-top tabular-nums text-foreground">
                    {formatNaira(entry.expectedAmount)}
                  </td>
                  <td className="py-2 pr-2 text-right align-top tabular-nums text-muted-foreground">
                    {entry.actualAmount !== undefined
                      ? formatNaira(entry.actualAmount)
                      : "—"}
                  </td>
                  <td className="py-2 pr-2 align-top">
                    <StatusBadge tone={transactionTone(entry.status)}>
                      {formatTitleCase(entry.status)}
                    </StatusBadge>
                  </td>
                  <td className="py-2 align-top text-muted-foreground">
                    {entry.transactionRef ?? "—"}
                    {entry.failureReason ? (
                      <p className="mt-0.5 text-[9px] text-destructive">
                        {entry.failureReason}
                      </p>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </SectionCard>
  );
}

function EditSpendSaveRuleDialog({
  subscription,
  product,
  onCancel,
  onSave,
}: {
  subscription: SpendSaveSubscription;
  product: SpendSaveProduct;
  onCancel: () => void;
  onSave: (rule: {
    method: "percentage" | "fixed";
    percentage?: number;
    fixedAmount?: number;
  }) => void;
}) {
  const [method, setMethod] = useState<"percentage" | "fixed" | "">(
    subscription.method,
  );
  const [percentage, setPercentage] = useState(
    subscription.percentage !== undefined ? String(subscription.percentage) : "",
  );
  const [fixedAmount, setFixedAmount] = useState(
    subscription.fixedAmount !== undefined
      ? String(subscription.fixedAmount)
      : "",
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const dialog = useAnimatedDialogClose(onCancel);

  function save() {
    const result = validateSpendSaveSubscription(product, {
      productId: product.id,
      method,
      percentage,
      fixedAmount,
    });
    setErrors(result.errors);
    if (Object.keys(result.errors).length > 0) return;
    dialog.requestClose(() =>
      onSave({
        method: method as "percentage" | "fixed",
        percentage: method === "percentage" ? Number(percentage) : undefined,
        fixedAmount: method === "fixed" ? Number(fixedAmount) : undefined,
      }),
    );
  }

  return (
    <Dialog open={dialog.open} onOpenChange={dialog.onOpenChange}>
      <DialogContent data-testid="edit-rule-dialog">
        <DialogTitle>Edit savings rule</DialogTitle>
        <DialogDescription>
          Update the Spend &amp; Save deduction rule. Limits come from{" "}
          {product.name}. Changes apply to future eligible transactions only and
          are recorded in the customer activity log.
        </DialogDescription>
        <div className="mt-4 space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="edit-rule-method">Savings method</Label>
            <Select
              id="edit-rule-method"
              data-testid="edit-rule-method"
              value={method}
              onChange={(event) =>
                setMethod(event.target.value as "percentage" | "fixed")
              }
            >
              <option value="">Select method</option>
              {product.methods.includes("percentage") ? (
                <option value="percentage">Percentage-Based</option>
              ) : null}
              {product.methods.includes("fixed") ? (
                <option value="fixed">Fixed Amount</option>
              ) : null}
            </Select>
            {errors.method ? (
              <p className="text-[10px] text-destructive" role="alert">
                {errors.method}
              </p>
            ) : null}
          </div>
          {method === "percentage" ? (
            <div className="space-y-1.5">
              <Label htmlFor="edit-rule-percentage">
                Savings percentage (%)
              </Label>
              <Input
                id="edit-rule-percentage"
                data-testid="edit-rule-percentage"
                type="number"
                min={product.percentageMin}
                max={product.percentageMax}
                value={percentage}
                onChange={(event) => setPercentage(event.target.value)}
              />
              <p className="text-[9px] text-muted-foreground">
                Allowed: {product.percentageMin}% – {product.percentageMax}%
              </p>
              {errors.percentage ? (
                <p className="text-[10px] text-destructive" role="alert">
                  {errors.percentage}
                </p>
              ) : null}
            </div>
          ) : null}
          {method === "fixed" ? (
            <div className="space-y-1.5">
              <Label htmlFor="edit-rule-fixed-amount">Savings amount (₦)</Label>
              <Input
                id="edit-rule-fixed-amount"
                data-testid="edit-rule-fixed-amount"
                type="number"
                min={product.fixedMin}
                max={product.fixedMax}
                value={fixedAmount}
                onChange={(event) => setFixedAmount(event.target.value)}
              />
              <p className="text-[9px] text-muted-foreground">
                Allowed: ₦{product.fixedMin.toLocaleString("en-NG")} – ₦
                {product.fixedMax.toLocaleString("en-NG")}
              </p>
              {errors.fixedAmount ? (
                <p className="text-[10px] text-destructive" role="alert">
                  {errors.fixedAmount}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
        <div className="mt-5 flex justify-end gap-2 border-t border-border pt-4">
          <Button
            type="button"
            variant="secondary"
            onClick={() => dialog.requestClose()}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={save}
            data-testid="save-rule-button"
          >
            Save rule
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function TransactionMiniRow({
  transaction,
  originalRef,
}: {
  transaction: SavingsTransaction;
  originalRef?: string;
}) {
  return (
    <div className="rounded-lg border border-border px-3 py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[10px] font-medium text-foreground">
          {transaction.type} ·{" "}
          <span className="tabular-nums">{transaction.reference}</span>
        </p>
        <span className="text-[11px] font-medium tabular-nums text-foreground">
          {formatNaira(transaction.amount, transaction.currency)}
        </span>
      </div>
      <p className="mt-0.5 text-[9px] text-muted-foreground">
        {formatDateTime(transaction.date)} · {transaction.narration}
      </p>
      {transaction.originalTransactionRef ? (
        <p className="mt-1 text-[9px] text-muted-foreground">
          Original transaction: {transaction.originalTransactionRef}
          {transaction.originalTransactionAmount !== undefined
            ? ` · ${formatNaira(transaction.originalTransactionAmount, transaction.currency)}`
            : ""}
          {originalRef ? ` · ${originalRef}` : ""}
        </p>
      ) : null}
      {transaction.failureReason ? (
        <p className="mt-1 text-[9px] text-destructive">
          Failure reason: {transaction.failureReason}
        </p>
      ) : null}
      <div className="mt-1.5">
        <StatusBadge tone={transactionTone(transaction.status)}>
          {formatTitleCase(transaction.status)}
        </StatusBadge>
      </div>
    </div>
  );
}

export function SavingsAccountDrawer({
  subscription,
  data,
  customer,
  onClose,
  onPause,
  onResume,
  onDisable,
  onEditSpendSaveRule,
}: {
  subscription: SavingsSubscription;
  data: CustomerDetailsData;
  customer: Customer;
  onClose: () => void;
  onPause: (subscription: SavingsSubscription, reason: string) => void;
  onResume: (subscription: SavingsSubscription, reason: string) => void;
  onDisable: (subscription: SavingsSubscription, reason: string) => void;
  onEditSpendSaveRule: (
    subscription: SpendSaveSubscription,
    rule: {
      method: "percentage" | "fixed";
      percentage?: number;
      fixedAmount?: number;
    },
  ) => void;
}) {
  const [pauseAction, setPauseAction] = useState<"pause" | "resume" | null>(
    null,
  );
  const [disableOpen, setDisableOpen] = useState(false);
  const [editRuleOpen, setEditRuleOpen] = useState(false);

  const product = getSavingsProductById(subscription.productId);
  const subscriptionTransactions = useMemo(
    () =>
      data.savingsTransactions
        .filter((transaction) => transaction.subscriptionId === subscription.id)
        .sort(
          (left, right) =>
            new Date(right.date).getTime() - new Date(left.date).getTime(),
        ),
    [data.savingsTransactions, subscription.id],
  );
  const scheduleRows = data.schedules.filter(
    (entry) => entry.subscriptionId === subscription.id,
  );
  const interestRecords = data.interestRecords.filter(
    (record) => record.subscriptionId === subscription.id,
  );
  const disableOutcome = calculateDisableOutcome(
    subscription,
    data.interestRecords,
    data.savingsTransactions,
  );
  const isPaused = subscription.status === "paused";
  const isDisabled = subscription.status === "disabled";
  const isCompleted =
    subscription.productType === "target" &&
    (subscription.status === "matured" || subscription.status === "withdrawn");
  const controlPrefix =
    subscription.productType === "safebox"
      ? "safebox"
      : subscription.productType === "spend-save"
        ? "spend-save"
        : "target";

  return (
    <SideDrawer
      title={subscription.productName}
      description={`${customer.name} · ${subscription.accountId}`}
      onClose={onClose}
      testId="savings-detail-drawer"
      footer={(requestClose) => (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[9px] text-muted-foreground">
            Prototype account detail · illustrative data only
          </p>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={requestClose}
          >
            Close
          </Button>
        </div>
      )}
    >
      <div className="space-y-4" data-testid={`savings-detail-${subscription.productType}`}>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge tone={subscriptionStatusTone(subscription)}>
            {subscriptionStatusLabel(subscription)}
          </StatusBadge>
          <Badge variant="outline">
            {subscription.productType === "target"
              ? "Target Savings"
              : subscription.productType === "safebox"
                ? "Safebox Savings"
                : "Spend & Save"}
          </Badge>
          <span className="text-[9px] text-muted-foreground">
            {subscription.productName} · Account ID {subscription.accountId}
          </span>
        </div>

        {isTargetSubscription(subscription) ? (
          <TargetDetails
            subscription={subscription}
            customer={customer}
            productRate={
              product && product.type === "target"
                ? product.interestRate
                : undefined
            }
            withdrawalConditions={product?.withdrawalConditions ?? "Unavailable"}
            earlyWithdrawalFeePct={
              product && product.type === "target"
                ? product.earlyWithdrawalFeePct
                : undefined
            }
            interestRecords={interestRecords}
            scheduleRows={scheduleRows}
            transactions={subscriptionTransactions}
            currency={subscription.currency}
          />
        ) : null}

        {isSafeboxSubscription(subscription) ? (
          <SafeboxDetails
            subscription={subscription}
            currency={subscription.currency}
            interestRecords={interestRecords}
            scheduleRows={scheduleRows}
            transactions={subscriptionTransactions}
            withdrawalConditions={
              product?.withdrawalConditions ?? "Unavailable"
            }
            breakFeePct={
              product && product.type === "safebox"
                ? product.breakFeePct
                : undefined
            }
          />
        ) : null}

        {isSpendSaveSubscription(subscription) ? (
          <SpendSaveDetails
            subscription={subscription}
            product={product && product.type === "spend-save" ? product : undefined}
            data={data}
            currency={subscription.currency}
            transactions={subscriptionTransactions}
            onEditRule={() => setEditRuleOpen(true)}
          />
        ) : null}

        <SectionCard
          title="Account controls"
          description="Pause stops future schedules or savings deductions and keeps the balance in the account. Disable terminates the subscription and returns the remaining balance to Main Balance after configured fees or forfeiture."
          testId="savings-account-controls"
        >
          {isCompleted ? (
            <InlineNotice>
              This Target Savings account is completed. No further controls are
              available; historical transactions, interest and schedule records
              remain preserved.
            </InlineNotice>
          ) : isDisabled ? (
            <div className="space-y-2">
              <InlineNotice>
                This savings account is disabled. It no longer earns or accepts
                contributions, and its remaining balance was returned to the
                customer&apos;s Main Balance. Historical savings transactions,
                interest records and administrative history remain preserved.
              </InlineNotice>
              <dl className="grid gap-2 text-[10px] sm:grid-cols-3">
                <Field label="Amount returned">
                  {subscription.returnedAmount !== undefined
                    ? formatNaira(subscription.returnedAmount, subscription.currency)
                    : "—"}
                </Field>
                <Field label="Fee applied">
                  {subscription.disableFeeAmount !== undefined
                    ? formatNaira(subscription.disableFeeAmount, subscription.currency)
                    : "None"}
                </Field>
                <Field label="Disabled at">
                  {subscription.disabledAt
                    ? formatDateTime(subscription.disabledAt)
                    : "—"}
                </Field>
              </dl>
            </div>
          ) : (
            <div className="space-y-2.5">
              {isPaused ? (
                <InlineNotice tone="warning">
                  This account is paused. Scheduled contributions/deposits or
                  Spend &amp; Save deductions are stopped; the existing balance
                  remains in the account.
                  {subscription.pauseReason
                    ? ` Reason: ${subscription.pauseReason}`
                    : ""}
                </InlineNotice>
              ) : null}
              <div className="flex flex-wrap items-center gap-2">
                {!isPaused ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => setPauseAction("pause")}
                    data-testid={`${controlPrefix}-pause-button`}
                  >
                    Pause
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setPauseAction("resume")}
                    data-testid={`${controlPrefix}-resume-button`}
                  >
                    Resume
                  </Button>
                )}
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  onClick={() => setDisableOpen(true)}
                  data-testid={`${controlPrefix}-disable-button`}
                >
                  Disable
                </Button>
              </div>
              <p className="text-[9px] text-muted-foreground">
                Disabling returns the expected{" "}
                {formatNaira(disableOutcome.returnAmount, subscription.currency)}{" "}
                to Main Balance after applicable fees and interest forfeiture.
                The confirmation step shows the full calculation.
              </p>
            </div>
          )}
        </SectionCard>
      </div>

      {pauseAction ? (
        <PauseResumeDialog
          subscription={subscription}
          action={pauseAction}
          onCancel={() => setPauseAction(null)}
          onSubmit={(reason) => {
            if (pauseAction === "pause") onPause(subscription, reason);
            else onResume(subscription, reason);
            setPauseAction(null);
          }}
        />
      ) : null}

      {disableOpen ? (
        <DisableSavingsDialog
          subscription={subscription}
          customer={customer}
          outcome={disableOutcome}
          onCancel={() => setDisableOpen(false)}
          onConfirm={(reason) => {
            onDisable(subscription, reason);
            setDisableOpen(false);
          }}
        />
      ) : null}

      {editRuleOpen &&
      isSpendSaveSubscription(subscription) &&
      product?.type === "spend-save" ? (
        <EditSpendSaveRuleDialog
          subscription={subscription}
          product={product}
          onCancel={() => setEditRuleOpen(false)}
          onSave={(rule) => {
            onEditSpendSaveRule(subscription, rule);
            setEditRuleOpen(false);
          }}
        />
      ) : null}
    </SideDrawer>
  );
}

function TargetDetails({
  subscription,
  customer,
  productRate,
  withdrawalConditions,
  earlyWithdrawalFeePct,
  interestRecords,
  scheduleRows,
  transactions,
  currency,
}: {
  subscription: TargetSavingsSubscription;
  customer: Customer;
  productRate?: number;
  withdrawalConditions: string;
  earlyWithdrawalFeePct?: number;
  interestRecords: InterestRecord[];
  scheduleRows: CustomerDetailsData["schedules"];
  transactions: SavingsTransaction[];
  currency: string;
}) {
  const progress = targetProgress(subscription);
  const interest = interestTotalsForSubscription(
    interestRecords,
    subscription.id,
  );
  const contributionHistory = transactions.filter((transaction) =>
    [
      "Manual Funding",
      "Automatic Contribution",
      "Withdrawal",
      "Penalty",
    ].includes(transaction.type),
  );
  const withdrawalHistory = transactions.filter((transaction) =>
    ["Withdrawal", "Penalty"].includes(transaction.type),
  );

  return (
    <>
      <SectionCard
        title="Account overview"
        description={`${customer.name} · ${subscription.productName}`}
        testId="savings-detail-overview"
      >
        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Target name">{subscription.targetName}</Field>
          <Field label="Target category">{subscription.targetCategory}</Field>
          <Field label="Account ID">{subscription.accountId}</Field>
          <Field label="Target amount">
            {formatNaira(subscription.targetAmount, currency)}
          </Field>
          <Field label="Total amount saved">
            {formatNaira(subscription.amountSaved, currency)}
          </Field>
          <Field label="Outstanding amount">
            {formatNaira(targetOutstanding(subscription), currency)}
          </Field>
          <Field label="Interest rate">
            {productRate !== undefined
              ? `${productRate}% p.a. (illustrative)`
              : "Unavailable"}
          </Field>
          <Field label="Contribution frequency">
            {formatFrequency(subscription.frequency)}
          </Field>
          <Field label="Suggested contribution">
            {formatNaira(subscription.suggestedContribution, currency)}
          </Field>
          <Field label="Automatic contribution">
            {subscription.autoContribution ? "Enabled" : "Disabled"}
          </Field>
          <Field label="Start date">
            {formatDate(`${subscription.startDate}T00:00:00`)}
          </Field>
          <Field label="Maturity date">
            {formatDate(`${subscription.maturityDate}T00:00:00`)}
          </Field>
          <Field label="Funding source">{subscription.fundingSource}</Field>
          <Field label="Account status">
            <StatusBadge tone={subscriptionStatusTone(subscription)}>
              {subscriptionStatusLabel(subscription)}
            </StatusBadge>
          </Field>
          <Field label="Accrued interest (unposted)">
            {formatNaira(interest.accruedUnposted, currency)}
          </Field>
          <Field label="Posted interest">
            {formatNaira(interest.posted, currency)}
          </Field>
        </dl>
      </SectionCard>

      <SectionCard
        title="Savings progress"
        description="Savings Progress = (Amount Saved ÷ Target Amount) × 100."
        testId="target-progress-section"
      >
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="font-medium text-foreground">
            {formatNaira(subscription.amountSaved, currency)} saved
          </span>
          <span className="tabular-nums text-muted-foreground">
            {formatPercentValue(progress)} of{" "}
            {formatNaira(subscription.targetAmount, currency)}
          </span>
        </div>
        <div
          className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress)}
          aria-label="Target savings progress"
        >
          <div
            className={cn(
              "h-full rounded-full",
              progress >= 100 ? "bg-success" : "bg-foreground/70",
            )}
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="mt-2 text-[10px] text-muted-foreground">
          {formatNaira(targetOutstanding(subscription), currency)} outstanding
          to reach the target.{" "}
          {progress >= 100
            ? "Target amount has been fully saved."
            : "Contributions continue until maturity unless the target is achieved earlier."}
        </p>
      </SectionCard>

      <ScheduleSection
        rows={scheduleRows}
        title="Contribution schedule"
        description="Expected contribution dates, amounts, actuals and failure reasons."
        testId="contribution-schedule"
      />

      <FilterableHistory
        title="Contribution history"
        description="Funding, automatic contributions, withdrawals and penalties. Filter by type, status or date range."
        rows={contributionHistory}
        emptyMessage="No contributions or funding records for this Target Savings account yet."
        testId="contribution-history"
      />

      <InterestHistorySection records={interestRecords} currency={currency} />

      <SectionCard
        title="Withdrawal history"
        description="Withdrawals and early-withdrawal penalties are separate financial records."
        testId="withdrawal-history"
      >
        {withdrawalHistory.length === 0 ? (
          <EmptyState
            title="No withdrawals"
            description="No withdrawals or penalties have been recorded on this Target Savings account."
            testId="withdrawal-history-empty"
          />
        ) : (
          <div className="space-y-2">
            {withdrawalHistory.map((transaction) => (
              <TransactionMiniRow
                key={transaction.id}
                transaction={transaction}
              />
            ))}
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="Account status and maturity"
        description="Target Savings accounts close or mature under product rules. Active accounts can be paused or disabled through the account controls; completed accounts hide those controls."
        testId="target-status-section"
      >
        <dl className="grid gap-3 sm:grid-cols-2">
          <Field label="Account status">
            <StatusBadge tone={subscriptionStatusTone(subscription)}>
              {subscriptionStatusLabel(subscription)}
            </StatusBadge>
          </Field>
          <Field label="Maturity date">
            {formatDate(`${subscription.maturityDate}T00:00:00`)}
          </Field>
          <Field label="Early withdrawal fee">
            {earlyWithdrawalFeePct !== undefined
              ? `${earlyWithdrawalFeePct}% of amount withdrawn`
              : "Unavailable"}
          </Field>
          <Field label="Withdrawal conditions">
            {withdrawalConditions}
          </Field>
        </dl>
      </SectionCard>
    </>
  );
}

function SafeboxDetails({
  subscription,
  currency,
  interestRecords,
  scheduleRows,
  transactions,
  withdrawalConditions,
  breakFeePct,
}: {
  subscription: SafeboxSubscription;
  currency: string;
  interestRecords: InterestRecord[];
  scheduleRows: CustomerDetailsData["schedules"];
  transactions: SavingsTransaction[];
  withdrawalConditions: string;
  breakFeePct?: number;
}) {
  const interest = interestTotalsForSubscription(
    interestRecords,
    subscription.id,
  );
  const depositHistory = transactions.filter((transaction) =>
    ["Deposit", "Withdrawal", "Breaking Fee"].includes(transaction.type),
  );
  const withdrawalHistory = transactions.filter((transaction) =>
    ["Withdrawal", "Breaking Fee"].includes(transaction.type),
  );

  return (
    <>
      <SectionCard
        title="Account overview"
        description={`${subscription.productName} · ${subscription.accountId}`}
        testId="savings-detail-overview"
      >
        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Savings account ID">
            {subscription.accountId}
          </Field>
          <Field label="Fixed savings amount">
            {formatNaira(subscription.fixedAmount, currency)}
          </Field>
          <Field label="Savings frequency">
            {formatFrequency(subscription.frequency)}
          </Field>
          <Field label="Auto-deposit time">
            {subscription.autoDepositTime} WAT
          </Field>
          <Field label="Total deposits (principal)">
            {formatNaira(subscription.totalSaved, currency)}
          </Field>
          <Field label="Current balance">
            {formatNaira(subscription.currentBalance, currency)}
          </Field>
          <Field label="Interest accrued (unposted)">
            {formatNaira(interest.accruedUnposted, currency)}
          </Field>
          <Field label="Interest posted">
            {formatNaira(interest.posted, currency)}
          </Field>
          <Field label="Next deposit date">
            {subscription.status === "enabled" &&
            subscription.nextDepositDate
              ? formatDate(`${subscription.nextDepositDate}T00:00:00`)
              : subscription.status === "paused"
                ? "Paused"
                : "None scheduled"}
          </Field>
          <Field label="Funding source">
            {subscription.fundingSource}
          </Field>
          <Field label="Account status">
            <StatusBadge tone={subscriptionStatusTone(subscription)}>
              {subscriptionStatusLabel(subscription)}
            </StatusBadge>
          </Field>
          <Field label="Withdrawal terms">
            {withdrawalConditions}
            {breakFeePct !== undefined
              ? ` Breaking fee: ${breakFeePct}%.`
              : ""}
          </Field>
        </dl>
      </SectionCard>

      <FilterableHistory
        title="Deposit and withdrawal history"
        description="Deposits, withdrawals and breaking fees for this Safebox. Filter by type, status or date range."
        rows={depositHistory}
        emptyMessage="No Safebox deposits or withdrawals recorded yet."
        testId="deposit-history"
      />

      <ScheduleSection
        rows={scheduleRows}
        title="Automatic deposit schedule"
        description="Expected auto-deposit dates, times, amounts, actuals and failure reasons."
        testId="automatic-deposit-schedule"
      />

      <InterestHistorySection records={interestRecords} currency={currency} />

      <SectionCard
        title="Withdrawal history"
        description="Withdrawals and breaking fees are recorded as separate financial entries."
        testId="withdrawal-history"
      >
        {withdrawalHistory.length === 0 ? (
          <EmptyState
            title="No withdrawals"
            description="No withdrawals or breaking fees have been recorded on this Safebox account."
            testId="withdrawal-history-empty"
          />
        ) : (
          <div className="space-y-2">
            {withdrawalHistory.map((transaction) => (
              <TransactionMiniRow
                key={transaction.id}
                transaction={transaction}
              />
            ))}
          </div>
        )}
      </SectionCard>
    </>
  );
}

function SpendSaveDetails({
  subscription,
  product,
  data,
  currency,
  transactions,
  onEditRule,
}: {
  subscription: SpendSaveSubscription;
  product?: SpendSaveProduct;
  data: CustomerDetailsData;
  currency: string;
  transactions: SavingsTransaction[];
  onEditRule: () => void;
}) {
  const totals = spendSaveTotalsForSubscription(
    data.savingsTransactions,
    subscription.id,
  );
  const successful = transactions.filter(
    (transaction) =>
      transaction.type === "Savings Deduction" &&
      transaction.status === "successful",
  );
  const failed = transactions.filter(
    (transaction) =>
      transaction.type === "Failed Savings Deduction" ||
      (transaction.status === "failed" &&
        transaction.type === "Savings Deduction"),
  );

  return (
    <>
      <SectionCard
        title="Subscription overview"
        description={`${subscription.productName} · ${subscription.accountId}`}
        testId="savings-detail-overview"
      >
        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Subscription ID">
            {subscription.accountId}
          </Field>
          <Field label="Funding source">
            {subscription.fundingSource}
          </Field>
          <Field label="Destination savings wallet">
            {subscription.destinationWallet}
          </Field>
          <Field label="Subscription status">
            <StatusBadge tone={subscriptionStatusTone(subscription)}>
              {subscriptionStatusLabel(subscription)}
            </StatusBadge>
          </Field>
          <Field label="Activation date">
            {formatDate(subscription.activatedAt)}
          </Field>
          <Field label="Withdrawal conditions">
            {product?.withdrawalConditions ?? "Unavailable"}
          </Field>
        </dl>
      </SectionCard>

      <SectionCard
        title="Savings rule"
        description="Configured rule applied to future eligible banking transactions."
        action={
          subscription.status === "active" ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={onEditRule}
              data-testid="edit-rule-button"
            >
              <Pencil className="size-3.5" aria-hidden="true" />
              Edit savings rule
            </Button>
          ) : undefined
        }
        testId="spend-save-rule"
      >
        <dl className="grid gap-3 sm:grid-cols-3">
          <Field label="Savings method">
            {subscription.method === "percentage"
              ? "Percentage-Based"
              : "Fixed Amount"}
          </Field>
          <Field
            label={
              subscription.method === "percentage"
                ? "Savings percentage"
                : "Savings amount"
            }
          >
            {subscription.method === "percentage"
              ? `${subscription.percentage}%`
              : formatNaira(subscription.fixedAmount ?? 0, currency)}
          </Field>
          <Field label="Applies to">
            {product?.appliesTo ?? "Eligible banking transactions"}
          </Field>
        </dl>
      </SectionCard>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-card px-3.5 py-3 shadow-xs">
          <p className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
            Total amount saved
          </p>
          <p
            className="mt-1 text-base font-semibold tabular-nums text-foreground"
            data-testid="spend-save-total"
          >
            {formatNaira(totals.totalSaved, currency)}
          </p>
          <p className="mt-0.5 text-[9px] text-muted-foreground">
            Sum of successful deductions only
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card px-3.5 py-3 shadow-xs">
          <p className="flex items-center gap-1.5 text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
            <CheckCircle2 className="size-3" aria-hidden="true" />
            Successful deductions
          </p>
          <p
            className="mt-1 text-base font-semibold tabular-nums text-success"
            data-testid="spend-save-successful"
          >
            {totals.successfulCount}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card px-3.5 py-3 shadow-xs">
          <p className="flex items-center gap-1.5 text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
            <AlertTriangle className="size-3" aria-hidden="true" />
            Failed deductions
          </p>
          <p
            className="mt-1 text-base font-semibold tabular-nums text-destructive"
            data-testid="spend-save-failed"
          >
            {totals.failedCount}
          </p>
          <p className="mt-0.5 text-[9px] text-muted-foreground">
            Never increase savings or reverse the original transaction
          </p>
        </div>
      </div>

      {subscription.status === "disabled" ? (
        <InlineNotice>
          This Spend &amp; Save subscription is disabled. Rule editing and
          further deductions are unavailable; historical records remain
          preserved.
        </InlineNotice>
      ) : null}

      <SectionCard
        title="Successful deductions"
        description="Savings Deductions linked to their original successful banking transactions. Amounts count toward total savings."
        testId="spend-save-successful-list"
      >
        {successful.length === 0 ? (
          <EmptyState
            title="No successful deductions yet"
            description="Successful deductions will appear here after eligible transactions are processed."
          />
        ) : (
          <div className="space-y-2">
            {successful.map((transaction) => (
              <SpendSaveDeductionRow
                key={transaction.id}
                transaction={transaction}
                data={data}
              />
            ))}
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="Failed deductions"
        description="Failed deductions never increase savings and do not reverse the original successful banking transaction."
        testId="spend-save-failed-list"
      >
        {failed.length === 0 ? (
          <EmptyState
            title="No failed deductions"
            description="Failed deduction attempts would be listed here with their failure reason and original transaction reference."
          />
        ) : (
          <div className="space-y-2">
            {failed.map((transaction) => (
              <SpendSaveDeductionRow
                key={transaction.id}
                transaction={transaction}
                data={data}
              />
            ))}
          </div>
        )}
      </SectionCard>

      <FilterableHistory
        title="Savings transaction history"
        description="All Spend & Save savings records, including original transaction references. Filter by type, status or date range."
        rows={transactions}
        emptyMessage="No Spend & Save transactions recorded for this subscription yet."
        testId="spend-save-history"
        showOriginal
      />
    </>
  );
}

function SpendSaveDeductionRow({
  transaction,
  data,
}: {
  transaction: SavingsTransaction;
  data: CustomerDetailsData;
}) {
  const original = transaction.originalTransactionRef
    ? data.bankingTransactions.find(
        (entry) => entry.reference === transaction.originalTransactionRef,
      )
    : undefined;
  return (
    <div
      className="rounded-lg border border-border px-3 py-2.5"
      data-testid={`deduction-${transaction.reference}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-1.5 text-[10px] font-medium text-foreground">
            <Wallet className="size-3 text-muted-foreground" aria-hidden="true" />
            {transaction.reference} ·{" "}
            {transaction.type}
            <StatusBadge tone={transactionTone(transaction.status)}>
              {formatTitleCase(transaction.status)}
            </StatusBadge>
          </p>
          <p className="mt-0.5 text-[9px] text-muted-foreground">
            {formatDateTime(transaction.date)} · {transaction.narration}
          </p>
        </div>
        <p className="shrink-0 text-[11px] font-semibold tabular-nums text-foreground">
          {formatNaira(transaction.amount, transaction.currency)}
        </p>
      </div>
      {transaction.failureReason ? (
        <p className="mt-1.5 text-[9px] text-destructive">
          Failure reason: {transaction.failureReason}
        </p>
      ) : null}
      <dl className="mt-2 grid gap-2 rounded-md border border-border bg-surface-sunken px-2.5 py-2 text-[9px] sm:grid-cols-2">
        <div>
          <dt className="font-medium tracking-[0.05em] text-muted-foreground uppercase">
            Original transaction
          </dt>
          <dd className="mt-0.5 text-foreground">
            {transaction.originalTransactionRef ?? "—"}
            {transaction.originalTransactionAmount !== undefined
              ? ` · ${formatNaira(transaction.originalTransactionAmount, transaction.currency)}`
              : ""}
            {original ? (
              <span className="text-muted-foreground">
                {" "}
                · {original.type} · {original.status}
              </span>
            ) : (
              <span className="text-muted-foreground"> · not found in banking ledger</span>
            )}
          </dd>
        </div>
        <div>
          <dt className="font-medium tracking-[0.05em] text-muted-foreground uppercase">
            Savings rule
          </dt>
          <dd className="mt-0.5 text-foreground">
            {transaction.savingsMethod === "percentage"
              ? `${transaction.savingsPercentage}% percentage-based`
              : transaction.savingsFixedAmount !== undefined
                ? `${formatNaira(transaction.savingsFixedAmount, transaction.currency)} fixed amount`
                : "Unavailable"}
          </dd>
        </div>
        <div>
          <dt className="font-medium tracking-[0.05em] text-muted-foreground uppercase">
            Source
          </dt>
          <dd className="mt-0.5 text-foreground">
            {transaction.sourceAccount}
          </dd>
        </div>
        <div>
          <dt className="font-medium tracking-[0.05em] text-muted-foreground uppercase">
            Destination
          </dt>
          <dd className="mt-0.5 text-foreground">
            {transaction.destinationAccount}
          </dd>
        </div>
      </dl>
    </div>
  );
}
