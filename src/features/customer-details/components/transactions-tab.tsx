"use client";

import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Search,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  EmptyState,
  StatusBadge,
  transactionTone,
} from "@/features/customer-details/components/shared";
import { formatDateTime } from "@/features/reporting/lib/format";
import { formatNaira, formatTitleCase } from "@/features/customer-details/lib/format";
import { buildUnifiedTransactions } from "@/features/customer-details/lib/transactions";
import type {
  CustomerDetailsData,
  UnifiedTransaction,
} from "@/features/customer-details/types";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 8;

type CategoryFilter = "all" | "banking" | "savings";
type SortField = "date" | "amount" | "reference" | "type" | "status";
type SortDirection = "asc" | "desc";

const CATEGORY_TABS: Array<{ id: CategoryFilter; label: string }> = [
  { id: "all", label: "All Transactions" },
  { id: "banking", label: "Banking Transactions" },
  { id: "savings", label: "Savings Transactions" },
];

function SortHeader({
  field,
  label,
  align = "left",
  sortField,
  sortDirection,
  onSort,
}: {
  field: SortField;
  label: string;
  align?: "left" | "right";
  sortField: SortField;
  sortDirection: SortDirection;
  onSort: (field: SortField) => void;
}) {
  const active = sortField === field;
  const Icon = !active
    ? ArrowUpDown
    : sortDirection === "asc"
      ? ArrowUp
      : ArrowDown;
  return (
    <th
      className={cn(
        "py-2.5 pr-3 font-medium whitespace-nowrap",
        align === "right" ? "text-right" : "text-left",
      )}
    >
      <button
        type="button"
        onClick={() => onSort(field)}
        data-testid={`sort-${field}`}
        aria-label={`Sort by ${label}${active ? `, currently ${sortDirection}ending` : ""}`}
        className={cn(
          "inline-flex items-center gap-1 rounded-sm text-[9px] tracking-[0.05em] uppercase transition-colors hover:text-foreground focus-visible:ring-[2px] focus-visible:ring-ring/20 focus-visible:outline-none",
          active ? "text-foreground" : "text-muted-foreground",
          align === "right" && "flex-row-reverse",
        )}
      >
        {label}
        <Icon className="size-3" aria-hidden="true" />
      </button>
    </th>
  );
}

