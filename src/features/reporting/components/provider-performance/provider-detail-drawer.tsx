"use client";

import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { InteractiveBarChart } from "@/components/charts/interactive-bar-chart";
import { InteractivePieChart } from "@/components/charts/interactive-pie-chart";
import { PieChartLayout } from "@/components/charts/pie-chart-layout";
import {
  PROVIDER_CATEGORY_LABELS,
  PROVIDER_CATEGORY_METRIC_LABELS,
  PROVIDER_FAILURE_REASON_COLORS,
} from "@/features/reporting/config/providers";
import { ProviderHealthBadge } from "@/features/reporting/components/provider-performance/provider-health-badge";
import { RateValue } from "@/features/reporting/components/provider-performance/rate-value";
import {
  computeProviderFailureReasons,
  computeProviderPerformanceHistory,
  computeProviderServiceBreakdown,
  formatProviderCount,
  formatProviderLastActivity,
  formatProviderResponseTime,
  type ProviderPerformanceRow,
} from "@/features/reporting/lib/provider-performance";
import {
  evaluateProviderRate,
  rateTooltipTone,
} from "@/features/reporting/lib/provider-rates";
import { formatDateTime } from "@/features/reporting/lib/format";
import {
  Field,
  SectionCard,
  SideDrawer,
} from "@/features/customer-details/components/shared";

