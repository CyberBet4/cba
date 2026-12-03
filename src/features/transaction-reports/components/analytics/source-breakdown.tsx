import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SourceLabel } from "@/features/transaction-reports/components/source-label";
import { formatCurrencyTotals } from "@/features/transaction-reports/lib/format";
import type { SourceMetrics } from "@/features/transaction-reports/lib/analytics";
import { cn } from "@/lib/utils";

export function SourceBreakdown({
  metrics,
  mode,
}: {
  metrics: SourceMetrics[];
  mode: "count" | "value";
}) {
  const values = metrics.map((metric) =>
    mode === "count" ? metric.count : (metric.totals.NGN ?? 0),
  );
  const max = Math.max(...values, 1);
  const hasData = mode === "count" ? values.some((value) => value > 0) : values.some((value) => value > 0);

  return (
    <Card data-testid={`source-${mode}-chart`}>
      <CardHeader className="pb-3">
        <CardTitle>
          {mode === "count" ? "Volume by source" : "Value by source"}
        </CardTitle>
        <CardDescription>
          {mode === "count"
            ? "Filtered transaction count."
            : "Filtered amount; original currency, no conversion."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {hasData ? (
          <ul className="space-y-4">
            {metrics.map((metric, index) => (
              <li key={metric.sourceId}>
                <div className="flex items-center justify-between gap-3">
                  <SourceLabel sourceId={metric.sourceId} badge={false} />
                  <span className="text-[11px] font-medium tabular-nums text-foreground">
                    {mode === "count"
                      ? metric.count.toLocaleString("en-GB")
                      : formatCurrencyTotals(metric.totals)}
                  </span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    aria-hidden="true"
                    className={cn(
                      "h-full rounded-full transition-[width] duration-300",
                      mode === "count" ? "bg-foreground/65" : "bg-primary",
                    )}
                    style={{
                      width:
                        values[index] === 0
                          ? "0%"
                          : `${Math.max(3, (values[index] / max) * 100)}%`,
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-8 text-center text-[12px] text-muted-foreground">
            No transactions match the current filters.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
