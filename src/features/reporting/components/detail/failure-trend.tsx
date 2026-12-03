"use client";

import { useState } from "react";
import { CircleAlert, Percent, WalletCards } from "lucide-react";

import { InteractiveBarChart } from "@/components/charts/interactive-bar-chart";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatCurrency, formatCurrencyTotals } from "@/features/reporting/lib/format";
import type { FailureDailyPoint } from "@/features/reporting/lib/analytics";
import { cn } from "@/lib/utils";

type Mode = "volume" | "rate" | "value";

function compactCurrency(minor: number, currency: string) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(minor / 100);
}

export function ReportingFailureTrend({
  data,
  testId = "reporting-failure-trend",
}: {
  data: FailureDailyPoint[];
  testId?: string;
}) {
  const [mode, setMode] = useState<Mode>("volume");
  const totalFailed = data.reduce((sum, item) => sum + item.failed, 0);
  const totalEligible = data.reduce((sum, item) => sum + item.eligible, 0);
  const overallRate =
    totalEligible === 0 ? null : (totalFailed / totalEligible) * 100;
  const currencies = [
    ...new Set(data.flatMap((item) => Object.keys(item.failedTotals))),
  ].sort();
  const currency = currencies.length === 1 ? currencies[0] : null;
  const hasFailures = totalFailed > 0;
  const groups = data.map((item) => ({
    key: item.date,
    label: item.label,
    values: [
      {
        seriesId: mode,
        value:
          mode === "volume"
            ? item.failed
            : mode === "rate"
              ? (item.rate ?? 0)
              : (item.failedTotals[currency ?? ""] ?? 0),
      },
    ],
    tooltipLines: [
      `${item.failed} failed · ${item.rate === null ? "—" : `${item.rate.toFixed(1)}%`} rate`,
      `${formatCurrencyTotals(item.failedTotals)} failed value`,
    ],
  }));

  const modes: Array<{
    id: Mode;
    label: string;
    icon: typeof CircleAlert;
    disabled?: boolean;
  }> = [
    { id: "volume", label: "Failed volume", icon: CircleAlert },
    { id: "rate", label: "Failure rate", icon: Percent },
    {
      id: "value",
      label: "Failed value",
      icon: WalletCards,
      disabled: !currency,
    },
  ];

  return (
    <Card className="lg:col-span-2" data-testid={testId}>
      <CardHeader className="pb-2">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle>Failure trends</CardTitle>
            <CardDescription>
              Failed volume, failure rate and failed value over time.
            </CardDescription>
          </div>
          <div
            className="inline-flex rounded-md border border-border bg-muted/40 p-0.5"
            role="group"
            aria-label="Failure trend metric"
          >
            {modes.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => setMode(entry.id)}
                aria-pressed={mode === entry.id}
                disabled={entry.disabled}
                data-testid={`${testId}-${entry.id}`}
                className={cn(
                  "inline-flex items-center gap-1 rounded-[5px] px-2 py-1 text-[10px] font-medium",
                  mode === entry.id
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                  entry.disabled && "cursor-not-allowed opacity-50",
                )}
              >
                <entry.icon className="size-3" aria-hidden="true" />
                {entry.label}
              </button>
            ))}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="mb-3 flex flex-wrap justify-between gap-2 text-[10px] text-muted-foreground">
          <p>
            {totalFailed.toLocaleString("en-GB")} failed ·{" "}
            {overallRate === null ? "—" : `${overallRate.toFixed(1)}%`} failure
            rate
          </p>
          <p>
            Failure rate = failed ÷ finalised transactions (successful + failed).
          </p>
        </div>

        {hasFailures ? (
          <div className="rounded-lg border border-destructive-border/60 bg-destructive-soft/20 px-2 py-3 sm:px-3">
            <InteractiveBarChart
              groups={groups}
              series={[
                {
                  id: mode,
                  label:
                    mode === "volume"
                      ? "Failed transactions"
                      : mode === "rate"
                        ? "Failure rate"
                        : "Failed value",
                  color: "var(--destructive)",
                },
              ]}
              formatValue={(value) =>
                mode === "volume"
                  ? `${value.toLocaleString("en-GB")} failed`
                  : mode === "rate"
                    ? `${value.toFixed(1)}%`
                    : currency
                      ? formatCurrency(value, currency)
                      : String(value)
              }
              formatAxis={(value) =>
                mode === "rate"
                  ? `${value.toFixed(0)}%`
                  : mode === "value" && currency
                    ? compactCurrency(value, currency)
                    : Math.round(value).toLocaleString("en-GB")
              }
              ariaLabel={`Failure trend for ${totalFailed} failed transactions.`}
              height={230}
              testId={`${testId}-bars`}
            />
          </div>
        ) : (
          <div className="flex min-h-[190px] items-center justify-center rounded-lg border border-dashed border-border bg-surface-sunken px-4 text-center">
            <p className="text-[12px] text-muted-foreground">
              No failed transactions in this reporting period.
            </p>
          </div>
        )}

        <div className="sr-only">
          <table>
            <caption>Daily failed transactions and failure rate</caption>
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Failed</th>
                <th scope="col">Eligible</th>
                <th scope="col">Rate</th>
              </tr>
            </thead>
            <tbody>
              {data.map((item) => (
                <tr key={item.date}>
                  <th scope="row">{item.label}</th>
                  <td>{item.failed}</td>
                  <td>{item.eligible}</td>
                  <td>{item.rate === null ? "—" : `${item.rate.toFixed(1)}%`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
