import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  formatCurrencyTotals,
  formatPercent,
} from "@/features/reporting/lib/format";
import type { BreakdownItem } from "@/features/reporting/lib/analytics";
import { cn } from "@/lib/utils";

export function ReportingBarBreakdown({
  title,
  description,
  items,
  mode = "count",
  testId,
  hrefForItem,
  emptyMessage = "No activity in this period.",
  accent = "foreground",
}: {
  title: string;
  description: string;
  items: BreakdownItem[];
  mode?: "count" | "value";
  testId: string;
  hrefForItem?: (item: BreakdownItem) => string;
  emptyMessage?: string;
  accent?: "foreground" | "primary";
}) {
  const values = items.map((item) =>
    mode === "count" ? item.count : (item.totals?.NGN ?? 0),
  );
  const total = values.reduce((sum, value) => sum + value, 0);
  const max = Math.max(...values, 1);
  const hasData = values.some((value) => value > 0);

  return (
    <Card data-testid={testId}>
      <CardHeader className="pb-3">
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {hasData ? (
          <ul className="space-y-3">
            {items.map((item, index) => {
              const value = values[index];
              const href = hrefForItem?.(item);
              const content = (
                <>
                  <span className="flex items-center justify-between gap-3 text-[10px]">
                    <span className="font-medium text-foreground">
                      {item.label}
                    </span>
                    <span className="flex items-center gap-1.5 tabular-nums text-muted-foreground">
                      {mode === "count"
                        ? `${item.count.toLocaleString("en-GB")} · ${formatPercent(
                            item.count,
                            total,
                          )}`
                        : formatCurrencyTotals(item.totals ?? {})}
                      {href ? (
                        <ArrowUpRight
                          className="size-3 text-muted-foreground"
                          aria-hidden="true"
                        />
                      ) : null}
                    </span>
                  </span>
                  <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-muted">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "block h-full rounded-full transition-[width] duration-300",
                        accent === "primary" ? "bg-primary" : "bg-foreground/60",
                      )}
                      style={{
                        width:
                          value === 0
                            ? "0%"
                            : `${Math.max(2, (value / max) * 100)}%`,
                      }}
                    />
                  </span>
                </>
              );

              return (
                <li key={item.id} data-testid={`${testId}-${item.id}`}>
                  {href ? (
                    <Link
                      href={href}
                      className="block rounded-md px-1 py-1 transition-colors hover:bg-muted/40 focus-visible:ring-[2px] focus-visible:ring-ring/20 focus-visible:outline-none"
                    >
                      {content}
                    </Link>
                  ) : (
                    <div className="px-1 py-1">{content}</div>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="py-8 text-center text-[12px] text-muted-foreground">
            {emptyMessage}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
