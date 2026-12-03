import { Info } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatCurrencyTotals } from "@/features/transaction-reports/lib/format";
import type {
  FinancialBreakdownRow,
  FinancialBreakdowns,
  FinancialMetric,
  FinancialSummary,
} from "@/features/transaction-reports/lib/analytics";

function MetricValue({ metric }: { metric: FinancialMetric }) {
  if (metric.count === 0) {
    return (
      <span className="text-[13px] font-medium text-muted-foreground">
        Unavailable
      </span>
    );
  }

  return (
    <span className="text-xl font-semibold tracking-[-0.02em] tabular-nums text-foreground">
      {formatCurrencyTotals(metric.totals, { includeZero: true })}
    </span>
  );
}

function Breakdown({
  rows,
  metricId,
}: {
  rows: FinancialBreakdownRow[];
  metricId: string;
}) {
  const available = rows.filter((row) => row.count > 0);

  if (available.length === 0) {
    return (
      <p className="text-[10px] leading-4 text-muted-foreground">
        No confirmed category breakdown in this filter.
      </p>
    );
  }

  return (
    <ul className="space-y-1.5 border-t border-border pt-2.5">
      {available.map((row) => (
        <li
          key={row.id}
          className="flex items-baseline justify-between gap-3 text-[10px]"
          data-testid={`financial-breakdown-${metricId}-${row.id}`}
          data-value-minor={row.totals.NGN ?? 0}
          data-count={row.count}
        >
          <span className="text-muted-foreground">{row.label}</span>
          <span className="whitespace-nowrap font-medium tabular-nums text-foreground">
            {formatCurrencyTotals(row.totals, { includeZero: true })}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function FinancialSummaryCard({
  summary,
  breakdowns,
}: {
  summary: FinancialSummary;
  breakdowns: FinancialBreakdowns;
}) {
  const metrics = [
    {
      id: "revenue",
      label: "Revenue",
      metric: summary.revenue,
      description:
        "Money received from transfers, loans and BAAS system activities.",
      rows: breakdowns.revenue,
      note: "Loans are not represented in the current mock transaction data.",
    },
    {
      id: "commissions",
      label: "Commissions",
      metric: summary.commissions,
      description:
        "Income earned by PayRep from airtime, data and bill payment services.",
      rows: breakdowns.commissions,
    },
    {
      id: "fees",
      label: "Fees",
      metric: summary.fees,
      description: "Transaction fees charged on transfers.",
      rows: breakdowns.fees,
    },
    {
      id: "provider-costs",
      label: "Provider cost",
      metric: summary.providerCosts,
      description:
        "Third-party costs for delivering airtime, data and bill payment services.",
      rows: breakdowns.providerCosts,
    },
  ];

  return (
    <Card data-testid="financial-summary">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle>Financial summary</CardTitle>
          <span className="text-[10px] text-muted-foreground">
            Successful transactions with confirmed values
          </span>
        </div>
        <CardDescription>
          Revenue, commissions, fees and provider cost are distinct measures.
          Amounts are shown in their original currency.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {metrics.map((item) => (
            <div key={item.id}>
              <p className="text-[10px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                {item.label}
              </p>
              <p
                className="mt-1.5"
                data-testid={`financial-${item.id}`}
                data-available={item.metric.count > 0}
                data-value-minor={
                  item.metric.count > 0
                    ? (item.metric.totals.NGN ?? 0)
                    : undefined
                }
              >
                <MetricValue metric={item.metric} />
              </p>
              <p className="mt-1 text-[10px] leading-4 text-muted-foreground">
                {item.description}
              </p>
              <div className="mt-2.5">
                <Breakdown rows={item.rows} metricId={item.id} />
              </div>
              {item.note ? (
                <p className="mt-1 text-[9px] leading-3.5 text-muted-foreground">
                  {item.note}
                </p>
              ) : null}
            </div>
          ))}
        </div>

        <div className="mt-5 flex items-start gap-2 rounded-md border border-border bg-surface-sunken px-3 py-2">
          <Info
            className="mt-0.5 size-3.5 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <p className="text-[10px] leading-4 text-muted-foreground">
            Revenue, commissions and fees are not interchangeable and are not
            combined here. Provider cost is a cost, not a deduction from
            transaction value. No currency conversion is applied.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
