"use client";

import { useMemo, useState } from "react";
import { MoreHorizontal, Search } from "lucide-react";

import { PageHeader } from "@/components/shell/page-header";
import { UserAvatar } from "@/components/shell/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { usePrototypeSession } from "@/features/auth/hooks/use-prototype-session";
import {
  DisableSavingsDialog,
  PauseResumeDialog,
} from "@/features/customer-details/components/account-control-dialogs";
import {
  EmptyState,
  MetricCard,
  StatusBadge,
} from "@/features/customer-details/components/shared";
import { formatNaira } from "@/features/customer-details/lib/format";
import {
  calculateDisableOutcome,
  savingsBookStatusTone,
  savingsProductTypeLabel,
  summarizeSavingsBook,
} from "@/features/customer-details/lib/savings";
import {
  disableSavingsAccount,
  pauseSavingsAccount,
  resumeSavingsAccount,
} from "@/features/customer-details/lib/savings-actions";
import { useSavingsStore } from "@/features/customer-details/lib/savings-store";
import { PROTOTYPE_ADMINISTRATOR } from "@/features/customer-details/mock-data";
import {
  buildSavingsBookRecords,
  type SavingsBookRecord,
} from "@/features/investments/lib/savings-book";
import { SavingsBookDetailDrawer } from "@/features/investments/components/savings-book-detail-drawer";
import {
  SortableTableHead,
  TablePagination,
  type SortState,
} from "@/features/investments/components/table-controls";

type StatusFilter = "all" | "active" | "paused" | "disabled" | "completed";
type ContributionFilter = "all" | "automatic" | "manual";

const DEFAULT_PAGE_SIZE = 20;
const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];

function compareRecords(
  left: SavingsBookRecord,
  right: SavingsBookRecord,
  sort: SortState,
) {
  let leftValue: string | number;
  let rightValue: string | number;
  switch (sort.key) {
    case "customer":
      leftValue = left.customer.name.toLowerCase();
      rightValue = right.customer.name.toLowerCase();
      break;
    case "account":
      leftValue = left.subscription.accountId;
      rightValue = right.subscription.accountId;
      break;
    case "product":
      leftValue = savingsProductTypeLabel(left.subscription.productType);
      rightValue = savingsProductTypeLabel(right.subscription.productType);
      break;
    case "target":
      leftValue =
        left.subscription.productType === "target"
          ? left.subscription.targetAmount
          : -1;
      rightValue =
        right.subscription.productType === "target"
          ? right.subscription.targetAmount
          : -1;
      break;
    case "balance":
      leftValue = left.balance;
      rightValue = right.balance;
      break;
    case "contributions":
      leftValue = left.contributions;
      rightValue = right.contributions;
      break;
    case "withdrawals":
      leftValue = left.withdrawals;
      rightValue = right.withdrawals;
      break;
    case "funding":
      leftValue = left.fundingMethod;
      rightValue = right.fundingMethod;
      break;
    case "status":
      leftValue = left.statusLabel;
      rightValue = right.statusLabel;
      break;
    default:
      leftValue = left.customer.name.toLowerCase();
      rightValue = right.customer.name.toLowerCase();
  }
  const comparison =
    typeof leftValue === "number" && typeof rightValue === "number"
      ? leftValue - rightValue
      : String(leftValue).localeCompare(String(rightValue));
  if (comparison !== 0) {
    return sort.direction === "asc" ? comparison : -comparison;
  }
  return left.subscription.accountId.localeCompare(
    right.subscription.accountId,
  );
}

