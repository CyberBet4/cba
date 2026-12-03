"use client";

import { useState } from "react";

import { InteractiveBarChart } from "@/components/charts/interactive-bar-chart";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { HourlyActivity } from "@/features/transaction-reports/lib/analytics";

function hourKey(hour: number) {
  return `hour-${hour}`;
}

export function HourlyActivityCard({
  data,
  sourceLabel,
}: {
  data: HourlyActivity[];
  sourceLabel: string;
}) {
  const [selectedHourKey, setSelectedHourKey] = useState<string | null>(null);
  const activeHours = data.filter((entry) => entry.count > 0);
  const peak = activeHours.reduce<HourlyActivity | null>(
    (current, entry) =>
      current === null || entry.count > current.count ? entry : current,
    null,
  );
  const lowest = activeHours.reduce<HourlyActivity | null>(
    (current, entry) =>
      current === null || entry.count < current.count ? entry : current,
    null,
  );
  const selectedHour =
    data.find((entry) => hourKey(entry.hour) === selectedHourKey) ?? peak;
  const groups = data.map((entry) => ({
    key: hourKey(entry.hour),
    label: entry.label,
    values: [
      {
        seriesId: "transactions",
        value: entry.count,
        tooltipLines: [
          `${entry.count.toLocaleString("en-GB")} transactions`,
          ...entry.types.map(
            (type) => `${type.label}: ${type.count.toLocaleString("en-GB")}`,
          ),
        ],
      },
    ],
  }));

  return (
    <section
      aria-labelledby="hourly-activity-heading"
      className="space-y-3"
      data-testid="hourly-activity"
    >
      <div>
        <h2
          id="hourly-activity-heading"
          className="text-base font-semibold tracking-[-0.01em] text-foreground"
        >
          Hourly activity
        </h2>
        <p className="mt-1 text-[12px] text-muted-foreground">
          Transaction counts by hour for {sourceLabel.toLowerCase()} in the
          selected period. Hover an hour for a type preview or select a bar to
          inspect its full breakdown.
        </p>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle>Hourly transaction activity</CardTitle>
              <CardDescription>
                Peak and low-activity hours are shown across the 24-hour clock.
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-muted-foreground">
              <span>
                Peak:{" "}
                <span className="font-medium text-foreground">
                  {peak ? `${peak.label} · ${peak.count}` : "—"}
                </span>
              </span>
              <span>
                Lowest active:{" "}
                <span className="font-medium text-foreground">
                  {lowest ? `${lowest.label} · ${lowest.count}` : "—"}
                </span>
              </span>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {activeHours.length === 0 ? (
            <div className="flex min-h-[220px] items-center justify-center rounded-lg border border-dashed border-border bg-surface-sunken px-4 text-center">
              <p className="text-[12px] text-muted-foreground">
                No transactions match the current date and source filters.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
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
                  ariaLabel={`Hourly transaction activity for ${sourceLabel}. ${peak ? `Peak ${peak.label} with ${peak.count} transactions.` : ""}`}
                  height={250}
                  testId="hourly-activity-chart"
                  onGroupSelect={setSelectedHourKey}
                  selectedGroupKey={
                    selectedHour ? hourKey(selectedHour.hour) : undefined
                  }
                  emptyMessage="No transactions match the current filters."
                />
              </div>

              <div
                className="rounded-lg border border-border bg-card px-4 py-4"
                data-testid="hourly-type-breakdown"
                data-hour={selectedHour?.label ?? ""}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                      Selected hour
                    </p>
                    <p className="mt-1 text-lg font-semibold tracking-[-0.02em] tabular-nums text-foreground">
                      {selectedHour?.label ?? "—"}
                    </p>
                  </div>
                  <p className="text-[11px] font-medium tabular-nums text-foreground">
                    {(selectedHour?.count ?? 0).toLocaleString("en-GB")}{" "}
                    transactions
                  </p>
                </div>

                {selectedHour && selectedHour.types.length > 0 ? (
                  <ul className="mt-4 space-y-2.5">
                    {selectedHour.types.map((type) => (
                      <li
                        key={type.id}
                        data-testid={`hourly-type-${type.id}`}
                        data-count={type.count}
                        className="flex items-center justify-between gap-3 text-[11px]"
                      >
                        <span className="min-w-0 truncate text-muted-foreground">
                          {type.label}
                        </span>
                        <span className="shrink-0 font-medium tabular-nums text-foreground">
                          {type.count.toLocaleString("en-GB")}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-4 text-[11px] text-muted-foreground">
                    No transactions in this hour.
                  </p>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