export function ProviderDetailDrawer({
  row,
  periodLabel,
  fromMs,
  toMs,
  onClose,
}: {
  row: ProviderPerformanceRow;
  periodLabel: string;
  fromMs: number;
  toMs: number;
  onClose: () => void;
}) {
  const { provider, metrics, health, logs } = row;
  const hasData = metrics.totalRequests > 0;
  const services = computeProviderServiceBreakdown(row);
  const failureReasons = computeProviderFailureReasons(logs);
  const failureOccurrences = logs.filter((log) => log.outcome === "failed");
  const history = computeProviderPerformanceHistory(row, fromMs, toMs);
  const metricLabels = PROVIDER_CATEGORY_METRIC_LABELS[provider.category];
  const categoryLabel = PROVIDER_CATEGORY_LABELS[provider.category];

  return (
    <SideDrawer
      title={provider.name}
      description={`${categoryLabel} · ${periodLabel}`}
      onClose={onClose}
      testId="provider-detail-drawer"
    >
      <div className="space-y-4">
        <SectionCard title="Provider overview" testId="provider-detail-overview">
          <dl className="grid gap-3 sm:grid-cols-2">
            <Field label="Service category">
              <span data-testid="provider-detail-category">{categoryLabel}</span>
            </Field>
            <Field label="Health status">
              <span data-testid="provider-detail-health">
                <ProviderHealthBadge status={health} />
              </span>
            </Field>
            <Field label="Success rate">
              <RateValue
                value={metrics.successRatePct}
                kind="success"
                testId="provider-detail-success-rate"
              />
            </Field>
            <Field label="Total requests">
              <span className="tabular-nums" data-testid="provider-detail-total-requests">
                {formatProviderCount(metrics.totalRequests, !hasData)}
              </span>
            </Field>
            <Field label="Successful">
              <span className="tabular-nums" data-testid="provider-detail-successful">
                {formatProviderCount(metrics.successful, !hasData)}
              </span>
            </Field>
            <Field label="Failed">
              <span className="tabular-nums" data-testid="provider-detail-failed">
                {formatProviderCount(metrics.failed, !hasData)}
              </span>
            </Field>
            <Field label="Avg. response time">
              <span className="tabular-nums" data-testid="provider-detail-response-time">
                {formatProviderResponseTime(metrics.avgResponseTimeMs)}
              </span>
            </Field>
            <Field label="Last activity">
              <span data-testid="provider-detail-last-activity">
                {formatProviderLastActivity(metrics.lastActivityAt)}
              </span>
            </Field>
          </dl>
        </SectionCard>

        {metricLabels ? (
          <SectionCard
            title="Category metrics"
            testId="provider-category-metrics"
          >
            <dl className="grid gap-3 sm:grid-cols-2">
              {metricLabels.total ? (
                <Field label={metricLabels.total}>
                  <span className="tabular-nums">
                    {formatProviderCount(metrics.totalRequests, !hasData)}
                  </span>
                </Field>
              ) : null}
              {metricLabels.successful ? (
                <Field label={metricLabels.successful}>
                  <span className="tabular-nums">
                    {formatProviderCount(metrics.successful, !hasData)}
                  </span>
                </Field>
              ) : null}
              {metricLabels.failed ? (
                <Field label={metricLabels.failed}>
                  <span className="tabular-nums">
                    {formatProviderCount(metrics.failed, !hasData)}
                  </span>
                </Field>
              ) : null}
              {metricLabels.pending ? (
                <Field label={metricLabels.pending}>
                  <span className="tabular-nums">
                    {formatProviderCount(metrics.pending, !hasData)}
                  </span>
                </Field>
              ) : null}
              {metricLabels.rate ? (
                <Field label={metricLabels.rate}>
                  <RateValue
                    value={
                      provider.category === "card-collection"
                        ? metrics.failureRatePct
                        : metrics.successRatePct
                    }
                    kind={
                      provider.category === "card-collection"
                        ? "failure"
                        : "success"
                    }
                    testId="provider-category-rate"
                  />
                </Field>
              ) : null}
              {metricLabels.time ? (
                <Field label={metricLabels.time}>
                  <span className="tabular-nums">
                    {formatProviderResponseTime(metrics.avgResponseTimeMs)}
                  </span>
                </Field>
              ) : null}
            </dl>
          </SectionCard>
        ) : null}

        <SectionCard title="Service breakdown" testId="provider-service-breakdown">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-[10px]">
              <thead>
                <tr className="border-b border-border text-[9px] tracking-[0.05em] text-muted-foreground uppercase">
                  <th className="py-2 pr-2 font-medium">Service</th>
                  <th className="py-2 pr-2 text-right font-medium">Total</th>
                  <th className="py-2 pr-2 text-right font-medium">
                    Successful
                  </th>
                  <th className="py-2 pr-2 text-right font-medium">Failed</th>
                  <th className="py-2 pr-2 text-right font-medium">Pending</th>
                  <th className="py-2 pr-2 text-right font-medium">
                    Success rate
                  </th>
                  <th className="py-2 text-right font-medium">
                    Avg. response time
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {services.map((service) => {
                  const serviceHasData = service.metrics.totalRequests > 0;
                  const slug = service.service
                    .toLowerCase()
                    .replaceAll(/[^a-z0-9]+/g, "-");
                  return (
                    <tr
                      key={service.service}
                      data-testid={`provider-service-row-${slug}`}
                    >
                      <td className="py-2 pr-2 align-top font-medium text-foreground">
                        {service.service}
                      </td>
                      <td className="py-2 pr-2 text-right align-top tabular-nums text-muted-foreground">
                        {formatProviderCount(
                          service.metrics.totalRequests,
                          !serviceHasData,
                        )}
                      </td>
                      <td className="py-2 pr-2 text-right align-top tabular-nums text-muted-foreground">
                        {formatProviderCount(
                          service.metrics.successful,
                          !serviceHasData,
                        )}
                      </td>
                      <td className="py-2 pr-2 text-right align-top tabular-nums text-muted-foreground">
                        {formatProviderCount(
                          service.metrics.failed,
                          !serviceHasData,
                        )}
                      </td>
                      <td className="py-2 pr-2 text-right align-top tabular-nums text-muted-foreground">
                        {formatProviderCount(
                          service.metrics.pending,
                          !serviceHasData,
                        )}
                      </td>
                      <td className="py-2 pr-2 text-right align-top">
                        <RateValue
                          value={service.metrics.successRatePct}
                          kind="success"
                          testId={`provider-service-success-rate-${slug}`}
                        />
                      </td>
                      <td className="py-2 text-right align-top tabular-nums text-muted-foreground">
                        {formatProviderResponseTime(
                          service.metrics.avgResponseTimeMs,
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </SectionCard>

        <SectionCard title="Failure analysis" testId="provider-failure-analysis">
          <dl className="grid grid-cols-2 gap-3">
            <Field label="Failure count">
              <span className="tabular-nums" data-testid="provider-detail-failure-count">
                {formatProviderCount(metrics.failed, !hasData)}
              </span>
            </Field>
            <Field label="Failure rate">
              <RateValue
                value={metrics.failureRatePct}
                kind="failure"
                testId="provider-detail-failure-rate"
              />
            </Field>
          </dl>

          {metrics.failed === 0 ? (
            <p className="mt-4 rounded-lg border border-dashed border-border bg-surface-sunken px-3 py-4 text-center text-[10px] text-muted-foreground">
              {hasData ? "No failures in this period." : "No data in this period."}
            </p>
          ) : (
            <>
            <div className="mt-4" data-testid="provider-failure-distribution">
              <PieChartLayout
                chart={
                  <InteractivePieChart
                    segments={failureReasons.map((item, index) => ({
                      id: item.reason,
                      label: item.reason,
                      value: item.count,
                      color:
                        PROVIDER_FAILURE_REASON_COLORS[
                          index % PROVIDER_FAILURE_REASON_COLORS.length
                        ],
                    }))}
                    formatValue={(value) =>
                      `${value.toLocaleString("en-GB")} failure${
                        value === 1 ? "" : "s"
                      }`
                    }
                    testId="provider-failure-reasons-pie"
                    ariaLabel={`Failure reasons: ${failureReasons
                      .map(
                        (item) =>
                          `${item.reason} ${item.count} (${item.sharePct.toFixed(1)}%)`,
                      )
                      .join(", ")}`}
                  />
                }
                legend={
                  <ul className="space-y-1.5">
                    {failureReasons.map((item, index) => (
                      <li
                        key={item.reason}
                        className="flex items-center justify-between gap-3 text-[10px]"
                      >
                        <span className="flex min-w-0 items-center gap-2 text-muted-foreground">
                          <span
                            className="size-1.5 shrink-0 rounded-full"
                            style={{
                              backgroundColor:
                                PROVIDER_FAILURE_REASON_COLORS[
                                  index % PROVIDER_FAILURE_REASON_COLORS.length
                                ],
                            }}
                            aria-hidden="true"
                          />
                          <span className="truncate">{item.reason}</span>
                        </span>
                        <span className="shrink-0 tabular-nums text-foreground">
                          {item.count.toLocaleString("en-GB")} ·{" "}
                          {item.sharePct.toFixed(1)}%
                        </span>
                      </li>
                    ))}
                  </ul>
                }
              />
            </div>

            <div className="mt-4" data-testid="provider-failure-occurrences-section">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[10px] font-medium text-foreground">
                  Failure occurrences
                </p>
                <Badge variant="outline" data-testid="provider-failure-occurrences-count">
                  {failureOccurrences.length}
                </Badge>
              </div>
              {failureOccurrences.length === 0 ? (
                <p
                  className="mt-2 rounded-md border border-dashed border-border bg-surface-sunken px-3 py-4 text-center text-[10px] text-muted-foreground"
                  data-testid="provider-failure-occurrences-empty"
                >
                  No failure occurrences recorded.
                </p>
              ) : (
                <div className="mt-2 max-h-56 overflow-auto rounded-md border border-border">
                  <Table
                    className="min-w-[520px] [&_td]:px-2 [&_th]:px-2"
                    data-testid="provider-failure-occurrences"
                  >
                    <TableHeader className="sticky top-0 z-10 bg-muted">
                      <TableRow>
                        <TableHead>Service</TableHead>
                        <TableHead>Failure reason</TableHead>
                        <TableHead>Timestamp</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {failureOccurrences.map((occurrence) => (
                        <TableRow
                          key={occurrence.id}
                          data-testid="provider-failure-occurrence-row"
                        >
                          <TableCell className="text-[10px] font-medium">
                            {occurrence.service}
                          </TableCell>
                          <TableCell className="text-[10px] text-muted-foreground">
                            {occurrence.failureReason ?? "Unspecified failure"}
                          </TableCell>
                          <TableCell className="text-[10px] whitespace-nowrap tabular-nums text-muted-foreground">
                            {formatDateTime(occurrence.requestedAt)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
            </>
          )}
        </SectionCard>

        <SectionCard title="Performance history" testId="provider-performance-history">
          <div className="grid gap-4 lg:grid-cols-2">
            <div>
              <p className="text-[10px] font-medium text-foreground">
                Requests by interval
              </p>
              <InteractiveBarChart
                groups={history.map((bucket) => ({
                  key: bucket.key,
                  label: bucket.label,
                  values: [
                    {
                      seriesId: "requests",
                      value: bucket.totalRequests,
                      tooltipLines: [
                        `${bucket.totalRequests.toLocaleString("en-GB")} requests`,
                        `${bucket.failed.toLocaleString("en-GB")} failed`,
                      ],
                    },
                  ],
                }))}
                series={[
                  { id: "requests", label: "Requests", color: "var(--foreground)" },
                ]}
                formatValue={(value) =>
                  `${value.toLocaleString("en-GB")} requests`
                }
                ariaLabel={`Requests by interval for ${provider.name}`}
                height={150}
                testId="provider-history-requests"
                emptyMessage="No requests in this period."
              />
            </div>
            <div>
              <p className="text-[10px] font-medium text-foreground">
                Success rate by interval
              </p>
              <InteractiveBarChart
                groups={history.map((bucket) => {
                  const evaluation = evaluateProviderRate(
                    bucket.successRatePct,
                    "success",
                  );
                  return {
                    key: bucket.key,
                    label: bucket.label,
                    values: [
                      {
                        seriesId: "successRate",
                        value: bucket.successRatePct ?? 0,
                        color: evaluation.color,
                        tooltipItems: [
                          {
                            text:
                              bucket.successRatePct === null
                                ? "No requests in interval"
                                : `${bucket.successRatePct.toFixed(1)}% success rate`,
                            tone: rateTooltipTone(evaluation.tone),
                          },
                        ],
                      },
                    ],
                  };
                })}
                series={[
                  {
                    id: "successRate",
                    label: "Success rate",
                    color: "var(--success)",
                  },
                ]}
                formatValue={(value) => `${value.toFixed(1)}%`}
                formatAxis={(value) => `${Math.round(value)}%`}
                ariaLabel={`Success rate by interval for ${provider.name}`}
                height={150}
                testId="provider-history-success-rate"
                emptyMessage="No requests in this period."
              />
            </div>
          </div>
        </SectionCard>
      </div>
    </SideDrawer>
  );
}