export function TransactionsTab({
  data,
  onOpenTransaction,
}: {
  data: CustomerDetailsData;
  onOpenTransaction: (transaction: UnifiedTransaction) => void;
}) {
  const transactions = useMemo(() => buildUnifiedTransactions(data), [data]);
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sortField, setSortField] = useState<SortField>("date");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [page, setPage] = useState(1);

  const counts = useMemo(
    () => ({
      all: transactions.length,
      banking: transactions.filter((item) => item.category === "banking").length,
      savings: transactions.filter((item) => item.category === "savings").length,
    }),
    [transactions],
  );

  const categoryRows = useMemo(
    () =>
      transactions.filter(
        (transaction) =>
          category === "all" || transaction.category === category,
      ),
    [transactions, category],
  );

  const typeOptions = useMemo(
    () => [...new Set(categoryRows.map((row) => row.type))].sort(),
    [categoryRows],
  );

  const filtered = useMemo(() => {
    const query = search.trim().toUpperCase();
    const rows = categoryRows.filter((row) => {
      if (query && !row.reference.toUpperCase().includes(query)) return false;
      if (type !== "all" && row.type !== type) return false;
      if (status !== "all" && row.status !== status) return false;
      const dateKey = row.date.slice(0, 10);
      if (fromDate && dateKey < fromDate) return false;
      if (toDate && dateKey > toDate) return false;
      return true;
    });
    const direction = sortDirection === "asc" ? 1 : -1;
    return [...rows].sort((left, right) => {
      if (sortField === "date") {
        return (
          direction *
          (new Date(left.date).getTime() - new Date(right.date).getTime())
        );
      }
      if (sortField === "amount") {
        return direction * (left.amount - right.amount);
      }
      const leftValue = left[sortField].toLowerCase();
      const rightValue = right[sortField].toLowerCase();
      return direction * leftValue.localeCompare(rightValue);
    });
  }, [
    categoryRows,
    search,
    type,
    status,
    fromDate,
    toDate,
    sortField,
    sortDirection,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * PAGE_SIZE;
  const pageRows = filtered.slice(start, start + PAGE_SIZE);

  function changeCategory(next: CategoryFilter) {
    setCategory(next);
    setType("all");
    setPage(1);
  }

  function toggleSort(field: SortField) {
    if (sortField === field) {
      setSortDirection((current) => (current === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection(field === "date" || field === "amount" ? "desc" : "asc");
    }
    setPage(1);
  }

  function resetFilters() {
    setSearch("");
    setType("all");
    setStatus("all");
    setFromDate("");
    setToDate("");
    setPage(1);
  }

  const hasActiveFilters =
    Boolean(search) ||
    type !== "all" ||
    status !== "all" ||
    Boolean(fromDate) ||
    Boolean(toDate);

  return (
    <div className="space-y-4" data-testid="transactions-tab">
      <section className="rounded-xl border border-border bg-card shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-4 py-3.5 sm:px-5">
          <div>
            <h2 className="text-[13px] font-semibold text-foreground">
              Customer transaction history
            </h2>
            <p className="mt-0.5 max-w-2xl text-[10px] leading-4 text-muted-foreground">
              Unified presentation of normal banking transactions and savings
              transactions. Records are read from their source datasets without
              duplication; this view does not create a second ledger or
              recalculate balances.
            </p>
          </div>
          <Badge variant="outline">
            {transactions.length} record{transactions.length === 1 ? "" : "s"}
          </Badge>
        </div>

        <div className="space-y-4 px-4 py-4 sm:px-5">
          <div
            role="tablist"
            aria-label="Transaction category"
            className="flex gap-1 overflow-x-auto border-b border-border"
          >
            {CATEGORY_TABS.map((entry) => (
              <button
                key={entry.id}
                type="button"
                role="tab"
                aria-selected={category === entry.id}
                onClick={() => changeCategory(entry.id)}
                data-testid={`transaction-category-${entry.id}`}
                className={cn(
                  "relative -mb-px shrink-0 border-b-2 px-3 py-2 text-[11px] font-medium transition-colors focus-visible:ring-[2px] focus-visible:ring-ring/20 focus-visible:outline-none",
                  category === entry.id
                    ? "border-foreground text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {entry.label}
                <span className="ml-1.5 rounded-full bg-muted px-1.5 py-0.5 text-[9px] tabular-nums text-muted-foreground">
                  {counts[entry.id]}
                </span>
              </button>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <div className="space-y-1.5 xl:col-span-2">
              <Label htmlFor="transaction-search" className="text-[10px]">
                Search by transaction reference
              </Label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="transaction-search"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="e.g. BNK-1001-001"
                  className="pl-8"
                  data-testid="transaction-search"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="transaction-type" className="text-[10px]">
                Transaction type
              </Label>
              <Select
                id="transaction-type"
                data-testid="transaction-type"
                value={type}
                onChange={(event) => {
                  setType(event.target.value);
                  setPage(1);
                }}
              >
                <option value="all">All types</option>
                {typeOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="transaction-status" className="text-[10px]">
                Status
              </Label>
              <Select
                id="transaction-status"
                data-testid="transaction-status"
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value);
                  setPage(1);
                }}
              >
                <option value="all">All statuses</option>
                <option value="successful">Successful</option>
                <option value="pending">Pending</option>
                <option value="failed">Failed</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="transaction-from" className="text-[10px]">
                From date
              </Label>
              <Input
                id="transaction-from"
                type="date"
                value={fromDate}
                onChange={(event) => {
                  setFromDate(event.target.value);
                  setPage(1);
                }}
                data-testid="transaction-from"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="transaction-to" className="text-[10px]">
                To date
              </Label>
              <Input
                id="transaction-to"
                type="date"
                value={toDate}
                onChange={(event) => {
                  setToDate(event.target.value);
                  setPage(1);
                }}
                data-testid="transaction-to"
              />
            </div>
          </div>

          {hasActiveFilters ? (
            <div className="flex justify-end">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={resetFilters}
                data-testid="clear-transaction-filters"
              >
                Clear transaction filters
              </Button>
            </div>
          ) : null}

          <div className="overflow-x-auto">
            <table
              className="w-full min-w-[1120px] text-left text-[10px]"
              data-testid="transactions-table"
            >
              <thead>
                <tr className="border-b border-border">
                  <SortHeader
                    field="reference"
                    label="Transaction reference"
                    sortField={sortField}
                    sortDirection={sortDirection}
                    onSort={toggleSort}
                  />
                  <SortHeader
                    field="type"
                    label="Transaction type"
                    sortField={sortField}
                    sortDirection={sortDirection}
                    onSort={toggleSort}
                  />
                  <th className="py-2.5 pr-3 text-left text-[9px] font-medium tracking-[0.05em] text-muted-foreground uppercase">
                    Description / narration
                  </th>
                  <SortHeader
                    field="amount"
                    label="Amount"
                    align="right"
                    sortField={sortField}
                    sortDirection={sortDirection}
                    onSort={toggleSort}
                  />
                  <th className="py-2.5 pr-3 text-left text-[9px] font-medium tracking-[0.05em] text-muted-foreground uppercase">
                    Debit account
                  </th>
                  <th className="py-2.5 pr-3 text-left text-[9px] font-medium tracking-[0.05em] text-muted-foreground uppercase">
                    Credit account
                  </th>
                  <th className="py-2.5 pr-3 text-left text-[9px] font-medium tracking-[0.05em] text-muted-foreground uppercase">
                    Channel
                  </th>
                  <SortHeader
                    field="status"
                    label="Status"
                    sortField={sortField}
                    sortDirection={sortDirection}
                    onSort={toggleSort}
                  />
                  <SortHeader
                    field="date"
                    label="Transaction date"
                    sortField={sortField}
                    sortDirection={sortDirection}
                    onSort={toggleSort}
                  />
                  <th className="py-2.5 text-right text-[9px] font-medium tracking-[0.05em] text-muted-foreground uppercase">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {pageRows.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-8">
                      <EmptyState
                        title={
                          transactions.length === 0
                            ? "No transactions recorded"
                            : categoryRows.length === 0
                              ? "No transactions in this category"
                              : "No transactions match your filters"
                        }
                        description={
                          transactions.length === 0
                            ? "This customer has no banking or savings transactions in the illustrative dataset."
                            : categoryRows.length === 0
                              ? category === "savings"
                                ? "This customer has no savings transactions recorded."
                                : "This customer has no banking transactions recorded."
                              : "Adjust the reference search, transaction type, status or date range to see more records."
                        }
                        testId="transactions-empty-state"
                      />
                    </td>
                  </tr>
                ) : (
                  pageRows.map((transaction) => (
                    <tr
                      key={`${transaction.category}-${transaction.reference}`}
                      data-testid={`transaction-row-${transaction.reference}`}
                      data-category={transaction.category}
                      data-status={transaction.status}
                      onClick={() => onOpenTransaction(transaction)}
                      className="cursor-pointer transition-colors hover:bg-surface-sunken"
                    >
                      <td className="py-2.5 pr-3 align-top font-medium whitespace-nowrap tabular-nums text-foreground">
                        {transaction.reference}
                      </td>
                      <td className="py-2.5 pr-3 align-top">
                        <p className="font-medium whitespace-nowrap text-foreground">
                          {transaction.type}
                        </p>
                        <Badge
                          variant={
                            transaction.category === "savings"
                              ? "secondary"
                              : "outline"
                          }
                          className="mt-1"
                        >
                          {transaction.category === "savings"
                            ? "Savings"
                            : "Banking"}
                        </Badge>
                      </td>
                      <td className="max-w-[220px] py-2.5 pr-3 align-top text-muted-foreground">
                        {transaction.narration}
                        {transaction.failureReason ? (
                          <p className="mt-0.5 text-[9px] text-destructive">
                            {transaction.failureReason}
                          </p>
                        ) : null}
                      </td>
                      <td className="py-2.5 pr-3 text-right align-top font-medium whitespace-nowrap tabular-nums text-foreground">
                        {transaction.direction === "credit" ? "+" : "−"}
                        {formatNaira(transaction.amount, transaction.currency)}
                      </td>
                      <td className="py-2.5 pr-3 align-top text-muted-foreground">
                        {transaction.debitAccount}
                      </td>
                      <td className="py-2.5 pr-3 align-top text-muted-foreground">
                        {transaction.creditAccount}
                      </td>
                      <td className="py-2.5 pr-3 align-top text-muted-foreground">
                        {transaction.channel ?? "Not applicable"}
                      </td>
                      <td className="py-2.5 pr-3 align-top">
                        <StatusBadge tone={transactionTone(transaction.status)}>
                          {formatTitleCase(transaction.status)}
                        </StatusBadge>
                      </td>
                      <td className="py-2.5 pr-3 align-top whitespace-nowrap text-muted-foreground">
                        {formatDateTime(transaction.date)}
                      </td>
                      <td className="py-2.5 text-right align-top">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={(event) => {
                            event.stopPropagation();
                            onOpenTransaction(transaction);
                          }}
                          data-testid={`view-transaction-${transaction.reference}`}
                        >
                          View
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-3 border-t border-border pt-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[10px] text-muted-foreground">
              {filtered.length === 0
                ? "No transactions"
                : `Showing ${start + 1}–${Math.min(
                    start + PAGE_SIZE,
                    filtered.length,
                  )} of ${filtered.length} filtered record${filtered.length === 1 ? "" : "s"} (${transactions.length} total)`}
            </p>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={currentPage <= 1}
                data-testid="transactions-prev"
              >
                Previous
              </Button>
              <span
                className="min-w-[5.5rem] text-center text-[10px] text-muted-foreground"
                data-testid="transactions-page"
              >
                Page {currentPage} of {totalPages}
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  setPage((current) => Math.min(totalPages, current + 1))
                }
                disabled={currentPage >= totalPages}
                data-testid="transactions-next"
              >
                Next
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
