import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { ComparisonIndicator } from "@/features/reporting/components/shared/comparison-indicator";
import type { ComparisonPeriod } from "@/features/reporting/lib/period";
import { cn } from "@/lib/utils";

export interface ComparisonMetric {
  id: string;
  label: string;
  currentValue: string;
  previousValue: string;
  difference: string;
  change: number | null;
  kind: "percent" | "points";
  higherIsBetter?: boolean;
  unavailable?: boolean;
  unavailableLabel?: string;
  dataCurrent?: string | number;
  dataPrevious?: string | number;
}

export function ReportingComparisonSection({
  metrics,
  period,
  title = "Period over period",
}: {
  metrics: ComparisonMetric[];
  period: ComparisonPeriod;
  title?: string;
}) {
  return (
    <section
      aria-labelledby="reporting-comparison-heading"
      className="space-y-3"
      data-testid="reporting-comparison"
    >
      <div>
        <h2
          id="reporting-comparison-heading"
          className="text-base font-semibold tracking-[-0.01em] text-foreground"
        >
          {title}
        </h2>
        <p className="mt-1 text-[12px] text-muted-foreground">
          {period.currentLabel} compared with the equivalent previous period,{" "}
          {period.previousLabel}.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => (
          <Card
            key={metric.id}
            data-testid={`reporting-comparison-${metric.id}`}
            data-current={metric.dataCurrent}
            data-previous={metric.dataPrevious}
          >
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="text-[10px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                  {metric.label}
                </p>
                <ComparisonIndicator
                  change={metric.change}
                  kind={metric.kind}
                  higherIsBetter={metric.higherIsBetter}
                  unavailableLabel={metric.unavailableLabel}
                  testId={`reporting-comparison-change-${metric.id}`}
                />
              </div>
              <p
                className={cn(
                  "mt-2 font-semibold tracking-[-0.02em] tabular-nums",
                  metric.unavailable
                    ? "text-[13px] text-muted-foreground"
                    : "text-lg text-foreground",
                )}
              >
                {metric.currentValue}
              </p>
              <p className="mt-1 text-[10px] text-muted-foreground">
                Previous:{" "}
                <span className="font-medium tabular-nums text-foreground/80">
                  {metric.previousValue}
                </span>
              </p>
              <p className="mt-0.5 text-[9px] text-muted-foreground">
                Difference:{" "}
                <span className="tabular-nums text-foreground/80">
                  {metric.difference}
                </span>
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <p className="text-[10px] text-muted-foreground">
        Rate changes use percentage points. Percentage changes are suppressed
        when the previous value is zero or currencies are not comparable.
      </p>
    </section>
  );
}