export function SavingsBookView() {
  const session = usePrototypeSession();
  const administrator = session?.user.displayName ?? PROTOTYPE_ADMINISTRATOR;
  const store = useSavingsStore();

  const [search, setSearch] = useState("");
  const [productFilter, setProductFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [contributionFilter, setContributionFilter] =
    useState<ContributionFilter>("all");
  const [sort, setSort] = useState<SortState>({
    key: "customer",
    direction: "asc",
  });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [actionTarget, setActionTarget] = useState<{
    recordId: string;
    action: "pause" | "resume" | "disable";
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  function notify(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(null), 4000);
  }

  const records = useMemo(() => buildSavingsBookRecords(store), [store]);
  const summary = useMemo(() => summarizeSavingsBook(records), [records]);

  const productOptions = useMemo(() => {
    const seen = new Map<string, string>();
    for (const record of records) {
      if (!seen.has(record.subscription.productId)) {
        seen.set(
          record.subscription.productId,
          `${savingsProductTypeLabel(record.subscription.productType)} · ${record.subscription.productName}`,
        );
      }
    }
    return [...seen.entries()].sort(([, left], [, right]) =>
      left.localeCompare(right),
    );
  }, [records]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return records.filter((record) => {
      if (
        query &&
        !`${record.customer.name} ${record.customer.id} ${record.subscription.accountId}`
          .toLowerCase()
          .includes(query)
      ) {
        return false;
      }
      if (
        productFilter !== "all" &&
        record.subscription.productId !== productFilter
      ) {
        return false;
      }
      if (statusFilter !== "all" && record.status !== statusFilter) {
        return false;
      }
      if (
        contributionFilter !== "all" &&
        record.fundingMethod !== contributionFilter
      ) {
        return false;
      }
      const openedDate = record.openedAt.slice(0, 10);
      if (fromDate && openedDate < fromDate) return false;
      if (toDate && openedDate > toDate) return false;
      return true;
    });
  }, [
    records,
    search,
    productFilter,
    statusFilter,
    contributionFilter,
    fromDate,
    toDate,
  ]);

  const sorted = useMemo(
    () => [...filtered].sort((left, right) => compareRecords(left, right, sort)),
    [filtered, sort],
  );

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * pageSize;
  const pageRows = sorted.slice(startIndex, startIndex + pageSize);
  const selectedRecord = selectedId
    ? records.find((record) => record.id === selectedId) ?? null
    : null;
  const actionRecord = actionTarget
    ? records.find((record) => record.id === actionTarget.recordId) ?? null
    : null;
  const hasFilters =
    search.trim().length > 0 ||
    productFilter !== "all" ||
    statusFilter !== "all" ||
    contributionFilter !== "all" ||
    fromDate.length > 0 ||
    toDate.length > 0;

  function changeSort(key: string) {
    setPage(1);
    setSort((current) =>
      current.key === key
        ? { key, direction: current.direction === "asc" ? "desc" : "asc" }
        : { key, direction: "asc" },
    );
  }

  function clearFilters() {
    setSearch("");
    setProductFilter("all");
    setStatusFilter("all");
    setFromDate("");
    setToDate("");
    setContributionFilter("all");
    setPage(1);
  }

  function handlePause(record: SavingsBookRecord, reason: string) {
    const result = pauseSavingsAccount(
      record.customer.id,
      record.subscription.id,
      reason,
      administrator,
    );
    if (!result.ok) {
      notify(result.error ?? "The savings account could not be paused.");
      return;
    }
    notify(
      `${record.subscription.productName} paused. Automatic contributions and deductions have stopped.`,
    );
  }

  function handleResume(record: SavingsBookRecord, reason: string) {
    const result = resumeSavingsAccount(
      record.customer.id,
      record.subscription.id,
      reason,
      administrator,
    );
    if (!result.ok) {
      notify(result.error ?? "The savings account could not be resumed.");
      return;
    }
    notify(`${record.subscription.productName} resumed.`);
  }

  function handleDisable(record: SavingsBookRecord, reason: string) {
    const result = disableSavingsAccount(
      record.customer.id,
      record.subscription.id,
      reason,
      administrator,
    );
    if (!result.ok || !result.outcome) {
      notify(result.error ?? "The savings account could not be disabled.");
      return;
    }
    notify(
      `${record.subscription.productName} disabled. ${formatNaira(result.outcome.returnAmount, result.outcome.currency)} returned to Main Balance.`,
    );
  }

  return (
    <div className="space-y-5" data-testid="savings-book-view">
      <PageHeader
        title="Savings Book"
        description="View and manage customer savings subscriptions and activity."
        actions={<Badge variant="warning">Illustrative data</Badge>}
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Total savings balance"
          value={formatNaira(summary.totalBalance)}
          hint={`Current balances across ${summary.totalAccounts} savings accounts`}
          testId="savings-book-total-balance"
        />
        <MetricCard
          label="Total active savings accounts"
          value={summary.totalActiveAccounts}
          hint={`Active of ${summary.totalAccounts} total accounts`}
          testId="savings-book-active-accounts"
        />
        <MetricCard
          label="Total contributions"
          value={formatNaira(summary.totalContributions)}
          hint="Successful contributions and deposits"
          testId="savings-book-total-contributions"
        />
        <MetricCard
          label="Total withdrawals"
          value={formatNaira(summary.totalWithdrawals)}
          hint="Successful withdrawals only"
          testId="savings-book-total-withdrawals"
        />
      </div>

      <div
        className="rounded-xl border border-border bg-card shadow-xs"
        data-testid="savings-book-table-card"
      >
        <div className="space-y-3 border-b border-border px-4 py-4 sm:px-5">
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <div className="space-y-1 sm:col-span-2 lg:col-span-1 xl:col-span-2">
              <Label htmlFor="savings-book-search" className="text-[10px]">
                Search
              </Label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="savings-book-search"
                  data-testid="savings-book-search"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Customer name, customer ID or account reference"
                  className="pl-8"
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="savings-book-product" className="text-[10px]">
                Savings product
              </Label>
              <Select
                id="savings-book-product"
                data-testid="savings-book-filter-product"
                value={productFilter}
                onChange={(event) => {
                  setProductFilter(event.target.value);
                  setPage(1);
                }}
              >
                <option value="all">All products</option>
                {productOptions.map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="savings-book-status" className="text-[10px]">
                Account status
              </Label>
              <Select
                id="savings-book-status"
                data-testid="savings-book-filter-status"
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value as StatusFilter);
                  setPage(1);
                }}
              >
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="paused">Paused</option>
                <option value="disabled">Disabled</option>
                <option value="completed">Completed</option>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="savings-book-from" className="text-[10px]">
                From date
              </Label>
              <Input
                id="savings-book-from"
                data-testid="savings-book-filter-from"
                type="date"
                value={fromDate}
                onChange={(event) => {
                  setFromDate(event.target.value);
                  setPage(1);
                }}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="savings-book-to" className="text-[10px]">
                To date
              </Label>
              <Input
                id="savings-book-to"
                data-testid="savings-book-filter-to"
                type="date"
                value={toDate}
                onChange={(event) => {
                  setToDate(event.target.value);
                  setPage(1);
                }}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="savings-book-contribution" className="text-[10px]">
                Contribution type
              </Label>
              <Select
                id="savings-book-contribution"
                data-testid="savings-book-filter-contribution"
                value={contributionFilter}
                onChange={(event) => {
                  setContributionFilter(
                    event.target.value as ContributionFilter,
                  );
                  setPage(1);
                }}
              >
                <option value="all">All types</option>
                <option value="automatic">Automatic</option>
                <option value="manual">Manual</option>
              </Select>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[10px] text-muted-foreground">
              Showing {filtered.length} of {records.length} savings accounts.
            </p>
            {hasFilters ? (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={clearFilters}
                data-testid="savings-book-clear-filters"
              >
                Clear filters
              </Button>
            ) : null}
          </div>
        </div>

        {pageRows.length === 0 ? (
          <div className="p-4 sm:p-5">
            <EmptyState
              title="No savings accounts found"
              description="No customer savings subscription matches the selected filters."
              testId="savings-book-empty"
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1180px] text-left text-[10px]">
              <thead>
                <tr className="border-b border-border">
                  <SortableTableHead
                    label="Customer"
                    sortKey="customer"
                    sort={sort}
                    onSort={changeSort}
                  />
                  <SortableTableHead
                    label="Savings Account"
                    sortKey="account"
                    sort={sort}
                    onSort={changeSort}
                  />
                  <SortableTableHead
                    label="Product"
                    sortKey="product"
                    sort={sort}
                    onSort={changeSort}
                  />
                  <SortableTableHead
                    label="Target Amount"
                    sortKey="target"
                    sort={sort}
                    onSort={changeSort}
                    align="right"
                  />
                  <SortableTableHead
                    label="Total Saved"
                    sortKey="balance"
                    sort={sort}
                    onSort={changeSort}
                    align="right"
                  />
                  <SortableTableHead
                    label="Contributions"
                    sortKey="contributions"
                    sort={sort}
                    onSort={changeSort}
                    align="right"
                  />
                  <SortableTableHead
                    label="Withdrawals"
                    sortKey="withdrawals"
                    sort={sort}
                    onSort={changeSort}
                    align="right"
                  />
                  <SortableTableHead
                    label="Funding Method"
                    sortKey="funding"
                    sort={sort}
                    onSort={changeSort}
                  />
                  <SortableTableHead
                    label="Status"
                    sortKey="status"
                    sort={sort}
                    onSort={changeSort}
                  />
                  <th className="py-2 pr-4 text-right text-[9px] font-medium tracking-[0.05em] text-muted-foreground uppercase">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {pageRows.map((record) => {
                  const { subscription, customer } = record;
                  return (
                    <tr
                      key={record.id}
                      data-testid={`savings-book-row-${subscription.id}`}
                      tabIndex={0}
                      onClick={() => setSelectedId(record.id)}
                      onKeyDown={(event) => {
                        if (event.target !== event.currentTarget) return;
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          setSelectedId(record.id);
                        }
                      }}
                      className="cursor-pointer transition-colors hover:bg-surface-sunken/60 focus-visible:ring-[2px] focus-visible:ring-inset focus-visible:ring-ring/20 focus-visible:outline-none"
                    >
                      <td className="py-2.5 pr-3 pl-4 sm:pl-5">
                        <div className="flex min-w-0 items-center gap-2">
                          <UserAvatar
                            name={customer.name}
                            className="size-7 text-[9px]"
                            testId={`savings-book-avatar-${subscription.id}`}
                          />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-foreground">
                              {customer.name}
                            </p>
                            <p className="mt-0.5 text-[9px] text-muted-foreground">
                              {customer.id}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 pr-3 align-top tabular-nums text-foreground">
                        {subscription.accountId}
                      </td>
                      <td className="py-2.5 pr-3 align-top">
                        <p className="font-medium text-foreground">
                          {savingsProductTypeLabel(subscription.productType)}
                        </p>
                        <p className="mt-0.5 text-[9px] text-muted-foreground">
                          {subscription.productName}
                        </p>
                      </td>
                      <td className="py-2.5 pr-3 text-right align-top tabular-nums text-muted-foreground">
                        {subscription.productType === "target"
                          ? formatNaira(
                              subscription.targetAmount,
                              subscription.currency,
                            )
                          : "—"}
                      </td>
                      <td className="py-2.5 pr-3 text-right align-top font-medium tabular-nums text-foreground">
                        {formatNaira(record.balance, subscription.currency)}
                      </td>
                      <td className="py-2.5 pr-3 text-right align-top tabular-nums text-muted-foreground">
                        {formatNaira(
                          record.contributions,
                          subscription.currency,
                        )}
                      </td>
                      <td className="py-2.5 pr-3 text-right align-top tabular-nums text-muted-foreground">
                        {formatNaira(
                          record.withdrawals,
                          subscription.currency,
                        )}
                      </td>
                      <td className="py-2.5 pr-3 align-top text-muted-foreground">
                        {record.fundingMethod === "automatic"
                          ? "Automatic"
                          : "Manual"}
                      </td>
                      <td className="py-2.5 pr-3 align-top">
                        <StatusBadge
                          tone={savingsBookStatusTone(subscription)}
                        >
                          {record.statusLabel}
                        </StatusBadge>
                      </td>
                      <td
                        className="py-2.5 pr-4 text-right align-top"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`More options for ${subscription.accountId}`}
                              data-testid={`savings-book-actions-${subscription.id}`}
                            >
                              <MoreHorizontal
                                className="size-4"
                                aria-hidden="true"
                              />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onSelect={() => setSelectedId(record.id)}
                            >
                              View details
                            </DropdownMenuItem>
                            {record.status === "active" ? (
                              <DropdownMenuItem
                                onSelect={() =>
                                  setActionTarget({
                                    recordId: record.id,
                                    action: "pause",
                                  })
                                }
                              >
                                Pause account
                              </DropdownMenuItem>
                            ) : null}
                            {record.status === "paused" ? (
                              <DropdownMenuItem
                                onSelect={() =>
                                  setActionTarget({
                                    recordId: record.id,
                                    action: "resume",
                                  })
                                }
                              >
                                Resume account
                              </DropdownMenuItem>
                            ) : null}
                            {record.status === "active" ||
                            record.status === "paused" ? (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onSelect={() =>
                                    setActionTarget({
                                      recordId: record.id,
                                      action: "disable",
                                    })
                                  }
                                >
                                  Disable account
                                </DropdownMenuItem>
                              </>
                            ) : null}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <TablePagination
          page={currentPage}
          totalPages={totalPages}
          startIndex={startIndex}
          pageSize={pageSize}
          totalCount={sorted.length}
          onPageChange={setPage}
          pageSizeOptions={PAGE_SIZE_OPTIONS}
          onPageSizeChange={(nextPageSize) => {
            setPageSize(nextPageSize);
            setPage(1);
          }}
          itemLabel="savings accounts"
          testId="savings-book-pagination"
        />
      </div>

      <p className="text-[10px] leading-4 text-muted-foreground">
        Savings Book and Customer Details use the same illustrative records.
        Actions update the account status, balance and history across both
        views.
      </p>

      {selectedRecord ? (
        <SavingsBookDetailDrawer
          record={selectedRecord}
          onClose={() => setSelectedId(null)}
          onPause={handlePause}
          onResume={handleResume}
          onDisable={handleDisable}
        />
      ) : null}

      {actionRecord && actionTarget ? (
        actionTarget.action === "disable" ? (
          <DisableSavingsDialog
            subscription={actionRecord.subscription}
            customer={actionRecord.customer}
            outcome={calculateDisableOutcome(
              actionRecord.subscription,
              actionRecord.data.interestRecords,
              actionRecord.data.savingsTransactions,
            )}
            onCancel={() => setActionTarget(null)}
            onConfirm={(reason) => {
              handleDisable(actionRecord, reason);
              setActionTarget(null);
            }}
          />
        ) : (
          <PauseResumeDialog
            subscription={actionRecord.subscription}
            action={actionTarget.action}
            onCancel={() => setActionTarget(null)}
            onSubmit={(reason) => {
              if (actionTarget.action === "pause") {
                handlePause(actionRecord, reason);
              } else {
                handleResume(actionRecord, reason);
              }
              setActionTarget(null);
            }}
          />
        )
      ) : null}

      {toast ? (
        <div
          role="status"
          data-testid="savings-book-toast"
          className="fixed right-4 bottom-4 z-[70] max-w-sm rounded-lg border border-border bg-card px-4 py-3 text-[11px] text-foreground shadow-lg"
        >
          {toast}
        </div>
      ) : null}
    </div>
  );
}
