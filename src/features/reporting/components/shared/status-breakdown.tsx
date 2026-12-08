import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { InteractivePieChart } from "@/components/charts/interactive-pie-chart";
import { PieChartLayout } from "@/components/charts/pie-chart-layout";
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
  href,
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
  href?: string;
}) {
  const legend = (
    <ul className={cn("space-y-1", variant === "bar" && "mt-4")}>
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
              {formatPercent(distribution[segment.id], distribution.total)}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );

  return (
    <Card data-testid={testId} className="flex h-full flex-col">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <CardTitle>{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
          {href ? (
            <Link
              href={href}
              className="inline-flex shrink-0 items-center gap-1 text-[10px] font-medium text-muted-foreground hover:text-foreground"
            >
              View report
              <ArrowRight className="size-3" aria-hidden="true" />
            </Link>
          ) : null}
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 items-center">
        {distribution.total === 0 ? (
          <p className="py-8 text-center text-[12px] text-muted-foreground">
            No transactions in this period.
          </p>
        ) : variant === "pie" ? (
          <PieChartLayout
            chart={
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
            }
            legend={legend}
          />
        ) : (
          <>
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
            {legend}
          </>
        )}
      </CardContent>
    </Card>
  );
}
