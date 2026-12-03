"use client";

import { CalendarRange } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";

export function SourceDetailFilters({
  dateFrom,
  dateTo,
  onChange,
  onApply,
  onReset,
  loading,
  error,
  sourceLabel,
}: {
  dateFrom: string;
  dateTo: string;
  onChange: (patch: { dateFrom?: string; dateTo?: string }) => void;
  onApply: () => void;
  onReset: () => void;
  loading: boolean;
  error: string | null;
  sourceLabel: string;
}) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <CalendarRange
            className="size-4 text-muted-foreground"
            aria-hidden="true"
          />
          <CardTitle>Reporting period</CardTitle>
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
          <div className="grid gap-3 sm:grid-cols-2 lg:max-w-xl">
            <div className="space-y-1.5">
              <Label htmlFor="source-date-from">From date</Label>
              <Input
                id="source-date-from"
                type="date"
                value={dateFrom}
                onChange={(event) =>
                  onChange({ dateFrom: event.target.value })
                }
                disabled={loading}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="source-date-to">To date</Label>
              <Input
                id="source-date-to"
                type="date"
                value={dateTo}
                onChange={(event) => onChange({ dateTo: event.target.value })}
                disabled={loading}
              />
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
              Illustrative {sourceLabel} data. Date changes update the summary,
              trends, status, breakdowns and transaction records.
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
                  "Apply dates"
                )}
              </Button>
            </div>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
