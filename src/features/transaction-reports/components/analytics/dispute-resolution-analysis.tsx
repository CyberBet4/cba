import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  CircleDot,
  Percent,
  Scale,
} from "lucide-react";

import { InteractiveBarChart } from "@/components/charts/interactive-bar-chart";
import { InteractivePieChart } from "@/components/charts/interactive-pie-chart";
import { PieChartLayout } from "@/components/charts/pie-chart-layout";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SourceLabel } from "@/features/transaction-reports/components/source-label";
import { getSourceConfig } from "@/features/transaction-reports/config/sources";
import type { DisputeResolutionSummary } from "@/features/transaction-reports/lib/analytics";
import type { TransactionSourceId } from "@/features/transaction-reports/types";
import { cn } from "@/lib/utils";

const DISPUTE_CHANNEL: Record<TransactionSourceId, string> = {
  baas: "api",
  "mobile-banking": "mobile",
  pos: "pos",
  "physical-bank": "teller",
};

function percent(value: number, total: number) {
  return total === 0 ? "0%" : `${((value / total) * 100).toFixed(1)}%`;
}

function DisputeMetric({
  id,
  label,
  value,
  support,
  icon: Icon,
  dataValue,
}: {
  id: string;
  label: string;
  value: string;
  support: string;
  icon: typeof Scale;
  dataValue?: number;
}) {
  return (
    <Card data-testid={`dispute-kpi-${id}`} data-value={dataValue}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <p className="text-[10px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
            {label}
          </p>
          <span className="flex size-7 items-center justify-center rounded-md border border-border bg-muted/40 text-muted-foreground">
            <Icon className="size-3.5" aria-hidden="true" />
          </span>
        </div>
        <p className="mt-2 text-xl font-semibold tracking-[-0.02em] tabular-nums text-foreground">
          {value}
        </p>
        <p className="mt-1 text-[10px] text-muted-foreground">{support}</p>
      </CardContent>
    </Card>
  );
}

