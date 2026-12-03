"use client";

import { SlidersHorizontal } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { TRANSACTION_SOURCES } from "@/features/transaction-reports/config/sources";
import type { TransactionFilters } from "@/features/transaction-reports/types";

interface ReportFiltersProps {
  filters: TransactionFilters;
  onChange: (patch: Partial<TransactionFilters>) => void;
  onApply: () => void;
  onReset: () => void;
  loading: boolean;
  error: string | null;
}

export function ReportFilters({
  filters,
  onChange,
  onApply,
  onReset,
  loading,
  error,
}: ReportFiltersProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <SlidersHorizontal
            className="size-4 text-muted-foreground"
            aria-hidden="true"
          />
          <CardTitle>Filters</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            onApply();
          }}
          aria-busy={loading}
        >
          <div className="grid gap-3 md:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="report-date-from">From date</Label>
              <Input
                id="report-date-from"
                type="date"
                value={filters.dateFrom}
                onChange={(event) => onChange({ dateFrom: event.target.value })}
                disabled={loading}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="report-date-to">To date</Label>
              <Input
                id="report-date-to"
                type="date"
                value={filters.dateTo}
                onChange={(event) => onChange({ dateTo: event.target.value })}
                disabled={loading}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="report-source">Source</Label>
              <Select
                id="report-source"
                value={filters.source}
                onChange={(event) =>
                  onChange({
                    source: event.target.value as TransactionFilters["source"],
                  })
                }
                disabled={loading}
              >
                <option value="all">All sources</option>
                {TRANSACTION_SOURCES.map((source) => (
                  <option key={source.id} value={source.id}>
                    {source.label}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {error ? (
            <p
              className="mt-3 text-[12px] font-medium text-destructive"
              role="alert"
            >
              {error}
            </p>
          ) : null}

          <div className="mt-4 flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[10px] leading-4 text-muted-foreground">
              Illustrative transaction data. Date and source filters update the
              overview, channel sections and trend chart.
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={onReset}
                disabled={loading}
                className="flex-1 sm:flex-none"
              >
                Reset
              </Button>
              <Button
                type="submit"
                disabled={loading}
                className="flex-1 sm:flex-none"
              >
                {loading ? (
                  <>
                    <Spinner />
                    Applying…
                  </>
                ) : (
                  "Apply filters"
                )}
              </Button>
            </div>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
