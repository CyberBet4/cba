import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { AccountSummary } from "@/features/reporting/lib/analytics";
import { formatCurrencyTotals } from "@/features/reporting/lib/format";
import { SourceLabel } from "@/features/transaction-reports/components/source-label";
import { SuccessRateBar } from "@/features/transaction-reports/components/success-rate-bar";
import type { SourceMetrics } from "@/features/transaction-reports/lib/analytics";

function WidgetHeader({
  title,
  description,
  href,
}: {
  title: string;
  description: string;
  href?: string;
}) {
  return (
    <CardHeader className="pb-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        {href ? (
          <Link
            href={href}
            className="inline-flex shrink-0 items-center gap-1 text-[10px] font-medium text-muted-foreground hover:text-foreground"
          >
            View report
            <ArrowRight className="size-3" aria-hidden="true" />
          </Link>
        ) : null}
      </div>
    </CardHeader>
  );
}

function MetricBlock({
  label,
  value,
  support,
}: {
  label: string;
  value: string;
  support: string;
}) {
  return (
    <div>
      <p className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
        {label}
      </p>
      <p className="mt-1 text-base font-semibold tracking-[-0.02em] tabular-nums text-foreground">
        {value}
      </p>
      <p className="mt-0.5 text-[9px] text-muted-foreground">{support}</p>
    </div>
  );
}

export function DashboardChannelPerformance({
  channels,
  hrefForSource,
  reportHref,
}: {
  channels: SourceMetrics[];
  hrefForSource: (sourceId: SourceMetrics["sourceId"]) => string;
  reportHref: string;
}) {
  return (
    <Card className="flex h-full flex-col" data-testid="dashboard-channels">
      <WidgetHeader
        title="Channel performance"
        description="Success rate and processed value by established channel."
        href={reportHref}
      />
      <CardContent className="flex flex-1 flex-col justify-between">
        <ul className="divide-y divide-border/70">
          {channels.map((channel) => {
            const successRate =
              channel.count === 0 ? 0 : channel.successful / channel.count;
            return (
              <li key={channel.sourceId}>
                <Link
                  href={hrefForSource(channel.sourceId)}
                  data-testid={`dashboard-channel-${channel.sourceId}`}
                  className="block rounded-md px-1 py-2.5 transition-colors hover:bg-muted/40 focus-visible:ring-[2px] focus-visible:ring-ring/20 focus-visible:outline-none"
                >
                  <div className="flex items-center justify-between gap-3">
                    <SourceLabel sourceId={channel.sourceId} badge={false} />
                    <span className="text-[11px] font-medium tabular-nums text-foreground">
                      {(successRate * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-3">
                    <SuccessRateBar
                      rate={successRate * 100}
                      testId={`dashboard-channel-success-${channel.sourceId}`}
                      className="flex-1"
                    />
                    <span className="text-[10px] tabular-nums text-muted-foreground">
                      {channel.count.toLocaleString("en-GB")} txn
                    </span>
                  </div>
                  <p className="mt-1 text-[9px] tabular-nums text-muted-foreground">
                    {formatCurrencyTotals(channel.totals)} processed
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}

export function DashboardAccountOverview({
  accounts,
  href,
}: {
  accounts: AccountSummary;
  href: string;
}) {
  return (
    <Card className="flex h-full flex-col" data-testid="dashboard-accounts">
      <WidgetHeader
        title="Account overview"
        description="Current account inventory snapshot."
        href={href}
      />
      <CardContent className="flex flex-1 flex-col justify-between">
        <div>
          <p className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
            Total accounts
          </p>
          <p className="mt-1 text-2xl font-semibold tracking-[-0.03em] tabular-nums text-foreground">
            {accounts.total.toLocaleString("en-GB")}
          </p>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-border pt-4">
          <MetricBlock
            label="Active"
            value={accounts.active.toLocaleString("en-GB")}
            support="Current snapshot"
          />
          <MetricBlock
            label="Inactive"
            value={accounts.inactive.toLocaleString("en-GB")}
            support="Current snapshot"
          />
        </div>
      </CardContent>
    </Card>
  );
}

export function DashboardDisputeResolution({
  total,
  open,
  resolved,
  resolutionRate,
  href,
}: {
  total: number;
  open: number;
  resolved: number;
  resolutionRate: number;
  href: string;
}) {
  return (
    <Card className="flex h-full flex-col" data-testid="dashboard-disputes">
      <WidgetHeader
        title="Dispute resolution"
        description="Current dispute status for the selected period."
        href={href}
      />
      <CardContent className="flex flex-1 flex-col justify-between">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
              Total disputes
            </p>
            <p className="mt-1 text-2xl font-semibold tracking-[-0.03em] tabular-nums text-foreground">
              {total.toLocaleString("en-GB")}
            </p>
          </div>
          {open > 0 ? (
            <Badge variant="warning">Needs attention</Badge>
          ) : (
            <Badge variant="success">No open disputes</Badge>
          )}
        </div>
        <div className="mt-5 grid grid-cols-3 gap-3 border-t border-border pt-4">
          <MetricBlock
            label="Open"
            value={open.toLocaleString("en-GB")}
            support="Requires attention"
          />
          <MetricBlock
            label="Resolved"
            value={resolved.toLocaleString("en-GB")}
            support="Closed disputes"
          />
          <MetricBlock
            label="Resolution rate"
            value={`${resolutionRate.toFixed(1)}%`}
            support="Resolved ÷ total"
          />
        </div>
      </CardContent>
    </Card>
  );
}