export function DisputeResolutionAnalysis({
  summary,
  dateFrom,
  dateTo,
}: {
  summary: DisputeResolutionSummary;
  dateFrom: string;
  dateTo: string;
}) {
  const distribution = [
    {
      key: "open",
      label: "Open",
      value: summary.open,
      color: "var(--warning)",
      dot: "bg-warning",
    },
    {
      key: "resolved",
      label: "Resolved",
      value: summary.resolved,
      color: "var(--success)",
      dot: "bg-success",
    },
  ] as const;
  return (
    <section
      aria-labelledby="dispute-resolution-heading"
      className="space-y-3"
      data-testid="dispute-resolution-analysis"
    >
      <div>
        <h2
          id="dispute-resolution-heading"
          className="text-lg font-semibold tracking-[-0.01em] text-foreground"
        >
          Dispute resolution analysis
        </h2>
        <p className="mt-1 text-[12px] text-muted-foreground">
          Illustrative open/resolved dispute status. Status figures follow the
          date and source filters; no resolution workflow is implied.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <DisputeMetric
          id="total"
          label="Total disputes"
          value={summary.total.toLocaleString("en-GB")}
          support="Disputed transactions in the selected period."
          icon={Scale}
          dataValue={summary.total}
        />
        <DisputeMetric
          id="open"
          label="Open disputes"
          value={summary.open.toLocaleString("en-GB")}
          support="Illustrative open status."
          icon={CircleDot}
          dataValue={summary.open}
        />
        <DisputeMetric
          id="resolved"
          label="Resolved disputes"
          value={summary.resolved.toLocaleString("en-GB")}
          support="Illustrative resolved status."
          icon={CheckCircle2}
          dataValue={summary.resolved}
        />
        <DisputeMetric
          id="rate"
          label="Resolution rate"
          value={
            summary.resolutionRate === null
              ? "—"
              : `${summary.resolutionRate.toFixed(1)}%`
          }
          support="Resolved ÷ total disputes."
          icon={Percent}
          dataValue={summary.resolutionRate ?? 0}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card
          data-testid="dispute-status-distribution"
          className="flex h-full min-w-0 flex-col"
        >
          <CardHeader className="pb-3">
            <CardTitle>Dispute status</CardTitle>
            <CardDescription>
              Share of filtered disputes by supported status.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-1 items-center">
            {summary.total === 0 ? (
              <p className="py-8 text-center text-[12px] text-muted-foreground">
                No disputes in the selected period.
              </p>
            ) : (
              <PieChartLayout
                chart={
                  <InteractivePieChart
                    segments={distribution.map((segment) => ({
                      id: segment.key,
                      label: segment.label,
                      value: segment.value,
                      color: segment.color,
                    }))}
                    formatValue={(value) =>
                      `${value.toLocaleString("en-GB")} ${
                        value === 1 ? "dispute" : "disputes"
                      }`
                    }
                    testId="dispute-status-pie"
                    ariaLabel={`${summary.open} open and ${summary.resolved} resolved disputes out of ${summary.total}.`}
                  />
                }
                legend={
                  <ul className="space-y-1">
                    {distribution.map((segment) => (
                      <li
                        key={segment.key}
                        className="flex items-center justify-between gap-3 px-1 text-[11px]"
                      >
                        <span className="flex items-center gap-2 text-muted-foreground">
                          <span
                            aria-hidden="true"
                            className={`size-1.5 rounded-full ${segment.dot}`}
                          />
                          {segment.label}
                        </span>
                        <span className="flex items-center gap-2 tabular-nums text-foreground">
                          <span className="font-medium">
                            {segment.value.toLocaleString("en-GB")}
                          </span>
                          <span className="text-[10px] text-muted-foreground">
                            {percent(segment.value, summary.total)}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                }
              />
            )}
          </CardContent>
        </Card>

        <Card className="min-w-0 lg:col-span-2" data-testid="dispute-channel-breakdown">
          <CardHeader className="pb-3">
            <CardTitle>Disputes by transaction channel</CardTitle>
            <CardDescription>
              Illustrative dispute counts by originating channel.
            </CardDescription>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            <Table className="min-w-[560px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Channel</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="text-right">Open</TableHead>
                  <TableHead className="text-right">Resolved</TableHead>
                  <TableHead className="text-right">Resolution rate</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {summary.byChannel.map((channel) => (
                  <TableRow
                    key={channel.sourceId}
                    data-testid={`dispute-channel-${channel.sourceId}`}
                    data-total={channel.total}
                    data-open={channel.open}
                    data-resolved={channel.resolved}
                  >
                    <TableCell>
                      <Link
                        href={`/reports/disputes?from=${dateFrom}&to=${dateTo}&channel=${DISPUTE_CHANNEL[channel.sourceId]}`}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-foreground hover:text-primary"
                        aria-label={`Open ${getSourceConfig(channel.sourceId).label} dispute report`}
                      >
                        <SourceLabel sourceId={channel.sourceId} badge={false} />
                        <ArrowUpRight
                          className="size-3 text-muted-foreground"
                          aria-hidden="true"
                        />
                      </Link>
                    </TableCell>
                    <TableCell className="text-right text-[11px] tabular-nums">
                      {channel.total.toLocaleString("en-GB")}
                    </TableCell>
                    <TableCell className="text-right text-[11px] tabular-nums">
                      {channel.open.toLocaleString("en-GB")}
                    </TableCell>
                    <TableCell className="text-right text-[11px] tabular-nums">
                      {channel.resolved.toLocaleString("en-GB")}
                    </TableCell>
                    <TableCell className="text-right text-[11px] tabular-nums">
                      {percent(channel.resolved, channel.total)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableCaption>
                Channel links open the related dispute reporting view where
                available. Counts remain illustrative.
              </TableCaption>
            </Table>
          </CardContent>
        </Card>
      </div>

    </section>
  );
}

export function DisputeResolutionTrendCard({
  summary,
  className,
}: {
  summary: DisputeResolutionSummary;
  className?: string;
}) {
  const groups = summary.trend.map((point) => ({
    key: point.date,
    label: point.label,
    values: [
      {
        seriesId: "open",
        value: point.open,
        tooltipLines: [
          `BAAS: ${point.openBySource.baas}`,
          `Mobile Banking: ${point.openBySource["mobile-banking"]}`,
          `POS: ${point.openBySource.pos}`,
          `Physical Bank: ${point.openBySource["physical-bank"]}`,
          `Total Open: ${point.open}`,
        ],
      },
      {
        seriesId: "resolved",
        value: point.resolved,
        tooltipLines: [
          `BAAS: ${point.resolvedBySource.baas}`,
          `Mobile Banking: ${point.resolvedBySource["mobile-banking"]}`,
          `POS: ${point.resolvedBySource.pos}`,
          `Physical Bank: ${point.resolvedBySource["physical-bank"]}`,
          `Total Resolved: ${point.resolved}`,
        ],
      },
    ],
  }));

  return (
    <Card
      className={cn("h-full", className)}
      data-testid="dispute-resolution-trend"
    >
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <CardTitle>Resolution trend</CardTitle>
            <CardDescription>
              Open and resolved disputes by date raised. Hover a bar for the
              channel breakdown.
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="size-2 rounded-[2px] bg-warning"
              />
              Open
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="size-2 rounded-[2px] bg-success"
              />
              Resolved
            </span>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="rounded-lg border border-border bg-surface-sunken/50 px-2 py-3 sm:px-4">
          <InteractiveBarChart
            groups={groups}
            series={[
              { id: "open", label: "Open", color: "var(--warning)" },
              { id: "resolved", label: "Resolved", color: "var(--success)" },
            ]}
            formatValue={(value) =>
              `${value.toLocaleString("en-GB")} ${
                value === 1 ? "dispute" : "disputes"
              }`
            }
            ariaLabel="Open and resolved disputes over time."
            height={320}
            testId="dispute-resolution-bars"
          />
        </div>
      </CardContent>
    </Card>
  );
}
