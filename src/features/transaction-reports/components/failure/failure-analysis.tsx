import { TriangleAlert } from "lucide-react";

import { FailureByType } from "@/features/transaction-reports/components/failure/failure-by-type";
import { FailureReasonsCard } from "@/features/transaction-reports/components/failure/failure-reasons";
import { FailureResponseCodesCard } from "@/features/transaction-reports/components/failure/failure-response-codes";
import { FailureSummaryMetrics } from "@/features/transaction-reports/components/failure/failure-summary-metrics";
import { FailureTrendChart } from "@/features/transaction-reports/components/failure/failure-trend-chart";
import type {
  DailyFailureActivity,
  FailureSummary,
  TransactionTypeMetrics,
} from "@/features/transaction-reports/lib/analytics";
import type {
  FailureCodeMetric,
  FailureReasonMetric,
} from "@/features/transaction-reports/lib/failure";
import type { ComparisonPeriod } from "@/features/transaction-reports/lib/comparison";

export function FailureAnalysis({
  current,
  previous,
  period,
  activity,
  reasons,
  codes,
  types,
  onSelectType,
  onSelectReason,
  onViewFailed,
}: {
  current: FailureSummary;
  previous: FailureSummary | null;
  period: ComparisonPeriod;
  activity: DailyFailureActivity[];
  reasons: FailureReasonMetric[];
  codes: FailureCodeMetric[];
  types: TransactionTypeMetrics[];
  onSelectType?: (typeId: string) => void;
  onSelectReason: (reason: string) => void;
  onViewFailed: () => void;
}) {
  const hasResponseBreakdown = codes.length > 0 || reasons.length > 0;

  return (
    <section
      id="failure-analysis"
      aria-labelledby="failure-analysis-heading"
      className="scroll-mt-24 space-y-3"
      data-testid="failure-analysis"
    >
      <div className="flex items-start gap-2">
        <span className="mt-0.5 flex size-6 items-center justify-center rounded-md border border-destructive-border bg-destructive-soft text-destructive">
          <TriangleAlert className="size-3.5" aria-hidden="true" />
        </span>
        <div>
          <h2
            id="failure-analysis-heading"
            className="text-base font-semibold tracking-[-0.01em] text-foreground"
          >
            Failure analysis
          </h2>
          <p className="mt-1 text-[12px] text-muted-foreground">
            Failed outcomes, response codes and failure rate for the selected
            channel and period.
          </p>
        </div>
      </div>

      <FailureSummaryMetrics
        current={current}
        previous={previous}
        period={period}
        onViewFailed={onViewFailed}
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <FailureTrendChart
          data={activity}
          className={
            hasResponseBreakdown
              ? "min-w-0 lg:col-span-2"
              : "min-w-0 lg:col-span-3"
          }
        />
        {codes.length > 0 ? (
          <FailureResponseCodesCard codes={codes} totalFailed={current.failed} />
        ) : reasons.length > 0 ? (
          <FailureReasonsCard
            reasons={reasons}
            totalFailed={current.failed}
            onSelectReason={onSelectReason}
          />
        ) : null}
      </div>

      <FailureByType metrics={types} onSelectType={onSelectType} />
    </section>
  );
}
