import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { InteractiveBarChart } from "@/components/charts/interactive-bar-chart";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type {
  DashboardActivityPoint,
  DashboardGranularity,
} from "@/features/overview/lib/dashboard-analytics";

export function DashboardActivityCard({
  points,
  granularity,
  href,
}: {
  points: DashboardActivityPoint[];
  granularity: DashboardGranularity;
  href: string;
}) {
  const total = points.reduce((sum, point) => sum + point.count, 0);
  const groups = points.map((point) => ({
    key: point.key,
    label: point.label,
    values: [
      {
        seriesId: "transactions",
        value: point.count,
        tooltipLines: [
          `${point.count.toLocaleString("en-GB")} transactions`,
        ],
      },
    ],
  }));

  return (
    <Card
      className="flex h-full flex-col"
      data-testid="dashboard-activity-chart-card"
    >
      <CardHeader className="pb-2">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <CardTitle>Transaction activity</CardTitle>
            <CardDescription>
              {granularity === "daily"
                ? "Daily"
                : granularity === "weekly"
                  ? "Weekly"
                  : "Monthly"}{" "}
              transaction volume for the selected period.
            </CardDescription>
          </div>
          <Link
            href={href}
            className="inline-flex shrink-0 items-center gap-1 text-[10px] font-medium text-muted-foreground hover:text-foreground"
          >
            View report
            <ArrowRight className="size-3" aria-hidden="true" />
          </Link>
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[10px] text-muted-foreground">
          <p>{total.toLocaleString("en-GB")} transactions</p>
          <p>Bars: transaction count</p>
        </div>
        <div className="flex-1 rounded-lg border border-border bg-surface-sunken/60 px-2 py-3 sm:px-3">
          <InteractiveBarChart
            groups={groups}
            series={[
              {
                id: "transactions",
                label: "Transactions",
                color: "var(--primary)",
              },
            ]}
            formatValue={(value) =>
              `${value.toLocaleString("en-GB")} transactions`
            }
            formatAxis={(value) =>
              Math.round(value).toLocaleString("en-GB")
            }
            ariaLabel={`Transaction volume over the selected period. ${total} transactions.`}
            height={270}
            testId="dashboard-activity-chart"
            emptyMessage="No transactions in this period."
          />
        </div>
      </CardContent>
    </Card>
  );
}
