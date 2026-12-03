import { ComparisonMetricCard } from "@/features/transaction-reports/components/report-comparison/comparison-metric-card";
import {
  comparableCurrencyTotals,
  percentageChange,
  percentagePointChange,
  type ComparisonPeriod,
} from "@/features/transaction-reports/lib/comparison";
import { formatCurrencyTotals } from "@/features/transaction-reports/lib/format";
import type {
  FinancialSummary,
  ReportOverview,
} from "@/features/transaction-reports/lib/analytics";

function successRate(overview: ReportOverview) {
  return overview.total === 0
    ? null
    : (overview.successful / overview.total) * 100;
}

export function SourcePeriodComparison({
  currentOverview,
  previousOverview,
  currentFinancials,
  previousFinancials,
  period,
}: {
  currentOverview: ReportOverview;
  previousOverview: ReportOverview | null;
  currentFinancials: FinancialSummary;
  previousFinancials: FinancialSummary | null;
  period: ComparisonPeriod;
}) {
  const valueTotals = previousOverview
    ? comparableCurrencyTotals(
        currentOverview.totals,
        previousOverview.totals,
      )
    : null;
  const valueChange = valueTotals
    ? percentageChange(valueTotals.currentMinor, valueTotals.previousMinor)
    : null;
  const volumeChange = previousOverview
    ? percentageChange(currentOverview.total, previousOverview.total)
    : null;
  const currentRate = successRate(currentOverview);
  const previousRate = previousOverview ? successRate(previousOverview) : null;
  const successChange = percentagePointChange(currentRate, previousRate);

  const currentRevenue = currentFinancials.revenue;
  const previousRevenue = previousFinancials?.revenue;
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
    <section aria-labelledby="source-comparison-heading" className="space-y-3">
      <div>
        <h2
          id="source-comparison-heading"
          className="text-base font-semibold tracking-[-0.01em] text-foreground"
        >
          Period over period
        </h2>
        <p className="mt-1 text-[12px] text-muted-foreground">
          {period.currentLabel} compared with the equivalent previous period,{" "}
          {period.previousLabel}.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <ComparisonMetricCard
          id="value"
          label="Transaction value"
          currentValue={formatCurrencyTotals(currentOverview.totals)}
          previousValue={
            previousOverview
              ? formatCurrencyTotals(previousOverview.totals)
              : "Unavailable"
          }
          change={valueChange}
          kind="percent"
          higherIsBetter
          previousLabel={period.previousLabel}
          unavailable={currentOverview.total === 0}
          unavailableLabel={previousOverview ? "No baseline" : "No previous data"}
          dataCurrent={currentOverview.totals.NGN ?? 0}
          dataPrevious={previousOverview?.totals.NGN ?? 0}
        />
        <ComparisonMetricCard
          id="volume"
          label="Transaction volume"
          currentValue={currentOverview.total.toLocaleString("en-GB")}
          previousValue={
            previousOverview
              ? previousOverview.total.toLocaleString("en-GB")
              : "Unavailable"
          }
          change={volumeChange}
          kind="percent"
          higherIsBetter
          previousLabel={period.previousLabel}
          unavailableLabel={previousOverview ? "No baseline" : "No previous data"}
          dataCurrent={currentOverview.total}
          dataPrevious={previousOverview?.total ?? 0}
        />
        <ComparisonMetricCard
          id="success"
          label="Success rate"
          currentValue={
            currentRate === null ? "—" : `${currentRate.toFixed(1)}%`
          }
          previousValue={
            previousRate === null ? "—" : `${previousRate.toFixed(1)}%`
          }
          change={successChange}
          kind="points"
          higherIsBetter
          previousLabel={period.previousLabel}
          unavailable={currentRate === null}
          unavailableLabel={
            previousRate === null ? "No previous data" : "No baseline"
          }
          dataCurrent={currentRate?.toFixed(2) ?? ""}
          dataPrevious={previousRate?.toFixed(2) ?? ""}
        />
        <ComparisonMetricCard
          id="revenue"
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
          previousLabel={period.previousLabel}
          unavailable={currentRevenue.count === 0}
          unavailableLabel={revenueUnavailableLabel}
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

      <p className="text-[10px] text-muted-foreground">
        Changes are only calculated when the previous value is available and
        non-zero. Success-rate movement uses percentage points, not percentage
        growth.
      </p>
    </section>
  );
}
