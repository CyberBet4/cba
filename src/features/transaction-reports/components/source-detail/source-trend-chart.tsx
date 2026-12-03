"use client";

import { useState } from "react";
import { ChartNoAxesColumn, WalletCards } from "lucide-react";

import { InteractiveBarChart } from "@/components/charts/interactive-bar-chart";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatCurrency, formatCurrencyTotals } from "@/features/transaction-reports/lib/format";
import type { DailyActivity } from "@/features/transaction-reports/lib/analytics";
import { cn } from "@/lib/utils";

type TrendMetric = "volume" | "value";

function compactCurrency(minor: number, currency: string) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(minor / 100);
}

export function SourceTrendChart({
  data,
  sourceLabel,
}: {
  data: DailyActivity[];
  sourceLabel: string;
}) {
  const [metric, setMetric] = useState<TrendMetric>("volume");
  const totalVolume = data.reduce((sum, item) => sum + item.count, 0);
  const currencies = [
    ...new Set(data.flatMap((item) => Object.keys(item.totals))),
  ].sort();
  const currency = currencies.length === 1 ? currencies[0] : null;
  const totalValue = data.reduce(
    (accumulator, item) => {
      for (const [code, minor] of Object.entries(item.totals)) {
        accumulator[code] = (accumulator[code] ?? 0) + minor;
      }
      return accumulator;
    },
    {} as Record<string, number>,
  );
  const valueAvailable = Boolean(currency);
  const hasActivity = totalVolume > 0;
  const groups = data.map((item) => ({
    key: item.date,
    label: item.label,
    values: [
      {
        seriesId: metric,
        value:
          metric === "volume"
            ? item.count
            : (item.totals[currency ?? ""] ?? 0),
      },
    ],
  }));

  return (
    <Card className="lg:col-span-2" data-testid="source-trend-chart">
      <CardHeader className="pb-2">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle>Transaction trends</CardTitle>
            <CardDescription>
              {sourceLabel} performance over the selected reporting period.
            </CardDescription>
          </div>
          <div
            className="inline-flex rounded-md border border-border bg-muted/40 p-0.5"
            role="group"
            aria-label="Trend metric"
          >
            <button
              type="button"
              onClick={() => setMetric("volume")}
              aria-pressed={metric === "volume"}
              data-testid="trend-volume"
              className={cn(
                "inline-flex items-center gap-1.5 rounded-[5px] px-2.5 py-1 text-[10px] font-medium transition-colors",
                metric === "volume"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <ChartNoAxesColumn className="size-3" aria-hidden="true" />
              Volume
            </button>
            <button
              type="button"
              onClick={() => setMetric("value")}
              aria-pressed={metric === "value"}
              data-testid="trend-value"
              disabled={!valueAvailable}
              title={
                valueAvailable
                  ? "Show transaction value"
                  : "Value trend requires a single currency"
              }
              className={cn(
                "inline-flex items-center gap-1.5 rounded-[5px] px-2.5 py-1 text-[10px] font-medium transition-colors",
                metric === "value"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
                !valueAvailable && "cursor-not-allowed opacity-50",
              )}
            >
              <WalletCards className="size-3" aria-hidden="true" />
              Value
            </button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[10px] text-muted-foreground">
          <p>
            {totalVolume.toLocaleString("en-GB")} transactions ·{" "}
            {formatCurrencyTotals(totalValue)} total value
          </p>
          <p>
            {metric === "volume"
              ? "Bars: daily transaction volume"
              : `Bars: daily transaction value${currency ? ` (${currency})` : ""}`}
          </p>
        </div>

        {hasActivity ? (
          <div className="rounded-lg border border-border bg-surface-sunken/60 px-2 py-3 sm:px-3">
            <InteractiveBarChart
              groups={groups}
              series={[
                {
                  id: metric,
                  label: metric === "volume" ? "Volume" : "Value",
                  color:
                    metric === "volume"
                      ? "var(--primary)"
                      : "var(--foreground)",
                },
              ]}
              formatValue={(value) =>
                metric === "volume"
                  ? `${value.toLocaleString("en-GB")} transactions`
                  : currency
                    ? formatCurrency(value, currency)
                    : String(value)
              }
              formatAxis={(value) =>
                metric === "volume"
                  ? Math.round(value).toLocaleString("en-GB")
                  : currency
                    ? compactCurrency(value, currency)
                    : ""
              }
              ariaLabel={`${sourceLabel} daily ${metric} bar chart from ${
                data[0]?.label ?? ""
              } to ${data[data.length - 1]?.label ?? ""}.`}
              height={260}
              testId="source-trend-bars"
            />
          </div>
        ) : (
          <div className="flex min-h-[220px] items-center justify-center rounded-lg border border-dashed border-border bg-surface-sunken px-4 text-center">
            <p className="text-[12px] text-muted-foreground">
              No transactions in this reporting period. Adjust the date range to
              review activity.
            </p>
          </div>
        )}

        <div className="sr-only">
          <table>
            <caption>
              Daily transactions and value for the selected reporting period
            </caption>
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Transactions</th>
                <th scope="col">Value</th>
              </tr>
            </thead>
            <tbody>
              {data.map((item) => (
                <tr key={item.date}>
                  <th scope="row">{item.label}</th>
                  <td>{item.count}</td>
                  <td>{formatCurrencyTotals(item.totals)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
