import { Card, CardContent } from "@/components/ui/card";
import { ChangeIndicator } from "@/features/transaction-reports/components/report-comparison/change-indicator";
import { cn } from "@/lib/utils";

export function ComparisonMetricCard({
  id,
  label,
  currentValue,
  previousValue,
  change,
  kind,
  higherIsBetter,
  previousLabel,
  unavailable = false,
  unavailableLabel = "No baseline",
  dataCurrent,
  dataPrevious,
}: {
  id: string;
  label: string;
  currentValue: string;
  previousValue: string;
  change: number | null;
  kind: "percent" | "points";
  higherIsBetter: boolean;
  previousLabel: string;
  unavailable?: boolean;
  unavailableLabel?: string;
  dataCurrent?: string | number;
  dataPrevious?: string | number;
}) {
  return (
    <Card data-testid={`comparison-metric-${id}`}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <p className="text-[10px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
            {label}
          </p>
          <ChangeIndicator
            change={change}
            kind={kind}
            higherIsBetter={higherIsBetter}
            unavailableLabel={unavailableLabel}
            testId={`comparison-change-${id}`}
          />
        </div>
        <p
          className={cn(
            "mt-2 font-semibold tracking-[-0.02em] tabular-nums",
            unavailable
              ? "text-[13px] text-muted-foreground"
              : "text-lg text-foreground",
          )}
          data-testid={`comparison-current-${id}`}
          data-value={dataCurrent}
        >
          {currentValue}
        </p>
        <div className="mt-1 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 text-[10px] text-muted-foreground">
          <span>Previous:</span>
          <span
            className="font-medium tabular-nums text-foreground/80"
            data-testid={`comparison-previous-${id}`}
            data-value={dataPrevious}
          >
            {previousValue}
          </span>
        </div>
        <p className="mt-0.5 text-[9px] text-muted-foreground">
          vs {previousLabel}
        </p>
      </CardContent>
    </Card>
  );
}
