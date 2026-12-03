"use client";

import { useMemo, useState } from "react";
import { Download, Eye, Inbox } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import { getSourceConfig } from "@/features/transaction-reports/config/sources";
import {
  formatCurrency,
  formatDateTime,
  maskAccount,
} from "@/features/transaction-reports/lib/format";
import { downloadTransactionsCsv } from "@/features/transaction-reports/lib/export";
import type {
  TransactionRecord,
  TransactionStatus,
} from "@/features/transaction-reports/types";

const PAGE_SIZE = 10;

type SortKey = "timestamp" | "reference" | "source" | "amount" | "status";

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
    case "source":
      return getSourceConfig(left.sourceId).label.localeCompare(
        getSourceConfig(right.sourceId).label,
      );
    case "amount":
      return left.amount.minor - right.amount.minor;
    case "status":
      return STATUS_ORDER[left.status] - STATUS_ORDER[right.status];
  }
}

export function TransactionsTable({
  transactions,
  onClearFilters,
}: {
  transactions: TransactionRecord[];
  onClearFilters?: () => void;
}) {
  const [sort, setSort] = useState<{
    key: SortKey;
    direction: SortDirection;
  }>({ key: "timestamp", direction: "desc" });
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<TransactionRecord | null>(null);

  const sorted = useMemo(() => {
    const copy = [...transactions];
    copy.sort((left, right) => {
      const result = compareTransactions(left, right, sort.key);
      return sort.direction === "asc" ? result : -result;
    });
    return copy;
  }, [transactions, sort]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const firstIndex = (currentPage - 1) * PAGE_SIZE;
  const pageRows = sorted.slice(firstIndex, firstIndex + PAGE_SIZE);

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

  return (
    <>
      <Card data-testid="transactions-table">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>Consolidated transactions</CardTitle>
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
                data-testid="export-transactions"
              >
                <Download className="size-3.5" aria-hidden="true" />
                Export CSV
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          <Table className="min-w-[1040px] table-fixed">
            <colgroup>
              <col style={{ width: "14%" }} />
              <col style={{ width: "12%" }} />
              <col style={{ width: "9%" }} />
              <col style={{ width: "9%" }} />
              <col style={{ width: "13%" }} />
              <col style={{ width: "16%" }} />
              <col style={{ width: "11%" }} />
              <col style={{ width: "10%" }} />
              <col style={{ width: "6%" }} />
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
                  label="Date"
                  sortKey="timestamp"
                  currentSort={sort}
                  onSort={handleSort}
                />
                <SortableTableHead
                  label="Source"
                  sortKey="source"
                  currentSort={sort}
                  onSort={handleSort}
                />
                <TableHead>Service / type</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Description</TableHead>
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
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pageRows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="py-12">
                    <div className="flex flex-col items-center text-center">
                      <div className="flex size-10 items-center justify-center rounded-lg border border-border bg-muted text-muted-foreground">
                        <Inbox className="size-[18px]" aria-hidden="true" />
                      </div>
                      <p className="mt-3 text-[13px] font-medium text-foreground">
                        No transactions match these filters
                      </p>
                      <p className="mt-1 max-w-sm text-[11px] leading-4 text-muted-foreground">
                        Adjust the date range, source, status, reference or
                        account details and apply the filters again.
                      </p>
                      {onClearFilters ? (
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          className="mt-4"
                          onClick={onClearFilters}
                        >
                          Reset filters
                        </Button>
                      ) : null}
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                pageRows.map((transaction) => (
                  <TableRow
                    key={transaction.id}
                    data-testid="transaction-row"
                    data-reference={transaction.sourceReference}
                    data-source={transaction.sourceId}
                    data-service={transaction.serviceId}
                    data-status={transaction.status}
                    data-amount-minor={transaction.amount.minor}
                    data-date={transaction.timestamp}
                  >
                    <TableCell className="font-mono text-[11px] whitespace-nowrap text-foreground">
                      {transaction.sourceReference}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-[10px]">
                      {formatDateTime(transaction.timestamp)}
                    </TableCell>
                    <TableCell>
                      <SourceLabel sourceId={transaction.sourceId} short />
                    </TableCell>
                    <TableCell className="text-[11px]">
                      <span
                        className="block truncate"
                        title={transaction.type || undefined}
                      >
                        {transaction.type || "—"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="block max-w-[12rem] truncate text-[11px] text-foreground">
                        {transaction.customerName}
                      </span>
                      <span className="mt-0.5 block font-mono text-[10px] text-muted-foreground">
                        {maskAccount(transaction.accountNumber)}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span
                        className="block max-w-[13rem] truncate text-[11px] text-muted-foreground"
                        title={transaction.description}
                      >
                        {transaction.description}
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
              Consolidated across configured sources. Transaction value is not
              revenue or profit. CSV export includes the full filtered set.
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
