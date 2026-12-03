import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ChangeIndicator } from "@/features/transaction-reports/components/report-comparison/change-indicator";
import { SourceLabel } from "@/features/transaction-reports/components/source-label";
import { getSourceConfig } from "@/features/transaction-reports/config/sources";
import {
  comparableCurrencyTotals,
  percentageChange,
  percentagePointChange,
  type ComparisonPeriod,
} from "@/features/transaction-reports/lib/comparison";
import {
  formatCurrencyTotals,
} from "@/features/transaction-reports/lib/format";
import type { SourceMetrics } from "@/features/transaction-reports/lib/analytics";

function rate(metric: SourceMetrics) {
  return metric.count === 0 ? null : (metric.successful / metric.count) * 100;
}

function metricLink(sourceId: string, dateFrom: string, dateTo: string) {
  return `/reports/transactions/${sourceId}?from=${dateFrom}&to=${dateTo}`;
}

function ComparisonRow({
  label,
  currentValue,
  previousValue,
  change,
  kind,
  higherIsBetter,
  unavailableLabel,
  testId,
  dataCurrent,
  dataPrevious,
}: {
  label: string;
  currentValue: string;
  previousValue: string;
  change: number | null;
  kind: "percent" | "points";
  higherIsBetter: boolean;
  unavailableLabel?: string;
  testId: string;
  dataCurrent?: string | number;
  dataPrevious?: string | number;
}) {
  return (
    <div
      data-testid={testId}
      data-current={dataCurrent}
      data-previous={dataPrevious}
      data-change={change === null ? "unavailable" : change.toFixed(4)}
      className="border-t border-border/70 pt-2 first:border-t-0 first:pt-0"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
          {label}
        </p>
        <ChangeIndicator
          change={change}
          kind={kind}
          higherIsBetter={higherIsBetter}
          unavailableLabel={unavailableLabel}
          testId={`${testId}-change`}
        />
      </div>
      <p className="mt-1 text-[11px] font-semibold tabular-nums text-foreground">
        {currentValue}
      </p>
      <p className="mt-0.5 text-[9px] text-muted-foreground">
        Previous: <span className="tabular-nums">{previousValue}</span>
      </p>
    </div>
  );
}

