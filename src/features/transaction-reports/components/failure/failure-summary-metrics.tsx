import { Banknote, CircleAlert, Gauge, Hash } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ChangeIndicator } from "@/features/transaction-reports/components/report-comparison/change-indicator";
import { formatCurrencyTotals } from "@/features/transaction-reports/lib/format";
import {
  percentagePointChange,
  type ComparisonPeriod,
} from "@/features/transaction-reports/lib/comparison";
import type { FailureSummary } from "@/features/transaction-reports/lib/analytics";

function FailureMetric({
  testId,
  label,
  value,
  support,
  icon: Icon,
  unavailable = false,
  dataValue,
}: {
  testId: string;
  label: string;
  value: string;
  support: string;
  icon: typeof Hash;
  unavailable?: boolean;
  dataValue?: string | number;
}) {
  return (
    <Card data-testid={testId}>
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
          className={
            unavailable
              ? "mt-2 text-[13px] font-medium text-muted-foreground"
              : "mt-2 text-lg font-semibold tracking-[-0.02em] tabular-nums text-foreground"
          }
          data-testid={`${testId}-value`}
          data-value={dataValue}
        >
          {value}
        </p>
        <p className="mt-1 text-[10px] leading-4 text-muted-foreground">
          {support}
        </p>
      </CardContent>
    </Card>
  );
}

export function FailureSummaryMetrics({
  current,
  previous,
  period,
  onViewFailed,
}: {
  current: FailureSummary;
  previous: FailureSummary | null;
  period: ComparisonPeriod;
  onViewFailed: () => void;
}) {
  const currentRate = current.rate;
  const previousRate = previous?.rate ?? null;
  const rateChange = percentagePointChange(currentRate, previousRate);

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <FailureMetric
          testId="failure-metric-failed"
          label="Failed transactions"
          value={current.failed.toLocaleString("en-GB")}
          support="Failed status only."
          icon={CircleAlert}
          dataValue={current.failed}
        />
        <FailureMetric
          testId="failure-metric-rate"
          label="Failure rate"
          value={currentRate === null ? "—" : `${currentRate.toFixed(1)}%`}
          support="Failed ÷ finalised (successful + failed). Pending is excluded."
          icon={Gauge}
          unavailable={currentRate === null}
          dataValue={currentRate?.toFixed(2) ?? ""}
        />
        <FailureMetric
          testId="failure-metric-value"
          label="Failed transaction value"
          value={formatCurrencyTotals(current.failedTotals)}
          support="Value of failed transactions; not lost revenue."
          icon={Banknote}
          unavailable={Object.keys(current.failedTotals).length === 0}
        />
        <Card data-testid="failure-metric-change">
          <CardContent className="p-4">
            <div className="flex items-start justify-between gap-2">
              <p className="text-[10px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                Failure rate change
              </p>
              <ChangeIndicator
                change={rateChange}
                kind="points"
                higherIsBetter={false}
                unavailableLabel={
                  previousRate === null ? "No previous data" : "No baseline"
                }
                testId="failure-change"
              />
            </div>
            <p
              className="mt-2 text-lg font-semibold tracking-[-0.02em] tabular-nums text-foreground"
              data-current-rate={currentRate?.toFixed(4) ?? ""}
              data-previous-rate={previousRate?.toFixed(4) ?? ""}
            >
              {previousRate === null
                ? "—"
                : `${previousRate.toFixed(1)}% previous`}
            </p>
            <p className="mt-1 text-[10px] leading-4 text-muted-foreground">
              Change in percentage points vs {period.previousLabel}. A higher
              failure rate is negative.
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[10px] text-muted-foreground">
          Failure rate uses finalised transactions only. Pending transactions are
          not treated as final outcomes.
        </p>
        <Button type="button" variant="outline" size="sm" onClick={onViewFailed}>
          View failed transactions
        </Button>
      </div>
    </div>
  );
}
