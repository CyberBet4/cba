import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SourceLabel } from "@/features/transaction-reports/components/source-label";
import { getSourceConfig } from "@/features/transaction-reports/config/sources";
import { formatCurrencyTotals } from "@/features/transaction-reports/lib/format";
import type { SourceMetrics } from "@/features/transaction-reports/lib/analytics";

export function PendingSourcePanels({
  metrics,
}: {
  metrics: SourceMetrics[];
}) {
  const pendingSources = metrics.filter(
    (metric) => getSourceConfig(metric.sourceId).serviceModel === "pending",
  );

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {pendingSources.map((metric) => {
        return (
          <Card
            key={metric.sourceId}
            data-testid={`pending-source-${metric.sourceId}`}
            data-count={metric.count}
            data-value-minor={metric.totals.NGN ?? 0}
          >
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-[13px]">
                  <SourceLabel sourceId={metric.sourceId} badge={false} />
                </CardTitle>
                <Badge variant="outline">Pending discovery</Badge>
              </div>
              <CardDescription>
                Transactions are attributed to this source, but its services,
                fees and revenue model are not confirmed.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-3 gap-3">
                <div>
                  <dt className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                    Transactions
                  </dt>
                  <dd className="mt-1 text-[13px] font-semibold tabular-nums text-foreground">
                    {metric.count.toLocaleString("en-GB")}
                  </dd>
                </div>
                <div>
                  <dt className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                    Value
                  </dt>
                  <dd className="mt-1 text-[11px] font-semibold tabular-nums text-foreground">
                    {formatCurrencyTotals(metric.totals)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                    Successful
                  </dt>
                  <dd className="mt-1 text-[13px] font-semibold tabular-nums text-foreground">
                    {metric.successful.toLocaleString("en-GB")}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 space-y-2">
                <p className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                  Provisional structure
                </p>
                <div className="rounded-md border border-dashed border-border bg-surface-sunken px-3 py-2.5">
                  <p className="text-[11px] font-medium text-foreground">
                    Activity categories
                  </p>
                  <p className="mt-0.5 text-[10px] leading-4 text-muted-foreground">
                    Not yet confirmed. Service rows will be added from product
                    discovery, using the same analytics structure as Mobile
                    Banking.
                  </p>
                </div>
                <div className="rounded-md border border-dashed border-border bg-surface-sunken px-3 py-2.5">
                  <p className="text-[11px] font-medium text-foreground">
                    Financial metrics
                  </p>
                  <p className="mt-0.5 text-[10px] leading-4 text-muted-foreground">
                    Revenue, fees, provider costs and margin are unavailable
                    until the commercial model is confirmed. Nothing is
                    estimated.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
