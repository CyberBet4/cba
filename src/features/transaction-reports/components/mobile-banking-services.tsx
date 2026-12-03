import { Smartphone } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { SuccessRateBar } from "@/features/transaction-reports/components/success-rate-bar";
import { formatCurrencyTotals, formatPercent } from "@/features/transaction-reports/lib/format";
import type {
  FinancialMetric,
  MobileServiceMetrics,
} from "@/features/transaction-reports/lib/analytics";
import type { TransactionServiceId } from "@/features/transaction-reports/types";
import { cn } from "@/lib/utils";

function currencyCell(metric: FinancialMetric) {
  if (metric.count === 0) {
    return (
      <span
        className="text-muted-foreground"
        title="No confirmed value for this service in the filtered data."
      >
        —
      </span>
    );
  }

  return (
    <span className="whitespace-nowrap tabular-nums text-foreground">
      {formatCurrencyTotals(metric.totals, { includeZero: true })}
    </span>
  );
}

export function MobileBankingServicesCard({
  metrics,
  selectedService = "all",
  onSelectService,
}: {
  metrics: MobileServiceMetrics[];
  selectedService?: "all" | TransactionServiceId;
  onSelectService?: (serviceId: TransactionServiceId) => void;
}) {
  const total = metrics.reduce(
    (accumulator, metric) => ({
      count: accumulator.count + metric.count,
      successful: accumulator.successful + metric.successful,
      failed: accumulator.failed + metric.failed,
    }),
    { count: 0, successful: 0, failed: 0 },
  );

  return (
    <Card data-testid="mobile-banking-services">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Smartphone
              className="size-4 text-muted-foreground"
              aria-hidden="true"
            />
            <CardTitle>Mobile Banking services</CardTitle>
          </div>
          <Badge variant="outline">Confirmed service categories</Badge>
        </div>
        <CardDescription>
          Services exclusive to Mobile Banking. Transaction value, revenue,
          fees, direct cost and gross profit are separate measures.
        </CardDescription>
      </CardHeader>
      <CardContent className="px-0 pb-0">
        <Table
          className={onSelectService ? "min-w-[1040px]" : "min-w-[980px]"}
        >
          <TableHeader>
            <TableRow>
              <TableHead>Service</TableHead>
              <TableHead className="text-right">Transactions</TableHead>
              <TableHead className="text-right">Value</TableHead>
              <TableHead className="text-right">Success rate</TableHead>
              <TableHead className="text-right">Revenue</TableHead>
              <TableHead className="text-right">Commissions</TableHead>
              <TableHead className="text-right">Fees</TableHead>
              <TableHead className="text-right">Direct cost</TableHead>
              <TableHead className="text-right">Gross profit</TableHead>
              {onSelectService ? (
                <TableHead className="text-right">
                  <span className="sr-only">Transactions</span>
                </TableHead>
              ) : null}
            </TableRow>
          </TableHeader>
          <TableBody>
            {metrics.map((metric) => (
              <TableRow
                key={metric.serviceId}
                data-testid={`mobile-service-${metric.serviceId}`}
                data-service={metric.serviceId}
                data-count={metric.count}
                data-successful={metric.successful}
                data-failed={metric.failed}
                data-success-rate={metric.successRate.toFixed(4)}
                data-revenue-minor={
                  metric.financials.revenue.count > 0
                    ? (metric.financials.revenue.totals.NGN ?? 0)
                    : undefined
                }
                data-fees-minor={
                  metric.financials.fees.count > 0
                    ? (metric.financials.fees.totals.NGN ?? 0)
                    : undefined
                }
                data-cost-minor={
                  metric.financials.providerCosts.count > 0
                    ? (metric.financials.providerCosts.totals.NGN ?? 0)
                    : undefined
                }
                data-gross-profit-minor={
                  metric.financials.grossProfit.count > 0
                    ? (metric.financials.grossProfit.totals.NGN ?? 0)
                    : undefined
                }
                className={cn(
                  selectedService === metric.serviceId && "bg-muted/40",
                )}
              >
                <TableCell className="text-[11px] font-medium whitespace-nowrap">
                  {metric.label}
                </TableCell>
                <TableCell className="text-right text-[11px] tabular-nums">
                  {metric.count.toLocaleString("en-GB")}
                </TableCell>
                <TableCell className="text-right text-[10px]">
                  {formatCurrencyTotals(metric.totals, { includeZero: true })}
                </TableCell>
                <TableCell className="text-right text-[11px] tabular-nums">
                  <span className="inline-flex items-center justify-end gap-1.5">
                    <span className="font-medium text-foreground">
                      {formatPercent(metric.successful, metric.count)}
                    </span>
                    <SuccessRateBar
                      rate={metric.successRate * 100}
                      testId={`mobile-service-success-bar-${metric.serviceId}`}
                      className="w-10"
                    />
                  </span>
                </TableCell>
                <TableCell className="text-right text-[10px]">
                  {currencyCell(metric.financials.revenue)}
                </TableCell>
                <TableCell className="text-right text-[10px]">
                  {currencyCell(metric.financials.commissions)}
                </TableCell>
                <TableCell className="text-right text-[10px]">
                  {currencyCell(metric.financials.fees)}
                </TableCell>
                <TableCell className="text-right text-[10px]">
                  {currencyCell(metric.financials.providerCosts)}
                </TableCell>
                <TableCell className="text-right text-[10px]">
                  {currencyCell(metric.financials.grossProfit)}
                </TableCell>
                {onSelectService ? (
                  <TableCell className="text-right">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => onSelectService(metric.serviceId)}
                      data-testid={`select-service-${metric.serviceId}`}
                      aria-label={`View ${metric.label} transactions`}
                    >
                      View
                    </Button>
                  </TableCell>
                ) : null}
              </TableRow>
            ))}
          </TableBody>
          <TableCaption>
            {total.count.toLocaleString("en-GB")} filtered Mobile Banking
            transactions. A dash means no confirmed value for that service; it
            is not zero. Rates use transaction counts, not values.
          </TableCaption>
        </Table>
      </CardContent>
    </Card>
  );
}
