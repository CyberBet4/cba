import { BadgeCheck, Layers3, Scale, WalletCards } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { formatCurrencyTotals } from "@/features/transaction-reports/lib/format";
import type { ReportOverview } from "@/features/transaction-reports/lib/analytics";
import { cn } from "@/lib/utils";

function OverviewMetric({
  id,
  label,
  value,
  support,
  icon: Icon,
  dataValue,
  tone = "default",
  compact = false,
}: {
  id: string;
  label: string;
  value: string;
  support: string;
  icon: LucideIcon;
  dataValue?: number;
  tone?: "default" | "accent";
  compact?: boolean;
}) {
  return (
    <Card
      data-testid={`metric-${id}`}
      data-value={dataValue}
      className={cn(
        "overflow-hidden",
        tone === "accent" && "border-primary/30 bg-primary/[0.03]",
      )}
    >
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <p className="text-[10px] font-medium tracking-[0.08em] text-muted-foreground uppercase">
            {label}
          </p>
          <span
            className={cn(
              "flex size-8 items-center justify-center rounded-md border border-border bg-muted/40 text-muted-foreground",
              tone === "accent" && "border-primary/30 bg-primary/10 text-foreground",
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
          </span>
        </div>
        <p
          className={cn(
            "mt-3 font-semibold tracking-[-0.03em] tabular-nums text-foreground",
            compact
              ? "text-[20px] leading-7 sm:text-[23px]"
              : "text-2xl sm:text-[28px]",
          )}
        >
          {value}
        </p>
        <p className="mt-1.5 text-[11px] leading-4 text-muted-foreground">
          {support}
        </p>
      </CardContent>
    </Card>
  );
}

export function TransactionOverview({
  overview,
}: {
  overview: ReportOverview;
}) {
  return (
    <section
      data-testid="transaction-overview"
      aria-labelledby="overview-heading"
      className="space-y-3"
    >
      <div>
        <h2
          id="overview-heading"
          className="text-lg font-semibold tracking-[-0.01em] text-foreground"
        >
          Overview
        </h2>
        <p className="mt-1 text-[12px] text-muted-foreground">
          Overall activity for the applied reporting filters.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <OverviewMetric
          id="total"
          label="Total Transactions"
          value={overview.total.toLocaleString("en-GB")}
          support="All recorded transactions in the selected period."
          icon={Layers3}
          dataValue={overview.total}
        />
        <OverviewMetric
          id="successful"
          label="Successful Transactions"
          value={overview.successful.toLocaleString("en-GB")}
          support="Successful status in the selected period."
          icon={BadgeCheck}
          dataValue={overview.successful}
        />
        <OverviewMetric
          id="value"
          label="Total Transaction Value"
          value={formatCurrencyTotals(overview.totals)}
          support="Original currency; not revenue or profit."
          icon={WalletCards}
          tone="accent"
          compact
        />
        <OverviewMetric
          id="disputes"
          label="Disputed Transactions"
          value={overview.disputed.toLocaleString("en-GB")}
          support="Illustrative dispute markers on filtered transactions."
          icon={Scale}
          dataValue={overview.disputed}
        />
      </div>

      <p className="text-[10px] text-muted-foreground">
        Dispute counts use illustrative fixtures. No dispute status, resolution
        process or operational action is modelled.
      </p>
    </section>
  );
}
