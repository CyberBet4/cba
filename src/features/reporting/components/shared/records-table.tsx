"use client";

import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Eye, Inbox, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 10;

export interface ReportingTableColumn<T> {
  id: string;
  label: string;
  align?: "left" | "right";
  render: (row: T) => ReactNode;
  sortValue?: (row: T) => string | number;
}

export interface ReportingDetailField {
  label: string;
  value: string;
}

export function ReportingRecordsTable<T extends { id: string }>({
  title,
  description,
  columns,
  rows,
  searchText,
  searchPlaceholder,
  filters,
  detailTitle,
  detailFields,
  testId,
  caption,
  emptyMessage = "No records match the current filters.",
}: {
  title: string;
  description?: string;
  columns: Array<ReportingTableColumn<T>>;
  rows: T[];
  searchText: (row: T) => string;
  searchPlaceholder?: string;
  filters?: ReactNode;
  detailTitle: (row: T) => string;
  detailFields: (row: T) => ReportingDetailField[];
  testId: string;
  caption?: string;
  emptyMessage?: string;
}) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<T | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [sort, setSort] = useState<{
    id: string;
    direction: "asc" | "desc";
  } | null>(null);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    const base = query
      ? rows.filter((row) => searchText(row).toLowerCase().includes(query))
      : rows;

    if (!sort) return base;
    const column = columns.find((entry) => entry.id === sort.id);
    if (!column?.sortValue) return base;

    return [...base].sort((left, right) => {
      const leftValue = column.sortValue!(left);
      const rightValue = column.sortValue!(right);
      const result =
        typeof leftValue === "number" && typeof rightValue === "number"
          ? leftValue - rightValue
          : String(leftValue).localeCompare(String(rightValue));
      return sort.direction === "asc" ? result : -result;
    });
  }, [rows, search, searchText, sort, columns]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * PAGE_SIZE;
  const pageRows = filtered.slice(start, start + PAGE_SIZE);

  function toggleSort(column: ReportingTableColumn<T>) {
    if (!column.sortValue) return;
    setPage(1);
    setSort((current) =>
      current?.id === column.id
        ? {
            id: column.id,
            direction: current.direction === "asc" ? "desc" : "asc",
          }
        : { id: column.id, direction: "asc" },
    );
  }

  return (
    <>
      <Card data-testid={testId}>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>{title}</CardTitle>
              {description ? (
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {description}
                </p>
              ) : null}
            </div>
            <span className="text-[10px] text-muted-foreground">
              {filtered.length.toLocaleString("en-GB")} matching records
            </span>
          </div>
        </CardHeader>

        <div className="border-y border-border bg-muted/20 px-5 py-3 sm:px-6">
          <div className="grid gap-3 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
            <div className="space-y-1.5">
              <Label htmlFor={`${testId}-search`}>Search</Label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id={`${testId}-search`}
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder={searchPlaceholder ?? "Search records"}
                  className="pl-8"
                />
              </div>
            </div>
            {filters ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {filters}
              </div>
            ) : null}
          </div>
          <p className="mt-2 text-[9px] text-muted-foreground">
            Record filters apply to this table only. The reporting-period filter
            updates page metrics, charts and comparisons.
          </p>
        </div>

        <CardContent className="px-0 pb-0">
          <Table className="min-w-[900px]">
            <TableHeader>
              <TableRow>
                {columns.map((column) => (
                  <TableHead
                    key={column.id}
                    className={cn(
                      column.align === "right" && "text-right",
                    )}
                    aria-sort={
                      sort?.id === column.id
                        ? sort.direction === "asc"
                          ? "ascending"
                          : "descending"
                        : undefined
                    }
                  >
                    {column.sortValue ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(column)}
                        className={cn(
                          "inline-flex items-center gap-1.5 text-[10px] font-medium tracking-[0.08em] uppercase hover:text-foreground",
                          column.align === "right" && "flex-row-reverse",
                        )}
                      >
                        {column.label}
                        {sort?.id === column.id ? (
                          sort.direction === "asc" ? (
                            <ArrowUp className="size-3" aria-hidden="true" />
                          ) : (
                            <ArrowDown className="size-3" aria-hidden="true" />
                          )
                        ) : (
                          <ArrowUpDown
                            className="size-3 text-muted-foreground/50"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    ) : (
                      column.label
                    )}
                  </TableHead>
                ))}
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pageRows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={columns.length + 1} className="py-12">
                    <div className="flex flex-col items-center text-center">
                      <div className="flex size-10 items-center justify-center rounded-lg border border-border bg-muted text-muted-foreground">
                        <Inbox className="size-[18px]" aria-hidden="true" />
                      </div>
                      <p className="mt-3 text-[13px] font-medium text-foreground">
                        {emptyMessage}
                      </p>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        Adjust the date range or filters and try again.
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                pageRows.map((row) => (
                  <TableRow key={row.id} data-testid={`${testId}-row`}>
                    {columns.map((column) => (
                      <TableCell
                        key={column.id}
                        className={cn(
                          "text-[11px]",
                          column.align === "right" &&
                            "text-right tabular-nums",
                        )}
                      >
                        {column.render(row)}
                      </TableCell>
                    ))}
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => {
                          setSelected(row);
                          setDialogOpen(true);
                        }}
                        aria-label={`View ${detailTitle(row)}`}
                        title="View record"
                      >
                        <Eye className="size-3.5" aria-hidden="true" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
            <TableCaption>
              {caption ??
                "Read-only reporting records. No operational actions are available here."}
            </TableCaption>
          </Table>
        </CardContent>

        <div className="flex flex-col gap-3 border-t border-border px-5 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="text-[10px] text-muted-foreground">
            {filtered.length === 0
              ? "No records"
              : `Showing ${start + 1}–${Math.min(
                  start + PAGE_SIZE,
                  filtered.length,
                )} of ${filtered.length.toLocaleString("en-GB")}`}
          </p>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={currentPage <= 1}
              aria-label="Previous page"
            >
              Previous
            </Button>
            <span className="min-w-[5.5rem] text-center text-[10px] text-muted-foreground">
              Page {currentPage} of {totalPages}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setPage((current) => Math.min(totalPages, current + 1))
              }
              disabled={currentPage >= totalPages}
              aria-label="Next page"
            >
              Next
            </Button>
          </div>
        </div>
      </Card>

      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          if (!open) {
            setDialogOpen(false);
            window.setTimeout(() => setSelected(null), 175);
          }
        }}
      >
        {selected ? (
          <DialogContent>
            <DialogTitle>{detailTitle(selected)}</DialogTitle>
            <DialogDescription>
              Read-only reporting record.
            </DialogDescription>
            <dl className="mt-4 grid gap-4 sm:grid-cols-2">
              {detailFields(selected).map((field) => (
                <div key={field.label}>
                  <dt className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                    {field.label}
                  </dt>
                  <dd className="mt-0.5 text-[11px] break-words text-foreground">
                    {field.value}
                  </dd>
                </div>
              ))}
            </dl>
            <div className="mt-6 flex justify-end border-t border-border pt-4">
              <DialogClose asChild>
                <Button type="button" variant="secondary">
                  Close
                </Button>
              </DialogClose>
            </div>
          </DialogContent>
        ) : null}
      </Dialog>
    </>
  );
}
