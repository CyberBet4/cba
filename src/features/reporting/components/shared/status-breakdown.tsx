import { InteractivePieChart } from "@/components/charts/interactive-pie-chart";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatPercent } from "@/features/reporting/lib/format";
import { cn } from "@/lib/utils";

const SEGMENTS = [
  { id: "successful", label: "Successful", tone: "bg-success", dot: "bg-success" },
  { id: "pending", label: "Pending", tone: "bg-warning", dot: "bg-warning" },
  { id: "failed", label: "Failed", tone: "bg-destructive", dot: "bg-destructive" },
] as const;

export function ReportingStatusBreakdown({
  distribution,
  title = "Transaction status",
  description = "Confirmed status distribution for the filtered transactions.",
  testId = "reporting-status-breakdown",
  variant = "bar",
}: {
  distribution: {
    successful: number;
    pending: number;
    failed: number;
    total: number;
  };
  title?: string;
  description?: string;
  testId?: string;
  variant?: "bar" | "pie";
}) {
  return (
    <Card data-testid={testId}>
      <CardHeader className="pb-3">
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {distribution.total === 0 ? (
          <p className="py-8 text-center text-[12px] text-muted-foreground">
            No transactions in this period.
          </p>
        ) : (
          <>
            {variant === "pie" ? (
              <InteractivePieChart
                segments={SEGMENTS.map((segment) => ({
                  id: segment.id,
                  label: segment.label,
                  value: distribution[segment.id],
                  color:
                    segment.id === "successful"
                      ? "var(--success)"
                      : segment.id === "pending"
                        ? "var(--warning)"
                        : "var(--destructive)",
                }))}
                formatValue={(value) =>
                  `${value.toLocaleString("en-GB")} transactions`
                }
                testId="reporting-status-pie"
                ariaLabel={`${distribution.successful} successful, ${distribution.pending} pending and ${distribution.failed} failed transactions out of ${distribution.total}.`}
              />
            ) : (
              <div
                role="img"
                aria-label={`${distribution.successful} successful, ${distribution.pending} pending and ${distribution.failed} failed transactions out of ${distribution.total}.`}
                className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted"
              >
                {SEGMENTS.map((segment) =>
                  distribution[segment.id] > 0 ? (
                    <span
                      key={segment.id}
                      className={cn("h-full", segment.tone)}
                      style={{
                        width: `${(distribution[segment.id] / distribution.total) * 100}%`,
                      }}
                    />
                  ) : null,
                )}
              </div>
            )}
            <ul className="mt-4 space-y-1">
              {SEGMENTS.map((segment) => (
                <li
                  key={segment.id}
                  className="flex items-center justify-between gap-3 px-1 py-1 text-[11px]"
                >
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <span
                      aria-hidden="true"
                      className={cn("size-1.5 rounded-full", segment.dot)}
                    />
                    {segment.label}
                  </span>
                  <span className="flex items-center gap-2 tabular-nums text-foreground">
                    <span className="font-medium">
                      {distribution[segment.id].toLocaleString("en-GB")}
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      {formatPercent(
                        distribution[segment.id],
                        distribution.total,
                      )}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </CardContent>
    </Card>
  );
}
