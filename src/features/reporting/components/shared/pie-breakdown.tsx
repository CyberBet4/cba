import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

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
import type { BreakdownItem } from "@/features/reporting/lib/analytics";
import { cn } from "@/lib/utils";

export function ReportingPieBreakdown({
  title,
  description,
  items,
  colors,
  testId,
  hrefForItem,
  unitLabel = "records",
  emptyMessage = "No data in this period.",
}: {
  title: string;
  description: string;
  items: BreakdownItem[];
  colors: Record<string, string>;
  testId: string;
  hrefForItem?: (item: BreakdownItem) => string;
  unitLabel?: string;
  emptyMessage?: string;
}) {
  const total = items.reduce((sum, item) => sum + item.count, 0);

  const legend = (
    <ul className="space-y-1">
      {items.map((item) => {
        const href = hrefForItem?.(item);
        const content = (
          <>
            <span className="flex items-center gap-2 text-muted-foreground">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full"
                style={{
                  backgroundColor:
                    colors[item.id] ?? "var(--muted-foreground)",
                }}
              />
              {item.label}
            </span>
            <span className="flex items-center gap-2 tabular-nums text-foreground">
              <span className="font-medium">
                {item.count.toLocaleString("en-GB")}
              </span>
              <span className="text-[10px] text-muted-foreground">
                {formatPercent(item.count, total)}
              </span>
              {href ? (
                <ArrowUpRight
                  className="size-3 text-muted-foreground"
                  aria-hidden="true"
                />
              ) : null}
            </span>
          </>
        );

        return (
          <li key={item.id} data-testid={`${testId}-${item.id}`}>
            {href ? (
              <Link
                href={href}
                className={cn(
                  "flex items-center justify-between gap-3 rounded-md px-1 py-1 text-[11px] transition-colors",
                  "hover:bg-muted/40 focus-visible:ring-[2px] focus-visible:ring-ring/20 focus-visible:outline-none",
                )}
              >
                {content}
              </Link>
            ) : (
              <div className="flex items-center justify-between gap-3 px-1 py-1 text-[11px]">
                {content}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );

  return (
    <Card data-testid={testId} className="flex h-full flex-col">
      <CardHeader className="pb-3">
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 items-center">
        {total === 0 ? (
          <p className="py-8 text-center text-[12px] text-muted-foreground">
            {emptyMessage}
          </p>
        ) : (
          <PieChartLayout
            chart={
              <InteractivePieChart
                segments={items.map((item) => ({
                  id: item.id,
                  label: item.label,
                  value: item.count,
                  color: colors[item.id] ?? "var(--muted-foreground)",
                }))}
                formatValue={(value) =>
                  `${value.toLocaleString("en-GB")} ${unitLabel}`
                }
                testId={`${testId}-pie`}
                ariaLabel={`${items
                  .map(
                    (item) =>
                      `${item.label}: ${item.count.toLocaleString("en-GB")} ${unitLabel} (${formatPercent(item.count, total)})`,
                  )
                  .join(", ")} out of ${total.toLocaleString("en-GB")} ${unitLabel}.`}
              />
            }
            legend={legend}
          />
        )}
      </CardContent>
    </Card>
  );
}