export function SourcePeriodComparison({
  currentMetrics,
  previousMetrics,
  period,
  dateFrom,
  dateTo,
}: {
  currentMetrics: SourceMetrics[];
  previousMetrics: SourceMetrics[];
  period: ComparisonPeriod;
  dateFrom: string;
  dateTo: string;
}) {
  return (
    <Card data-testid="overview-period-comparison">
      <CardHeader className="pb-3">
        <CardTitle>Period over period</CardTitle>
        <CardDescription>
          Current period {period.currentLabel} compared with{" "}
          {period.previousLabel}. Percentage changes are only shown when the
          previous value is available and non-zero.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {currentMetrics.map((current) => {
            const previous =
              previousMetrics.find(
                (metric) => metric.sourceId === current.sourceId,
              ) ?? null;
            const currentRate = rate(current);
            const previousRate = previous ? rate(previous) : null;
            const valueTotals = previous
              ? comparableCurrencyTotals(current.totals, previous.totals)
              : null;
            const valueChange = valueTotals
              ? percentageChange(
                  valueTotals.currentMinor,
                  valueTotals.previousMinor,
                )
              : null;
            const volumeChange = previous
              ? percentageChange(current.count, previous.count)
              : null;
            const successChange = percentagePointChange(
              currentRate,
              previousRate,
            );
            const currentRevenue = current.financials.revenue;
            const previousRevenue = previous?.financials.revenue;
            const revenueComparable =
              currentRevenue.count > 0 &&
              previousRevenue !== undefined &&
              previousRevenue.count > 0
                ? comparableCurrencyTotals(
                    currentRevenue.totals,
                    previousRevenue.totals,
                  )
                : null;
            const revenueChange = revenueComparable
              ? percentageChange(
                  revenueComparable.currentMinor,
                  revenueComparable.previousMinor,
                )
              : null;
            const revenueUnavailableLabel =
              currentRevenue.count === 0
                ? "Unavailable"
                : previousRevenue === undefined || previousRevenue.count === 0
                  ? "No previous data"
                  : "Mixed currency";

            return (
              <div
                key={current.sourceId}
                data-testid={`overview-comparison-${current.sourceId}`}
                data-source={current.sourceId}
                className="rounded-lg border border-border bg-surface-sunken/40 p-3"
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <SourceLabel sourceId={current.sourceId} badge={false} />
                  <Link
                    href={metricLink(current.sourceId, dateFrom, dateTo)}
                    className="inline-flex items-center gap-0.5 text-[9px] font-medium text-muted-foreground transition-colors hover:text-foreground"
                    aria-label={`Open ${getSourceConfig(current.sourceId).label} comparison detail`}
                  >
                    Detail
                    <ArrowUpRight className="size-3" aria-hidden="true" />
                  </Link>
                </div>

                <div className="space-y-2">
                  <ComparisonRow
                    label="Transaction value"
                    currentValue={formatCurrencyTotals(current.totals)}
                    previousValue={
                      previous
                        ? formatCurrencyTotals(previous.totals)
                        : "Unavailable"
                    }
                    change={valueChange}
                    kind="percent"
                    higherIsBetter
                    unavailableLabel={
                      previous ? "No baseline" : "No previous data"
                    }
                    testId={`overview-comparison-value-${current.sourceId}`}
                    dataCurrent={current.totals.NGN ?? 0}
                    dataPrevious={previous?.totals.NGN ?? 0}
                  />
                  <ComparisonRow
                    label="Transaction volume"
                    currentValue={current.count.toLocaleString("en-GB")}
                    previousValue={
                      previous
                        ? previous.count.toLocaleString("en-GB")
                        : "Unavailable"
                    }
                    change={volumeChange}
                    kind="percent"
                    higherIsBetter
                    unavailableLabel={
                      previous ? "No baseline" : "No previous data"
                    }
                    testId={`overview-comparison-volume-${current.sourceId}`}
                    dataCurrent={current.count}
                    dataPrevious={previous?.count ?? 0}
                  />
                  <ComparisonRow
                    label="Success rate"
                    currentValue={
                      currentRate === null
                        ? "—"
                        : `${currentRate.toFixed(1)}%`
                    }
                    previousValue={
                      previousRate === null
                        ? "—"
                        : `${previousRate.toFixed(1)}%`
                    }
                    change={successChange}
                    kind="points"
                    higherIsBetter
                    unavailableLabel={
                      previousRate === null
                        ? "No previous data"
                        : "No baseline"
                    }
                    testId={`overview-comparison-success-${current.sourceId}`}
                    dataCurrent={currentRate?.toFixed(2) ?? ""}
                    dataPrevious={previousRate?.toFixed(2) ?? ""}
                  />
                  <ComparisonRow
                    label="Revenue"
                    currentValue={
                      currentRevenue.count > 0
                        ? formatCurrencyTotals(currentRevenue.totals)
                        : "Unavailable"
                    }
                    previousValue={
                      previousRevenue && previousRevenue.count > 0
                        ? formatCurrencyTotals(previousRevenue.totals)
                        : "Unavailable"
                    }
                    change={revenueChange}
                    kind="percent"
                    higherIsBetter
                    unavailableLabel={revenueUnavailableLabel}
                    testId={`overview-comparison-revenue-${current.sourceId}`}
                    dataCurrent={
                      currentRevenue.count > 0
                        ? (currentRevenue.totals.NGN ?? 0)
                        : ""
                    }
                    dataPrevious={
                      previousRevenue && previousRevenue.count > 0
                        ? (previousRevenue.totals.NGN ?? 0)
                        : ""
                    }
                  />
                </div>
              </div>
            );
          })}
        </div>

        <p className="mt-3 text-[10px] text-muted-foreground">
          Success-rate movement is expressed in percentage points. Revenue is
          shown only where confirmed financial data exists. No currency
          conversion is applied.
        </p>
      </CardContent>
    </Card>
  );
}
