import { ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SourceLabel } from "@/features/transaction-reports/components/source-label";
import { getSourceConfig } from "@/features/transaction-reports/config/sources";
import {
  formatCurrencyTotals,
} from "@/features/transaction-reports/lib/format";
import type {
  FinancialMetric,
  FinancialSummary,
  SourceMetrics,
} from "@/features/transaction-reports/lib/analytics";
import type { TransactionSourceId } from "@/features/transaction-reports/types";
import { cn } from "@/lib/utils";

function combineFinancialMetric(
  metrics: SourceMetrics[],
  pick: (financials: FinancialSummary) => FinancialMetric,
): FinancialMetric {
  return metrics.reduce<FinancialMetric>(
    (accumulator, source) => {
      const metric = pick(source.financials);
      accumulator.count += metric.count;

      for (const [currency, minor] of Object.entries(metric.totals)) {
        accumulator.totals[currency] =
          (accumulator.totals[currency] ?? 0) + minor;
      }

      return accumulator;
    },
    { totals: {}, count: 0 },
  );
}

function FinancialCell({ metric }: { metric: FinancialMetric }) {
  if (metric.count === 0) {
    return (
      <span
        className="text-[9px] text-muted-foreground"
        title="No confirmed value for this source in the filtered data."
      >
        Unavailable
      </span>
    );
  }

  return (
    <span className="whitespace-nowrap tabular-nums text-foreground">
      {formatCurrencyTotals(metric.totals, { includeZero: true })}
    </span>
  );
}

export function SourceComparisonTable({
  metrics,
  activeSource = "all",
  onDrillDown,
}: {
  metrics: SourceMetrics[];
  activeSource?: "all" | TransactionSourceId;
  onDrillDown?: (sourceId: TransactionSourceId) => void;
}) {
  const total = metrics.reduce(
    (accumulator, metric) => ({
      count: accumulator.count + metric.count,
      successful: accumulator.successful + metric.successful,
      pending: accumulator.pending + metric.pending,
      failed: accumulator.failed + metric.failed,
      totals: Object.fromEntries(
        Object.entries(metric.totals).map(([currency, value]) => [
          currency,
          (accumulator.totals[currency] ?? 0) + value,
        ]),
      ),
    }),
    {
      count: 0,
      successful: 0,
      pending: 0,
      failed: 0,
      totals: {} as Record<string, number>,
    },
  );

  const totalRevenue = combineFinancialMetric(
    metrics,
    (financials) => financials.revenue,
  );
  const totalGrossProfit = combineFinancialMetric(
    metrics,
    (financials) => financials.grossProfit,
  );

  return (
    <Card data-testid="source-comparison">
      <CardHeader className="pb-3">
        <CardTitle>Source comparison</CardTitle>
        <CardDescription>
            Filtered totals by source. Transaction value, revenue and gross
            profit are separate measures. Open a source to drill down.
        </CardDescription>
      </CardHeader>
      <CardContent className="px-0 pb-0">
        <Table className="min-w-[1040px]">
          <TableHeader>
            <TableRow>
              <TableHead>Source</TableHead>
              <TableHead className="text-right">Count</TableHead>
              <TableHead className="text-right">Successful</TableHead>
              <TableHead className="text-right">Pending</TableHead>
              <TableHead className="text-right">Failed</TableHead>
              <TableHead className="text-right">Value</TableHead>
              <TableHead className="text-right">Revenue</TableHead>
              <TableHead className="text-right">Gross profit</TableHead>
              <TableHead className="w-12 text-right">
                <span className="sr-only">Drill down</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {metrics.map((metric) => (
              <TableRow
                key={metric.sourceId}
                data-testid={`source-row-${metric.sourceId}`}
                data-count={metric.count}
                data-successful={metric.successful}
                data-pending={metric.pending}
                data-failed={metric.failed}
                data-value-minor={metric.totals.NGN ?? 0}
                data-revenue-minor={
                  metric.financials.revenue.count > 0
                    ? (metric.financials.revenue.totals.NGN ?? 0)
                    : undefined
                }
                data-gross-profit-minor={
                  metric.financials.grossProfit.count > 0
                    ? (metric.financials.grossProfit.totals.NGN ?? 0)
                    : undefined
                }
                data-active={activeSource === metric.sourceId}
                className={cn(
                  activeSource === metric.sourceId && "bg-muted/40",
                )}
              >
                <TableCell>
                  <SourceLabel sourceId={metric.sourceId} />
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {metric.count.toLocaleString("en-GB")}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {metric.successful.toLocaleString("en-GB")}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {metric.pending.toLocaleString("en-GB")}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {metric.failed.toLocaleString("en-GB")}
                </TableCell>
                <TableCell className="text-right text-[11px] whitespace-nowrap tabular-nums">
                  {formatCurrencyTotals(metric.totals)}
                </TableCell>
                <TableCell className="text-right text-[10px]">
                  <FinancialCell metric={metric.financials.revenue} />
                </TableCell>
                <TableCell className="text-right text-[10px]">
                  <FinancialCell metric={metric.financials.grossProfit} />
                </TableCell>
                <TableCell className="text-right">
                  {onDrillDown ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onDrillDown(metric.sourceId)}
                      aria-label={`Drill down into ${getSourceConfig(metric.sourceId).label}`}
                      title="View source only"
                    >
                      <ChevronRight className="size-3.5" aria-hidden="true" />
                    </Button>
                  ) : null}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow
              data-testid="source-total-row"
              data-count={total.count}
              data-value-minor={total.totals.NGN ?? 0}
            >
              <TableCell className="font-medium">Total</TableCell>
              <TableCell className="text-right tabular-nums">
                {total.count.toLocaleString("en-GB")}
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {total.successful.toLocaleString("en-GB")}
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {total.pending.toLocaleString("en-GB")}
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {total.failed.toLocaleString("en-GB")}
              </TableCell>
              <TableCell className="text-right text-[11px] whitespace-nowrap tabular-nums">
                {formatCurrencyTotals(total.totals)}
              </TableCell>
              <TableCell className="text-right text-[10px]">
                <FinancialCell metric={totalRevenue} />
              </TableCell>
              <TableCell className="text-right text-[10px]">
                <FinancialCell metric={totalGrossProfit} />
              </TableCell>
              <TableCell />
            </TableRow>
          </TableFooter>
          <TableCaption>
            Source rows reconcile with the filtered dataset. Revenue and gross
            profit are confirmed values only; unavailable sources are not
            estimated. No currency conversion is applied.
          </TableCaption>
        </Table>
      </CardContent>
    </Card>
  );
}
