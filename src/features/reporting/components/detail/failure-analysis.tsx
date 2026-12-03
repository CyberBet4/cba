import { CircleHelp, TriangleAlert } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ReportingFailureTrend } from "@/features/reporting/components/detail/failure-trend";
import { ComparisonIndicator } from "@/features/reporting/components/shared/comparison-indicator";
import { formatCurrencyTotals } from "@/features/reporting/lib/format";
import {
  percentagePointChange,
  type ComparisonPeriod,
} from "@/features/reporting/lib/period";
import type {
  FailureDailyPoint,
  FailureSummary,
  FailureTypeMetric,
} from "@/features/reporting/lib/analytics";

export function ReportingFailureAnalysis({
  current,
  previous,
  period,
  daily,
  types,
  onSelectType,
}: {
  current: FailureSummary;
  previous: FailureSummary | null;
  period: ComparisonPeriod;
  daily: FailureDailyPoint[];
  types: FailureTypeMetric[] | null;
  onSelectType: (typeId: string) => void;
}) {
  const currentRate = current.rate;
  const previousRate = previous?.rate ?? null;
  const change = percentagePointChange(currentRate, previousRate);

  return (
    <section
      id="failure-analysis"
      aria-labelledby="reporting-failure-heading"
      className="scroll-mt-24 space-y-3"
      data-testid="reporting-failure-analysis"
    >
      <div className="flex items-start gap-2">
        <span className="mt-0.5 flex size-6 items-center justify-center rounded-md border border-destructive-border bg-destructive-soft text-destructive">
          <TriangleAlert className="size-3.5" aria-hidden="true" />
        </span>
        <div>
          <h2
            id="reporting-failure-heading"
            className="text-base font-semibold tracking-[-0.01em] text-foreground"
          >
            Failure analysis
          </h2>
          <p className="mt-1 text-[12px] text-muted-foreground">
            Failed outcomes and failure rate for the selected channel and period.
          </p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card data-testid="reporting-failure-count">
          <CardContent className="p-4">
            <p className="text-[10px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
              Failed transactions
            </p>
            <p
              className="mt-2 text-lg font-semibold tabular-nums text-foreground"
              data-value={current.failed}
            >
              {current.failed.toLocaleString("en-GB")}
            </p>
            <p className="mt-1 text-[10px] text-muted-foreground">
              Failed status only.
            </p>
          </CardContent>
        </Card>
        <Card data-testid="reporting-failure-rate">
          <CardContent className="p-4">
            <p className="text-[10px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
              Failure rate
            </p>
            <p
              className="mt-2 text-lg font-semibold tabular-nums text-foreground"
              data-value={currentRate?.toFixed(4) ?? ""}
            >
              {currentRate === null ? "—" : `${currentRate.toFixed(1)}%`}
            </p>
            <p className="mt-1 text-[10px] text-muted-foreground">
              Failed ÷ finalised; pending excluded.
            </p>
          </CardContent>
        </Card>
        <Card data-testid="reporting-failure-value">
          <CardContent className="p-4">
            <p className="text-[10px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
              Failed transaction value
            </p>
            <p className="mt-2 text-[13px] font-semibold tabular-nums text-foreground">
              {formatCurrencyTotals(current.failedTotals)}
            </p>
            <p className="mt-1 text-[10px] text-muted-foreground">
              Affected amount; not lost revenue.
            </p>
          </CardContent>
        </Card>
        <Card data-testid="reporting-failure-change">
          <CardContent className="p-4">
            <div className="flex items-start justify-between gap-2">
              <p className="text-[10px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                Failure rate change
              </p>
              <ComparisonIndicator
                change={change}
                kind="points"
                higherIsBetter={false}
                unavailableLabel={
                  previousRate === null ? "No previous data" : "No baseline"
                }
                testId="reporting-failure-change-indicator"
              />
            </div>
            <p className="mt-2 text-lg font-semibold tabular-nums text-foreground">
              {previousRate === null ? "—" : `${previousRate.toFixed(1)}% previous`}
            </p>
            <p className="mt-1 text-[10px] text-muted-foreground">
              vs {period.previousLabel}. A higher rate is negative.
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <ReportingFailureTrend data={daily} />
        <Card data-testid="reporting-failure-reasons" data-available="false">
          <CardHeader className="pb-3">
            <CardTitle>Failure reasons</CardTitle>
            <CardDescription>
              Only reasons recorded by the source are shown.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center rounded-md border border-dashed border-border bg-surface-sunken px-4 py-6 text-center">
              <CircleHelp
                className="size-5 text-muted-foreground"
                aria-hidden="true"
              />
              <p className="mt-2 text-[12px] font-medium text-foreground">
                Failure reasons are not captured
              </p>
              <p className="mt-1 max-w-sm text-[10px] leading-4 text-muted-foreground">
                The prototype reporting data has no failure reason, error code or
                provider response. No illustrative reasons are generated.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card data-testid="reporting-failure-types" data-available={types !== null}>
        <CardHeader className="pb-3">
          <CardTitle>Failures by transaction type</CardTitle>
          <CardDescription>
            {types
              ? "Confirmed categories for this channel. Select a failed count to inspect records."
              : "Categories are not confirmed for this channel, so a type breakdown is unavailable."}
          </CardDescription>
        </CardHeader>
        {types ? (
          <CardContent className="px-0 pb-0">
            <Table className="min-w-[720px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="text-right">Failed</TableHead>
                  <TableHead className="text-right">Failure rate</TableHead>
                  <TableHead className="text-right">Failed value</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {types.map((type) => (
                  <TableRow
                    key={type.id}
                    data-testid={`reporting-failure-type-${type.id}`}
                    data-failed={type.failed}
                  >
                    <TableCell className="text-[11px] font-medium">
                      {type.label}
                    </TableCell>
                    <TableCell className="text-right text-[11px] tabular-nums">
                      {type.total.toLocaleString("en-GB")}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => onSelectType(type.id)}
                        disabled={type.failed === 0}
                        data-testid={`reporting-failure-select-${type.id}`}
                        aria-label={`View failed ${type.label} records`}
                        className="text-destructive hover:text-destructive"
                      >
                        {type.failed.toLocaleString("en-GB")}
                      </Button>
                    </TableCell>
                    <TableCell className="text-right text-[11px] tabular-nums">
                      {type.failureRate === null
                        ? "—"
                        : `${type.failureRate.toFixed(1)}%`}
                    </TableCell>
                    <TableCell className="text-right text-[10px] tabular-nums">
                      {type.failed === 0
                        ? "—"
                        : formatCurrencyTotals(type.failedTotals)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableCaption>
                Failure rate = failed ÷ finalised transactions (successful +
                failed). Pending is excluded.
              </TableCaption>
            </Table>
          </CardContent>
        ) : (
          <CardContent>
            <p className="rounded-md border border-dashed border-border bg-surface-sunken px-3 py-4 text-[11px] leading-5 text-muted-foreground">
              This channel does not have confirmed transaction categories. Only
              channel-level failure counts and rates are shown.
            </p>
          </CardContent>
        )}
      </Card>
    </section>
  );
}
