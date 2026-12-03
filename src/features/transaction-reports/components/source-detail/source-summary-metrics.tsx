import {
  Banknote,
  CheckCircle2,
  Layers3,
  WalletCards,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { SuccessRateBar } from "@/features/transaction-reports/components/success-rate-bar";
import { formatCurrencyTotals } from "@/features/transaction-reports/lib/format";
import type {
  FinancialSummary,
  ReportOverview,
} from "@/features/transaction-reports/lib/analytics";
import { cn } from "@/lib/utils";

function MetricCard({
  id,
  label,
  value,
  support,
  icon: Icon,
  unavailable = false,
  dataAvailable,
  dataValue,
  progress,
}: {
  id: string;
  label: string;
  value: string;
  support: string;
  icon: LucideIcon;
  unavailable?: boolean;
  dataAvailable?: boolean;
  dataValue?: string | number;
  progress?: number | null;
}) {
  return (
    <Card data-testid={`source-metric-${id}`}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <p className="text-[10px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
            {label}
          </p>
          <span className="flex size-7 items-center justify-center rounded-md border border-border bg-muted/40 text-muted-foreground">
            <Icon className="size-3.5" aria-hidden="true" />
          </span>
        </div>
        <p
          className={cn(
            "mt-2 font-semibold tracking-[-0.02em] tabular-nums",
            unavailable
              ? "text-[13px] text-muted-foreground"
              : "text-lg text-foreground sm:text-xl",
          )}
          data-testid={`source-metric-${id}-value`}
          data-available={dataAvailable}
          data-value={dataValue}
        >
          {value}
        </p>
        {progress !== undefined && progress !== null ? (
          <SuccessRateBar
            rate={progress}
            testId={`source-metric-${id}-bar`}
            className="mt-2 w-full"
          />
        ) : null}
        <p className="mt-1 text-[10px] leading-4 text-muted-foreground">
          {support}
        </p>
      </CardContent>
    </Card>
  );
}

export function SourceSummaryMetrics({
  overview,
  financials,
}: {
  overview: ReportOverview;
  financials: FinancialSummary;
}) {
  const revenueAvailable = financials.revenue.count > 0;

  return (
    <section aria-labelledby="source-summary-heading" className="space-y-3">
      <div>
        <h2
          id="source-summary-heading"
          className="text-base font-semibold tracking-[-0.01em] text-foreground"
        >
          Summary
        </h2>
        <p className="mt-1 text-[12px] text-muted-foreground">
          Reporting totals for the selected source and date range.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          id="value"
          label="Total transaction value"
          value={formatCurrencyTotals(overview.totals, { includeZero: true })}
          support="Amount processed, all statuses; not revenue."
          icon={WalletCards}
          unavailable={overview.total === 0}
          dataValue={overview.total === 0 ? undefined : overview.totals.NGN}
        />
        <MetricCard
          id="volume"
          label="Total transaction volume"
          value={overview.total.toLocaleString("en-GB")}
          support="Number of transactions in the selected period."
          icon={Layers3}
          dataValue={overview.total}
        />
        <MetricCard
          id="success-rate"
          label="Success rate"
          value={
            overview.total === 0
              ? "—"
              : `${(overview.successRate * 100).toFixed(1)}%`
          }
          support={
            overview.total === 0
              ? "No transactions in this period."
              : `${overview.successful.toLocaleString(
                  "en-GB",
                )} successful of ${overview.total.toLocaleString("en-GB")}`
          }
          icon={CheckCircle2}
          unavailable={overview.total === 0}
          dataValue={overview.successRate.toFixed(4)}
          progress={overview.total === 0 ? null : overview.successRate * 100}
        />
        <MetricCard
          id="revenue"
          label="Revenue"
          value={
            revenueAvailable
              ? formatCurrencyTotals(financials.revenue.totals, {
                  includeZero: true,
                })
              : "Unavailable"
          }
          support={
            revenueAvailable
              ? "Service revenue only; commissions are separate."
              : "No confirmed revenue data for this source or period."
          }
          icon={Banknote}
          unavailable={!revenueAvailable}
          dataAvailable={revenueAvailable}
          dataValue={
            revenueAvailable ? (financials.revenue.totals.NGN ?? 0) : undefined
          }
        />
      </div>

      <p className="text-[10px] text-muted-foreground">
        Comparisons use the immediately preceding equivalent period below.
      </p>
    </section>
  );
}
