import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function ReportingMetricCard({
  title,
  value,
  support,
  icon: Icon,
  href,
  unavailable = false,
  testId,
  dataValue,
  compact = false,
  badge,
}: {
  title: string;
  value: string;
  support: string;
  icon: LucideIcon;
  href?: string;
  unavailable?: boolean;
  testId?: string;
  dataValue?: string | number;
  compact?: boolean;
  badge?: ReactNode;
}) {
  const content = (
    <Card
      className={cn(
        "h-full transition-colors",
        href && "group hover:border-primary/40 hover:bg-muted/20",
      )}
      data-testid={testId}
      data-value={dataValue}
    >
      <CardContent className={compact ? "p-3.5 sm:p-3.5" : "p-4 sm:p-4"}>
        <div className="flex items-start justify-between gap-2">
          <p className="min-w-0 text-[10px] font-medium tracking-[0.06em] text-muted-foreground uppercase break-words">
            {title}
          </p>
          <span className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-muted/40 text-muted-foreground">
            <Icon className="size-3.5" aria-hidden="true" />
          </span>
        </div>
        <p
          className={cn(
            "mt-2 font-semibold tracking-[-0.02em] tabular-nums break-words",
            unavailable
              ? "text-[13px] text-muted-foreground"
              : compact
                ? "text-base text-foreground"
                : "text-lg text-foreground sm:text-xl",
          )}
          data-value={dataValue}
        >
          {value}
        </p>
        <div className="mt-1 flex flex-wrap items-end justify-between gap-2">
          <p className="min-w-0 text-[10px] leading-4 text-muted-foreground">
            {support}
          </p>
          {badge ?? null}
          {href ? (
            <ArrowUpRight
              className="size-3.5 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground"
              aria-hidden="true"
            />
          ) : null}
        </div>
      </CardContent>
    </Card>
  );

  if (!href) return content;

  return (
    <Link
      href={href}
      className="rounded-xl focus-visible:ring-[3px] focus-visible:ring-ring/20 focus-visible:outline-none"
      aria-label={`${title}: ${value}`}
    >
      {content}
    </Link>
  );
}
