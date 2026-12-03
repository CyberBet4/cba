"use client";

import { useMemo, useState } from "react";
import { Download, Eye, Inbox, Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  SortableTableHead,
  type SortDirection,
} from "@/features/transaction-reports/components/sortable-table-head";
import { SourceLabel } from "@/features/transaction-reports/components/source-label";
import { StatusBadge } from "@/features/transaction-reports/components/status-badge";
import { TablePagination } from "@/features/transaction-reports/components/table-pagination";
import { TransactionDetailsDialog } from "@/features/transaction-reports/components/transaction-details-dialog";
import {
  TRANSACTION_STATUSES,
  type TransactionServiceConfig,
} from "@/features/transaction-reports/config/sources";
import { downloadTransactionsCsv } from "@/features/transaction-reports/lib/export";
import { getFailureReason } from "@/features/transaction-reports/lib/failure";
import {
  formatCurrency,
  formatDateTime,
  maskAccount,
} from "@/features/transaction-reports/lib/format";
import type {
  TransactionRecord,
  TransactionServiceId,
  TransactionSourceId,
  TransactionStatus,
} from "@/features/transaction-reports/types";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 10;

type SortKey = "timestamp" | "reference" | "amount" | "status";

const STATUS_ORDER: Record<TransactionStatus, number> = {
  successful: 0,
  pending: 1,
  failed: 2,
};

function compareTransactions(
  left: TransactionRecord,
  right: TransactionRecord,
  key: SortKey,
) {
  switch (key) {
    case "timestamp":
      return (
        new Date(left.timestamp).getTime() - new Date(right.timestamp).getTime()
      );
    case "reference":
      return left.sourceReference.localeCompare(right.sourceReference);
    case "amount":
      return left.amount.minor - right.amount.minor;
    case "status":
      return STATUS_ORDER[left.status] - STATUS_ORDER[right.status];
  }
}

