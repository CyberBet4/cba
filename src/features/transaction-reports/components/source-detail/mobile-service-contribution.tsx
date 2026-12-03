"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatCurrencyTotals, formatPercent } from "@/features/transaction-reports/lib/format";
import type { MobileServiceMetrics } from "@/features/transaction-reports/lib/analytics";
import type { TransactionServiceId } from "@/features/transaction-reports/types";
import { cn } from "@/lib/utils";

export function MobileServiceContribution({
  metrics,
  selectedService = "all",
  onSelectService,
}: {
  metrics: MobileServiceMetrics[];
  selectedService?: "all" | TransactionServiceId;
  onSelectService?: (serviceId: TransactionServiceId) => void;
}) {
  const totalVolume = metrics.reduce(
    (sum, metric) => sum + metric.count,
    0,
  );
  const currencies = [
    ...new Set(metrics.flatMap((metric) => Object.keys(metric.totals))),
  ];
  const currency = currencies.length === 1 ? currencies[0] : null;
  const totalValue = currency
    ? metrics.reduce(
        (sum, metric) => sum + (metric.totals[currency] ?? 0),
        0,
      )
    : 0;
  const maxCount = Math.max(...metrics.map((metric) => metric.count), 1);
  const maxValue = Math.max(
    ...metrics.map((metric) => (currency ? (metric.totals[currency] ?? 0) : 0)),
    1,
  );

  return (
    <Card data-testid="mobile-service-contribution">
      <CardHeader className="pb-3">
        <CardTitle>Service contribution</CardTitle>
        <CardDescription>
          Share of filtered Mobile Banking volume and value by confirmed
          service. Select a service to inspect its transactions.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-6 lg:grid-cols-2">
          <div>
            <p className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
              Share of transaction volume
            </p>
            <ul className="mt-3 space-y-3">
              {metrics.map((metric) => (
                <li key={metric.serviceId}>
                  <button
                    type="button"
                    onClick={() => onSelectService?.(metric.serviceId)}
                    aria-pressed={selectedService === metric.serviceId}
                    data-testid={`contribution-service-${metric.serviceId}`}
                    className={cn(
                      "w-full rounded-md text-left transition-colors focus-visible:ring-[2px] focus-visible:ring-ring/20 focus-visible:outline-none",
                      selectedService === metric.serviceId
                        ? "bg-muted/50"
                        : "hover:bg-muted/30",
                    )}
                  >
                    <span className="flex items-center justify-between gap-3 px-1 text-[10px]">
                      <span className="font-medium text-foreground">
                        {metric.label}
                      </span>
                      <span className="tabular-nums text-muted-foreground">
                        {metric.count.toLocaleString("en-GB")} ·{" "}
                        {formatPercent(metric.count, totalVolume)}
                      </span>
                    </span>
                    <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-muted">
                      <span
                        aria-hidden="true"
                        className="block h-full rounded-full bg-foreground/60 transition-[width] duration-300"
                        style={{
                          width:
                            metric.count === 0
                              ? "0%"
                              : `${Math.max(
                                  3,
                                  (metric.count / maxCount) * 100,
                                )}%`,
                        }}
                      />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
              Share of transaction value
            </p>
            {currency ? (
              <ul className="mt-3 space-y-3">
                {metrics.map((metric) => {
                  const minor = metric.totals[currency] ?? 0;
                  return (
                    <li key={metric.serviceId}>
                      <button
                        type="button"
                        onClick={() => onSelectService?.(metric.serviceId)}
                        aria-pressed={selectedService === metric.serviceId}
                        data-testid={`contribution-value-${metric.serviceId}`}
                        className={cn(
                          "w-full rounded-md text-left transition-colors focus-visible:ring-[2px] focus-visible:ring-ring/20 focus-visible:outline-none",
                          selectedService === metric.serviceId
                            ? "bg-muted/50"
                            : "hover:bg-muted/30",
                        )}
                      >
                        <span className="flex items-center justify-between gap-3 px-1 text-[10px]">
                          <span className="font-medium text-foreground">
                            {metric.label}
                          </span>
                          <span className="tabular-nums text-muted-foreground">
                            {formatCurrencyTotals(metric.totals)} ·{" "}
                            {formatPercent(minor, totalValue)}
                          </span>
                        </span>
                        <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-muted">
                          <span
                            aria-hidden="true"
                            className="block h-full rounded-full bg-primary transition-[width] duration-300"
                            style={{
                              width:
                                minor === 0
                                  ? "0%"
                                  : `${Math.max(3, (minor / maxValue) * 100)}%`,
                            }}
                          />
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-3 rounded-md border border-dashed border-border bg-surface-sunken px-3 py-4 text-[11px] text-muted-foreground">
                Value contribution is unavailable while multiple currencies are
                present. No conversion is applied.
              </p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
