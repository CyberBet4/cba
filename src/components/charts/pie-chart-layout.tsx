import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * Shared chart-left / legend-right layout for pie and doughnut widgets.
 * Stacks vertically below the `sm` breakpoint to keep narrow cards readable.
 */
export function PieChartLayout({
  chart,
  legend,
  className,
  chartClassName,
  legendClassName,
  testId,
}: {
  chart: ReactNode;
  legend: ReactNode;
  className?: string;
  chartClassName?: string;
  legendClassName?: string;
  testId?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-5 xl:flex-row xl:items-center xl:gap-6",
        className,
      )}
      data-testid={testId}
    >
      <div
        className={cn(
          "w-full max-w-[150px] shrink-0",
          chartClassName,
        )}
      >
        {chart}
      </div>
      <div className={cn("w-full min-w-0 flex-1", legendClassName)}>
        {legend}
      </div>
    </div>
  );
}