export function SourceTransactionsTable({
  transactions,
  sourceId,
  statusFilter,
  onStatusFilterChange,
  serviceFilter,
  onServiceFilterChange,
  serviceOptions,
  failureReasonFilter = null,
  onClearFailureReason,
}: {
  transactions: TransactionRecord[];
  sourceId: TransactionSourceId;
  statusFilter: "all" | TransactionStatus;
  onStatusFilterChange: (status: "all" | TransactionStatus) => void;
  serviceFilter: "all" | TransactionServiceId;
  onServiceFilterChange: (serviceId: "all" | TransactionServiceId) => void;
  serviceOptions: TransactionServiceConfig[];
  failureReasonFilter?: string | null;
  onClearFailureReason?: () => void;
}) {
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<{
    key: SortKey;
    direction: SortDirection;
  }>({ key: "timestamp", direction: "desc" });
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<TransactionRecord | null>(null);


  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    return transactions.filter((transaction) => {
      if (statusFilter !== "all" && transaction.status !== statusFilter) {
        return false;
      }
      if (
        serviceFilter !== "all" &&
        transaction.serviceId !== serviceFilter
      ) {
        return false;
      }
      if (
        failureReasonFilter &&
        getFailureReason(transaction) !== failureReasonFilter
      ) {
        return false;
      }
      if (!query) return true;

      return (
        transaction.sourceReference.toLowerCase().includes(query) ||
        transaction.id.toLowerCase().includes(query) ||
        transaction.customerName.toLowerCase().includes(query) ||
        transaction.customerId.toLowerCase().includes(query) ||
        transaction.accountNumber.includes(query)
      );
    });
  }, [transactions, statusFilter, serviceFilter, search, failureReasonFilter]);

  const sorted = useMemo(() => {
    const copy = [...filtered];
    copy.sort((left, right) => {
      const result = compareTransactions(left, right, sort.key);
      return sort.direction === "asc" ? result : -result;
    });
    return copy;
  }, [filtered, sort]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const firstIndex = (currentPage - 1) * PAGE_SIZE;
  const pageRows = sorted.slice(firstIndex, firstIndex + PAGE_SIZE);
  const hasTableFilters =
    search.trim().length > 0 ||
    statusFilter !== "all" ||
    serviceFilter !== "all" ||
    Boolean(failureReasonFilter);

  function handleSort(key: SortKey) {
    setPage(1);
    setSort((current) =>
      current.key === key
        ? {
            key,
            direction: current.direction === "asc" ? "desc" : "asc",
          }
        : {
            key,
            direction:
              key === "timestamp" || key === "amount" ? "desc" : "asc",
          },
    );
  }

  function resetTableFilters() {
    setSearch("");
    onStatusFilterChange("all");
    onServiceFilterChange("all");
    onClearFailureReason?.();
    setPage(1);
  }

  return (
    <>
      <Card data-testid="source-transactions-table">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>Transaction records</CardTitle>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-muted-foreground">
                {sorted.length.toLocaleString("en-GB")} matching transactions
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => downloadTransactionsCsv(sorted)}
                disabled={sorted.length === 0}
                data-testid="export-source-transactions"
              >
                <Download className="size-3.5" aria-hidden="true" />
                Export CSV
              </Button>
            </div>
          </div>
        </CardHeader>

        <div
          className={cn(
            "grid gap-3 border-y border-border bg-muted/20 px-5 py-3 sm:grid-cols-2 sm:px-6",
            serviceOptions.length > 0
              ? "lg:grid-cols-[minmax(0,1fr)_12rem_12rem_auto]"
              : "lg:grid-cols-[minmax(0,1fr)_12rem_auto]",
          )}
        >
          <div className="space-y-1.5">
            <Label htmlFor="source-table-search">Search records</Label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="source-table-search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Reference, customer or account"
                className="pl-8"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="source-table-status">Status</Label>
            <Select
              id="source-table-status"
              value={statusFilter}
              onChange={(event) => {
                onStatusFilterChange(
                  event.target.value as "all" | TransactionStatus,
                );
                setPage(1);
              }}
            >
              <option value="all">All statuses</option>
              {TRANSACTION_STATUSES.map((status) => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              ))}
            </Select>
          </div>

          {serviceOptions.length > 0 ? (
            <div className="space-y-1.5">
              <Label htmlFor="source-table-service">Service</Label>
              <Select
                id="source-table-service"
                value={serviceFilter}
                onChange={(event) => {
                  onServiceFilterChange(
                    event.target.value as "all" | TransactionServiceId,
                  );
                  setPage(1);
                }}
              >
                <option value="all">All services</option>
                {serviceOptions.map((service) => (
                  <option key={service.id} value={service.id}>
                    {service.label}
                  </option>
                ))}
              </Select>
            </div>
          ) : null}

          <div className="flex items-end">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={resetTableFilters}
              disabled={!hasTableFilters}
            >
              <X className="size-3.5" aria-hidden="true" />
              Clear filters
            </Button>
          </div>

          {failureReasonFilter ? (
            <div className="flex flex-wrap items-center gap-2 border-t border-border pt-2 text-[10px] text-muted-foreground sm:col-span-2 lg:col-span-full">
              Failure reason:
              <span className="font-medium text-foreground">
                {failureReasonFilter}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onClearFailureReason}
                className="h-6 px-2"
              >
                Clear reason
              </Button>
            </div>
          ) : null}
        </div>

        <CardContent className="px-0 pb-0">
          <Table className="min-w-[1040px] table-fixed">
            <colgroup>
              <col style={{ width: "16%" }} />
              <col style={{ width: "14%" }} />
              <col style={{ width: "12%" }} />
              <col style={{ width: "17%" }} />
              <col style={{ width: "12%" }} />
              <col style={{ width: "10%" }} />
              <col style={{ width: "10%" }} />
              <col style={{ width: "9%" }} />
            </colgroup>
            <TableHeader>
              <TableRow>
                <SortableTableHead
                  label="Reference"
                  sortKey="reference"
                  currentSort={sort}
                  onSort={handleSort}
                />
                <SortableTableHead
                  label="Date and time"
                  sortKey="timestamp"
                  currentSort={sort}
                  onSort={handleSort}
                />
                <TableHead>Service / type</TableHead>
                <TableHead>Customer / account</TableHead>
                <SortableTableHead
                  label="Amount"
                  sortKey="amount"
                  currentSort={sort}
                  onSort={handleSort}
                  align="right"
                />
                <SortableTableHead
                  label="Status"
                  sortKey="status"
                  currentSort={sort}
                  onSort={handleSort}
                />
                <TableHead>Source</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pageRows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="py-12">
                    <div className="flex flex-col items-center text-center">
                      <div className="flex size-10 items-center justify-center rounded-lg border border-border bg-muted text-muted-foreground">
                        <Inbox className="size-[18px]" aria-hidden="true" />
                      </div>
                      <p className="mt-3 text-[13px] font-medium text-foreground">
                        No transactions match these filters
                      </p>
                      <p className="mt-1 max-w-sm text-[11px] leading-4 text-muted-foreground">
                        Adjust the reporting period, status, service or search
                        value and try again.
                      </p>
                      {hasTableFilters ? (
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          className="mt-4"
                          onClick={resetTableFilters}
                        >
                          Clear table filters
                        </Button>
                      ) : null}
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                pageRows.map((transaction) => (
                  <TableRow
                    key={transaction.id}
                    data-testid="source-transaction-row"
                    data-reference={transaction.sourceReference}
                    data-source={transaction.sourceId}
                    data-service={transaction.serviceId}
                    data-status={transaction.status}
                    data-amount-minor={transaction.amount.minor}
                  >
                    <TableCell className="font-mono text-[10px] whitespace-nowrap">
                      {transaction.sourceReference}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-[10px]">
                      {formatDateTime(transaction.timestamp)}
                    </TableCell>
                    <TableCell className="text-[10px]">
                      <span
                        className="block truncate"
                        title={transaction.type}
                      >
                        {transaction.type}
                      </span>
                      {getFailureReason(transaction) ? (
                        <span className="mt-0.5 block truncate text-[9px] text-destructive">
                          Reason: {getFailureReason(transaction)}
                        </span>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      <span className="block max-w-[13rem] truncate text-[10px] text-foreground">
                        {transaction.customerName}
                      </span>
                      <span className="mt-0.5 block font-mono text-[9px] text-muted-foreground">
                        {maskAccount(transaction.accountNumber)}
                      </span>
                    </TableCell>
                    <TableCell className="text-right text-[10px] font-medium whitespace-nowrap tabular-nums">
                      {formatCurrency(
                        transaction.amount.minor,
                        transaction.amount.currency,
                      )}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={transaction.status} />
                    </TableCell>
                    <TableCell>
                      <SourceLabel sourceId={sourceId} short />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => setSelected(transaction)}
                        aria-label={`View details for ${transaction.sourceReference}`}
                        title="View details"
                      >
                        <Eye className="size-3.5" aria-hidden="true" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
            <TableCaption>
              Source attribution is preserved. Transaction references are unique
              within this source only. CSV export includes the filtered records.
            </TableCaption>
          </Table>
        </CardContent>

        <TablePagination
          total={sorted.length}
          page={currentPage}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
        />
      </Card>

      <TransactionDetailsDialog
        transaction={selected}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      />
    </>
  );
}
