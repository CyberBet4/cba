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
import { cn } from "@/lib/utils";

const STATUS_ROWS = [
  {
    id: "active",
    label: "Active",
    dot: "bg-success",
    color: "var(--success)",
  },
  {
    id: "inactive",
    label: "Inactive",
    dot: "bg-destructive",
    color: "var(--destructive)",
  },
] as const;

export function AccountStatusVisual({
  active,
  inactive,
  title = "Active vs inactive",
  description = "Status split for the accounts in this report.",
  testId = "account-status-visual",
  hrefForItem,
}: {
  active: number;
  inactive: number;
  title?: string;
  description?: string;
  testId?: string;
  hrefForItem?: (status: "active" | "inactive") => string;
}) {
  const total = active + inactive;
  const values = { active, inactive };

  const legend = (
    <ul className="space-y-2.5" aria-label="Account status">
      {STATUS_ROWS.map((row) => {
        const href = hrefForItem?.(row.id);
        const content = (
          <>
            <span className="flex items-center gap-2 text-muted-foreground">
              <span
                aria-hidden="true"
                className={cn("size-1.5 rounded-full", row.dot)}
              />
              {row.label}
            </span>
            <span className="flex items-center gap-2 tabular-nums text-foreground">
              <span className="font-medium">
                {values[row.id].toLocaleString("en-GB")}
              </span>
              <span className="text-[10px] text-muted-foreground">
                {formatPercent(values[row.id], total)}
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
          <li key={row.id} data-testid={`${testId}-${row.id}`}>
            {href ? (
              <Link
                href={href}
                className="flex items-center justify-between gap-3 rounded-md px-1 py-1 text-[11px] transition-colors hover:bg-muted/40 focus-visible:ring-[2px] focus-visible:ring-ring/20 focus-visible:outline-none"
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
      <li className="flex items-center justify-between border-t border-border px-1 pt-2.5 text-[10px] text-muted-foreground">
        <span>Total</span>
        <span className="font-medium tabular-nums text-foreground">
          {total.toLocaleString("en-GB")}
        </span>
      </li>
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
            No accounts in this period.
          </p>
        ) : (
          <PieChartLayout
            chart={
              <InteractivePieChart
                segments={STATUS_ROWS.map((row) => ({
                  id: row.id,
                  label: row.label,
                  value: values[row.id],
                  color: row.color,
                }))}
                formatValue={(value) =>
                  `${value.toLocaleString("en-GB")} accounts`
                }
                testId={`${testId}-pie`}
                ariaLabel={`${active.toLocaleString("en-GB")} active and ${inactive.toLocaleString("en-GB")} inactive accounts out of ${total.toLocaleString("en-GB")}.`}
              />
            }
            legend={legend}
          />
        )}
      </CardContent>
    </Card>
  );
}
