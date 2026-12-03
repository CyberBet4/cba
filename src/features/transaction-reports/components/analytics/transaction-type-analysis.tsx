import { ChartNoAxesColumn } from "lucide-react";

import { InteractiveBarChart } from "@/components/charts/interactive-bar-chart";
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
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SuccessRateBar } from "@/features/transaction-reports/components/success-rate-bar";
import {
  formatCurrencyTotals,
  formatPercent,
} from "@/features/transaction-reports/lib/format";
import type { TransactionTypeMetrics } from "@/features/transaction-reports/lib/analytics";

export function TransactionTypeAnalysis({
  metrics,
  sourceLabel,
}: {
  metrics: TransactionTypeMetrics[];
  sourceLabel: string;
}) {
  if (metrics.length === 0) return null;

  const groups = metrics.map((metric) => ({
    key: metric.id,
    label: metric.label,
    values: [
      {
        seriesId: "transactions",
        value: metric.count,
        tooltipLines: [
          `${formatCurrencyTotals(metric.totals)} value`,
          `${metric.successful} successful · ${metric.failed} failed`,
          `Success rate: ${formatPercent(metric.successful, metric.count)}`,
        ],
      },
    ],
  }));

  return (
    <Card data-testid="transaction-type-analysis">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ChartNoAxesColumn
              className="size-4 text-muted-foreground"
              aria-hidden="true"
            />
            <CardTitle>Transaction type analysis</CardTitle>
          </div>
          <span className="text-[10px] text-muted-foreground">
            {metrics.length} supported{" "}
            {metrics.length === 1 ? "type" : "types"}
          </span>
        </div>
        <CardDescription>
          Count, value, success rate and failed count for {sourceLabel}{" "}
          transaction types present in the selected period.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="rounded-lg border border-border bg-surface-sunken/60 px-2 py-3 sm:px-3">
          <InteractiveBarChart
            groups={groups}
            series={[
              {
                id: "transactions",
                label: "Transactions",
                color: "var(--primary)",
              },
            ]}
            formatValue={(value) =>
              `${value.toLocaleString("en-GB")} transactions`
            }
            formatAxis={(value) =>
              Math.round(value).toLocaleString("en-GB")
            }
            ariaLabel={`${sourceLabel} transaction type counts. ${metrics
              .map((metric) => `${metric.label}: ${metric.count}`)
              .join(", ")}.`}
            height={240}
            testId="transaction-type-chart"
            emptyMessage="No supported transaction types in this period."
          />
        </div>

        <Table className="min-w-[720px]">
          <TableHeader>
            <TableRow>
              <TableHead>Transaction type</TableHead>
              <TableHead className="text-right">Transactions</TableHead>
              <TableHead className="text-right">Value</TableHead>
              <TableHead className="text-right">Success rate</TableHead>
              <TableHead className="text-right">Failed</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {metrics.map((metric) => (
              <TableRow
                key={metric.id}
                data-testid={`transaction-type-${metric.id}`}
                data-count={metric.count}
                data-failed={metric.failed}
                data-success-rate={metric.successRate.toFixed(4)}
              >
                <TableCell className="text-[11px] font-medium whitespace-nowrap">
                  {metric.label}
                </TableCell>
                <TableCell className="text-right text-[11px] tabular-nums">
                  {metric.count.toLocaleString("en-GB")}
                </TableCell>
                <TableCell className="text-right text-[10px] tabular-nums">
                  {formatCurrencyTotals(metric.totals)}
                </TableCell>
                <TableCell className="text-right text-[11px] tabular-nums">
                  <span className="inline-flex items-center justify-end gap-1.5">
                    <span className="font-medium text-foreground">
                      {formatPercent(metric.successful, metric.count)}
                    </span>
                    <SuccessRateBar
                      rate={metric.successRate * 100}
                      testId={`transaction-type-success-bar-${metric.id}`}
                      className="w-10"
                    />
                  </span>
                </TableCell>
                <TableCell className="text-right text-[11px] tabular-nums text-destructive">
                  {metric.failed.toLocaleString("en-GB")}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableCaption>
            Success rate uses all transactions of that type. Failed counts are a
            subset of the same period. Rates use counts, not values.
          </TableCaption>
        </Table>
      </CardContent>
    </Card>
  );
}
