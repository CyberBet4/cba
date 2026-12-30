"use client";

import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";

export type SortDirection = "asc" | "desc";

export interface SortState {
  key: string;
  direction: SortDirection;
}

export function SortableTableHead({
  label,
  sortKey,
  sort,
  onSort,
  align = "left",
  className,
}: {
  label: string;
  sortKey: string;
  sort: SortState;
  onSort: (key: string) => void;
  align?: "left" | "right";
  className?: string;
}) {
  const active = sort.key === sortKey;
  const Icon = active
    ? sort.direction === "asc"
      ? ArrowUp
      : ArrowDown
    : ArrowUpDown;

  return (
    <th
      className={cn(
        "py-2 pr-3 text-[9px] font-medium tracking-[0.05em] whitespace-nowrap text-muted-foreground uppercase",
        align === "right" && "text-right",
        className,
      )}
      aria-sort={
        active
          ? sort.direction === "asc"
            ? "ascending"
            : "descending"
          : "none"
      }
    >
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={cn(
          "inline-flex items-center gap-1 text-[9px] font-medium tracking-[0.05em] uppercase transition-colors hover:text-foreground focus-visible:ring-[2px] focus-visible:ring-ring/20 focus-visible:outline-none",
          align === "right" && "flex-row-reverse",
          active && "text-foreground",
        )}
      >
        {label}
        <Icon className="size-3" aria-hidden="true" />
      </button>
    </th>
  );
}

export function TablePagination({
  page,
  totalPages,
  startIndex,
  pageSize,
  totalCount,
  onPageChange,
  itemLabel = "records",
  testId,
  pageSizeOptions,
  onPageSizeChange,
}: {
  page: number;
  totalPages: number;
  startIndex: number;
  pageSize: number;
  totalCount: number;
  onPageChange: (page: number) => void;
  itemLabel?: string;
  testId?: string;
  pageSizeOptions?: number[];
  onPageSizeChange?: (pageSize: number) => void;
}) {
  const pageSizeId = `${testId ?? "table"}-page-size`;
  return (
    <div
      className="flex flex-col gap-3 border-t border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
      data-testid={testId}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <p className="text-[10px] text-muted-foreground">
          {totalCount === 0
            ? `No ${itemLabel}`
            : `Showing ${startIndex + 1}–${Math.min(
                startIndex + pageSize,
                totalCount,
              )} of ${totalCount.toLocaleString("en-GB")} ${itemLabel}`}
        </p>
        {pageSizeOptions && onPageSizeChange ? (
          <div className="flex items-center gap-1.5">
            <label
              htmlFor={pageSizeId}
              className="text-[10px] whitespace-nowrap text-muted-foreground"
            >
              Items per page
            </label>
            <Select
              id={pageSizeId}
              data-testid={pageSizeId}
              aria-label="Items per page"
              value={pageSize}
              onChange={(event) =>
                onPageSizeChange(Number(event.target.value))
              }
              className="h-8 w-[70px] pr-7 pl-2 text-[11px]"
            >
              {pageSizeOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </Select>
          </div>
        ) : null}
      </div>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page <= 1}
          aria-label="Previous page"
        >
          <ChevronLeft className="size-3.5" aria-hidden="true" />
          Previous
        </Button>
        <span className="min-w-[5.5rem] text-center text-[10px] text-muted-foreground">
          Page {page} of {totalPages}
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          disabled={page >= totalPages}
          aria-label="Next page"
        >
          Next
          <ChevronRight className="size-3.5" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
