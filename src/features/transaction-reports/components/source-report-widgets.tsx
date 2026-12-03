import Link from "next/link";
import { ArrowUpRight, Scale } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { SourceLabel } from "@/features/transaction-reports/components/source-label";
import { formatCurrencyTotals } from "@/features/transaction-reports/lib/format";
import type { SourceMetrics } from "@/features/transaction-reports/lib/analytics";
import { cn } from "@/lib/utils";

function sourceHref(
  sourceId: SourceMetrics["sourceId"],
  dateFrom: string,
  dateTo: string,
) {
  const params = new URLSearchParams();
  if (dateFrom) params.set("from", dateFrom);
  if (dateTo) params.set("to", dateTo);
  const query = params.toString();
  return `/reports/transactions/${sourceId}${query ? `?${query}` : ""}`;
}

function StatusCell({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: string;
}) {
  return (
    <div>
      <p className="flex items-center gap-1.5 text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
        <span aria-hidden="true" className={cn("size-1.5 rounded-full", tone)} />
        {label}
      </p>
      <p className="mt-1 text-[15px] font-semibold tabular-nums text-foreground">
        {value.toLocaleString("en-GB")}
      </p>
    </div>
  );
}

export function SourceReportWidgets({
  metrics,
  dateFrom,
  dateTo,
}: {
  metrics: SourceMetrics[];
  dateFrom: string;
  dateTo: string;
}) {
  return (
    <section
      aria-labelledby="channel-performance-heading"
      className="space-y-3"
    >
      <div>
        <h2
          id="channel-performance-heading"
          className="text-lg font-semibold tracking-[-0.01em] text-foreground"
        >
          Channel performance
        </h2>
        <p className="mt-1 text-[12px] text-muted-foreground">
          Transaction, status and dispute measures grouped by originating
          channel.
        </p>
      </div>

      <div
        className="grid gap-3 lg:grid-cols-2"
        data-testid="source-widgets"
      >
        {metrics.map((metric) => (
          <Link
            key={metric.sourceId}
            href={sourceHref(metric.sourceId, dateFrom, dateTo)}
            data-testid={`source-widget-${metric.sourceId}`}
            data-count={metric.count}
            data-successful={metric.successful}
            data-pending={metric.pending}
            data-failed={metric.failed}
            data-value-minor={metric.totals.NGN ?? 0}
            data-disputed={metric.disputed}
            data-disputed-minor={metric.disputedTotals.NGN ?? 0}
            className="group rounded-xl focus-visible:ring-[3px] focus-visible:ring-ring/20 focus-visible:outline-none"
            aria-label={`Open ${metric.sourceId} transaction report`}
          >
            <Card className="h-full transition-colors group-hover:border-primary/40 group-hover:bg-muted/20">
              <CardContent className="p-5">
                <div className="flex items-center justify-between gap-2">
                  <SourceLabel sourceId={metric.sourceId} />
                  <span className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground group-hover:text-foreground">
                    Open report
                    <ArrowUpRight className="size-3.5" aria-hidden="true" />
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                      Volume
                    </p>
                    <p className="mt-1 text-2xl font-semibold tracking-[-0.02em] tabular-nums text-foreground">
                      {metric.count.toLocaleString("en-GB")}
                    </p>
                  </div>
                  <div>
                    <p className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                      Value
                    </p>
                    <p className="mt-1 text-[12px] font-semibold tabular-nums text-foreground">
                      {formatCurrencyTotals(metric.totals)}
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-3 border-t border-border pt-3">
                  <StatusCell
                    label="Successful"
                    value={metric.successful}
                    tone="bg-success"
                  />
                  <StatusCell
                    label="Pending"
                    value={metric.pending}
                    tone="bg-warning"
                  />
                  <StatusCell
                    label="Failed"
                    value={metric.failed}
                    tone="bg-destructive"
                  />
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-surface-sunken px-3 py-2">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-medium text-muted-foreground">
                    <Scale className="size-3.5" aria-hidden="true" />
                    Disputed transactions
                  </span>
                  <span className="flex items-center gap-2 text-[11px] tabular-nums">
                    <span className="font-semibold text-foreground">
                      {metric.disputed.toLocaleString("en-GB")}
                    </span>
                    <span className="text-muted-foreground">
                      {formatCurrencyTotals(metric.disputedTotals)}
                    </span>
                  </span>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </section>
  );
}
