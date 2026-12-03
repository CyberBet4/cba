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
import { formatCurrency, formatCurrencyTotals } from "@/features/reporting/lib/format";
import type { DailyPoint } from "@/features/reporting/lib/analytics";
import { cn } from "@/lib/utils";

type TrendMode = "volume" | "value";

function compactCurrency(minor: number, currency: string) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(minor / 100);
}

export function ReportingTrendChart({
  data,
  title,
  description,
  allowValue = true,
  testId = "reporting-trend-chart",
  unitLabel = "transactions",
  showValueSummary = true,
}: {
  data: DailyPoint[];
  title: string;
  description: string;
  allowValue?: boolean;
  testId?: string;
  unitLabel?: string;
  showValueSummary?: boolean;
}) {
  const [mode, setMode] = useState<TrendMode>("volume");
  const totalVolume = data.reduce((sum, item) => sum + item.count, 0);
  const totalValue = data.reduce(
    (accumulator, item) => {
      for (const [currency, minor] of Object.entries(item.totals)) {
        accumulator[currency] = (accumulator[currency] ?? 0) + minor;
      }
      return accumulator;
    },
    {} as Record<string, number>,
  );
  const currencies = [
    ...new Set(data.flatMap((item) => Object.keys(item.totals))),
  ].sort();
  const currency = currencies.length === 1 ? currencies[0] : null;
  const valueAvailable = Boolean(currency);
  const groups = data.map((item) => ({
    key: item.date,
    label: item.label,
    values: [
      {
        seriesId: mode,
        value:
          mode === "volume" ? item.count : (item.totals[currency ?? ""] ?? 0),
      },
    ],
  }));

  return (
    <Card data-testid={testId}>
      <CardHeader className="pb-2">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle>{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
          {allowValue ? (
            <div
              className="inline-flex rounded-md border border-border bg-muted/40 p-0.5"
              role="group"
              aria-label="Trend metric"
            >
              <button
                type="button"
                onClick={() => setMode("volume")}
                aria-pressed={mode === "volume"}
                data-testid="reporting-trend-volume"
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-[5px] px-2 py-1 text-[10px] font-medium transition-colors",
                  mode === "volume"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <ChartNoAxesColumn className="size-3" aria-hidden="true" />
                Volume
              </button>
              <button
                type="button"
                onClick={() => setMode("value")}
                aria-pressed={mode === "value"}
                disabled={!valueAvailable}
                data-testid="reporting-trend-value"
                title={
                  valueAvailable
                    ? "Show transaction value"
                    : "Value trend requires a single currency"
                }
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-[5px] px-2 py-1 text-[10px] font-medium transition-colors",
                  mode === "value"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                  !valueAvailable && "cursor-not-allowed opacity-50",
                )}
              >
                <WalletCards className="size-3" aria-hidden="true" />
                Value
              </button>
            </div>
          ) : null}
        </div>
      </CardHeader>
      <CardContent>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[10px] text-muted-foreground">
          <p>
            {totalVolume.toLocaleString("en-GB")} {unitLabel}
            {showValueSummary
              ? ` · ${formatCurrencyTotals(totalValue)} total value`
              : ""}
          </p>
          <p>
            {mode === "volume"
              ? `Bars: ${unitLabel}`
              : `Bars: transaction value${currency ? ` (${currency})` : ""}`}
          </p>
        </div>

        <div className="rounded-lg border border-border bg-surface-sunken/60 px-2 py-3 sm:px-3">
          <InteractiveBarChart
            groups={groups}
            series={[
              {
                id: mode,
                label: mode === "volume" ? unitLabel : "Value",
                color:
                  mode === "volume" ? "var(--primary)" : "var(--foreground)",
              },
            ]}
            formatValue={(value) =>
              mode === "volume"
                ? `${value.toLocaleString("en-GB")} ${unitLabel}`
                : currency
                  ? formatCurrency(value, currency)
                  : String(value)
            }
            formatAxis={(value) =>
              mode === "volume"
                ? Math.round(value).toLocaleString("en-GB")
                : currency
                  ? compactCurrency(value, currency)
                  : ""
            }
            ariaLabel={`${title}. ${totalVolume} ${unitLabel} from ${
              data[0]?.label ?? ""
            } to ${data[data.length - 1]?.label ?? ""}.`}
            height={230}
            testId={`${testId}-bars`}
            emptyMessage="No activity in this reporting period."
          />
        </div>

        <div className="sr-only">
          <table>
            <caption>{title} daily values</caption>
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Count</th>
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
