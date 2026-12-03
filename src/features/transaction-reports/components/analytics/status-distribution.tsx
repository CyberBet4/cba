import { InteractivePieChart } from "@/components/charts/interactive-pie-chart";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatPercent } from "@/features/transaction-reports/lib/format";
import type { StatusDistribution } from "@/features/transaction-reports/lib/analytics";
import type { TransactionStatus } from "@/features/transaction-reports/types";
import { cn } from "@/lib/utils";

const STATUS_SEGMENTS = [
  {
    key: "successful",
    label: "Successful",
    tone: "bg-success",
    dot: "bg-success",
  },
  {
    key: "pending",
    label: "Pending",
    tone: "bg-warning",
    dot: "bg-warning",
  },
  {
    key: "failed",
    label: "Failed",
    tone: "bg-destructive",
    dot: "bg-destructive",
  },
] as const;

export function StatusDistributionCard({
  distribution,
  selectedStatus = "all",
  onSelectStatus,
  variant = "bar",
  statusChannelBreakdown,
  layout = "vertical",
  className,
}: {
  distribution: StatusDistribution;
  selectedStatus?: "all" | TransactionStatus;
  onSelectStatus?: (status: TransactionStatus) => void;
  variant?: "bar" | "pie";
  statusChannelBreakdown?: Record<
    TransactionStatus,
    Array<{ label: string; count: number }>
  >;
  layout?: "vertical" | "horizontal";
  className?: string;
}) {
  const total = distribution.total;
  const interactive = Boolean(onSelectStatus);

  return (
    <Card data-testid="status-distribution" className={cn("h-full", className)}>
      <CardHeader className="pb-3">
        <CardTitle>Status breakdown</CardTitle>
        <CardDescription>
          {statusChannelBreakdown
            ? "Overall status distribution. Hover a segment for channel counts."
            : interactive
              ? "Share of filtered transactions. Select a status to filter the transaction table."
              : "Share of filtered transactions by outcome."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {total === 0 ? (
          <p className="py-8 text-center text-[12px] text-muted-foreground">
            No transactions match the current filters.
          </p>
        ) : (
          <div
            className={cn(
              variant === "pie" &&
                layout === "horizontal" &&
                "lg:grid lg:grid-cols-[240px_minmax(0,1fr)] lg:items-center lg:gap-8",
            )}
          >
            {variant === "pie" ? (
              <InteractivePieChart
                segments={STATUS_SEGMENTS.map((segment) => ({
                  id: segment.key,
                  label: segment.label,
                  value: distribution[segment.key],
                  color:
                    segment.key === "successful"
                      ? "var(--success)"
                      : segment.key === "pending"
                        ? "var(--warning)"
                        : "var(--destructive)",
                  tooltipLines: statusChannelBreakdown?.[segment.key]?.map(
                    (channel) => `${channel.label}: ${channel.count}`,
                  ),
                }))}
                formatValue={(value) =>
                  `${value.toLocaleString("en-GB")} transactions`
                }
                testId="status-pie"
                ariaLabel={`${distribution.successful} successful, ${distribution.pending} pending and ${distribution.failed} failed transactions out of ${total}.`}
              />
            ) : (
              <div
                role="img"
                aria-label={`${distribution.successful} successful, ${distribution.pending} pending and ${distribution.failed} failed transactions out of ${total}.`}
                className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted"
              >
                {STATUS_SEGMENTS.map((segment) =>
                  distribution[segment.key] > 0 ? (
                    <span
                      key={segment.key}
                      className={cn("h-full", segment.tone)}
                      style={{
                        width: `${(distribution[segment.key] / total) * 100}%`,
                      }}
                    />
                  ) : null,
                )}
              </div>
            )}

            <ul
              className={cn(
                "mt-4 space-y-1",
                variant === "pie" && layout === "horizontal" && "lg:mt-0",
              )}
            >
              {STATUS_SEGMENTS.map((segment) => {
                const content = (
                  <>
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <span
                        aria-hidden="true"
                        className={cn("size-1.5 rounded-full", segment.dot)}
                      />
                      {segment.label}
                    </span>
                    <span className="flex items-center gap-2 tabular-nums text-foreground">
                      <span
                        data-testid={`status-${segment.key}`}
                        data-value={distribution[segment.key]}
                        className="font-medium"
                      >
                        {distribution[segment.key].toLocaleString("en-GB")}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        {formatPercent(distribution[segment.key], total)}
                      </span>
                    </span>
                  </>
                );

                return (
                  <li key={segment.key}>
                    {interactive ? (
                      <button
                        type="button"
                        onClick={() => onSelectStatus?.(segment.key)}
                        aria-pressed={selectedStatus === segment.key}
                        data-testid={`status-filter-${segment.key}`}
                        className={cn(
                          "flex w-full items-center justify-between gap-3 rounded-md px-2 py-1.5 text-[11px] transition-colors",
                          "hover:bg-muted/60 focus-visible:ring-[2px] focus-visible:ring-ring/20 focus-visible:outline-none",
                          selectedStatus === segment.key && "bg-muted",
                        )}
                      >
                        {content}
                      </button>
                    ) : (
                      <div className="flex items-center justify-between gap-3 px-2 py-1.5 text-[11px]">
                        {content}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
