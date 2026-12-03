import Link from "next/link";
import { ArrowUpRight, TriangleAlert } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SourceLabel } from "@/features/transaction-reports/components/source-label";
import type { SourceMetrics } from "@/features/transaction-reports/lib/analytics";

function failureRate(metric: SourceMetrics) {
  const eligible = metric.successful + metric.failed;
  return eligible === 0 ? null : (metric.failed / eligible) * 100;
}

export function FailureSummary({
  metrics,
  dateFrom,
  dateTo,
}: {
  metrics: SourceMetrics[];
  dateFrom: string;
  dateTo: string;
}) {
  const totalFailed = metrics.reduce(
    (sum, metric) => sum + metric.failed,
    0,
  );
  const totalEligible = metrics.reduce(
    (sum, metric) => sum + metric.successful + metric.failed,
    0,
  );
  const overallRate =
    totalEligible === 0 ? null : (totalFailed / totalEligible) * 100;
  const ranked = metrics
    .map((metric) => ({ metric, rate: failureRate(metric) }))
    .filter(
      (entry): entry is { metric: SourceMetrics; rate: number } =>
        entry.rate !== null && entry.metric.count > 0,
    )
    .sort((left, right) => right.rate - left.rate);
  const highest = ranked[0] ?? null;
  const maxRate = Math.max(...ranked.map((entry) => entry.rate), 1);

  return (
    <Card data-testid="overview-failure-summary" data-failed={totalFailed}>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <TriangleAlert
              className="size-4 text-destructive"
              aria-hidden="true"
            />
            <CardTitle>Failure summary</CardTitle>
          </div>
          <span className="text-[10px] text-muted-foreground">
            All configured sources share one normalised status model
          </span>
        </div>
        <CardDescription>
          Failed outcomes by source. Failure rate = failed ÷ finalised
          transactions, so pending is excluded. Open a source for its failure
          analysis.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-5 lg:grid-cols-[16rem_minmax(0,1fr)]">
          <div className="space-y-4">
            <div>
              <p className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                Total failed transactions
              </p>
              <p className="mt-1 text-xl font-semibold tracking-[-0.02em] tabular-nums text-foreground">
                {totalFailed.toLocaleString("en-GB")}
              </p>
            </div>
            <div>
              <p className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                Overall failure rate
              </p>
              <p
                className="mt-1 text-lg font-semibold tracking-[-0.02em] tabular-nums text-foreground"
                data-testid="overview-failure-rate"
                data-value={overallRate?.toFixed(4) ?? ""}
              >
                {overallRate === null ? "—" : `${overallRate.toFixed(1)}%`}
              </p>
              <p className="mt-0.5 text-[10px] text-muted-foreground">
                {overallRate === null
                  ? "No finalised transactions in this period."
                  : `${totalEligible.toLocaleString(
                      "en-GB",
                    )} finalised transactions`}
              </p>
            </div>
            <div>
              <p className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                Highest failure rate
              </p>
              <p
                className="mt-1 flex items-center gap-1.5 text-[11px] font-medium text-foreground"
                data-testid="overview-highest-failure-source"
                data-source={highest?.metric.sourceId}
                data-rate={highest?.rate.toFixed(4)}
              >
                {highest ? (
                  <>
                    <SourceLabel sourceId={highest.metric.sourceId} badge={false} />
                    <span className="tabular-nums text-destructive">
                      {highest.rate.toFixed(1)}%
                    </span>
                  </>
                ) : (
                  "No comparable source"
                )}
              </p>
            </div>
          </div>

          <ul className="space-y-2">
            {metrics.map((metric) => {
              const rate = failureRate(metric);
              return (
                <li key={metric.sourceId}>
                  <Link
                    href={`/reports/transactions/${metric.sourceId}?from=${dateFrom}&to=${dateTo}#failure-analysis`}
                    data-testid={`failure-summary-source-${metric.sourceId}`}
                    className="group block rounded-md px-1 py-1 transition-colors hover:bg-muted/40 focus-visible:ring-[2px] focus-visible:ring-ring/20 focus-visible:outline-none"
                  >
                    <span className="flex items-center justify-between gap-3 text-[10px]">
                      <span className="flex items-center gap-2">
                        <SourceLabel sourceId={metric.sourceId} badge={false} />
                        <span className="text-muted-foreground">
                          {metric.failed.toLocaleString("en-GB")} failed
                        </span>
                      </span>
                      <span className="flex items-center gap-1.5 tabular-nums text-foreground">
                        {rate === null ? "—" : `${rate.toFixed(1)}%`}
                        <ArrowUpRight
                          className="size-3 text-muted-foreground"
                          aria-hidden="true"
                        />
                      </span>
                    </span>
                    <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-muted">
                      <span
                        aria-hidden="true"
                        className="block h-full rounded-full bg-destructive/70"
                        style={{
                          width:
                            rate === null
                              ? "0%"
                              : `${Math.max(2, (rate / maxRate) * 100)}%`,
                        }}
                      />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
