import { Info } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatCurrencyTotals } from "@/features/transaction-reports/lib/format";
import {
  computeGrossMarginRates,
  type FinancialMetric,
  type FinancialSummary,
} from "@/features/transaction-reports/lib/analytics";

function FinancialValue({
  id,
  label,
  metric,
  support,
}: {
  id: string;
  label: string;
  metric: FinancialMetric;
  support: string;
}) {
  const available = metric.count > 0;

  return (
    <div>
      <p className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
        {label}
      </p>
      <p
        className={
          available
            ? "mt-1 text-[13px] font-semibold tracking-[-0.01em] tabular-nums text-foreground"
            : "mt-1 text-[11px] font-medium text-muted-foreground"
        }
        data-testid={`source-financial-${id}`}
        data-available={available}
        data-value-minor={
          available ? (metric.totals.NGN ?? 0) : undefined
        }
      >
        {available
          ? formatCurrencyTotals(metric.totals, { includeZero: true })
          : "Unavailable"}
      </p>
      <p className="mt-0.5 text-[9px] leading-3.5 text-muted-foreground">
        {available ? support : "No confirmed value for this source or period."}
      </p>
    </div>
  );
}

export function SourceFinancialPerformance({
  summary,
}: {
  summary: FinancialSummary;
}) {
  const marginRates = computeGrossMarginRates(summary);
  const marginAvailable = marginRates.length > 0;

  return (
    <Card data-testid="source-financial-performance">
      <CardHeader className="pb-3">
        <CardTitle>Financial performance</CardTitle>
        <CardDescription>
          Revenue, commissions, fees and costs remain separate. Gross profit is
          revenue plus commissions minus attributable direct costs.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3 xl:grid-cols-6">
          <FinancialValue
            id="revenue"
            label="Revenue"
            metric={summary.revenue}
            support="Confirmed service revenue."
          />
          <FinancialValue
            id="commissions"
            label="Commissions"
            metric={summary.commissions}
            support="Commission income."
          />
          <FinancialValue
            id="fees"
            label="Fees"
            metric={summary.fees}
            support="Reported separately; excluded from profit."
          />
          <FinancialValue
            id="direct-costs"
            label="Direct costs"
            metric={summary.providerCosts}
            support="Attributable provider cost."
          />
          <FinancialValue
            id="gross-profit"
            label="Gross profit"
            metric={summary.grossProfit}
            support="Revenue + commissions − direct costs."
          />
          <div>
            <p className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
              Gross margin
            </p>
            <p
              className={
                marginAvailable
                  ? "mt-1 text-[13px] font-semibold tracking-[-0.01em] tabular-nums text-foreground"
                  : "mt-1 text-[11px] font-medium text-muted-foreground"
              }
              data-testid="source-financial-gross-margin"
              data-available={marginAvailable}
              data-percent={
                marginAvailable
                  ? marginRates.map((rate) => rate.percent.toFixed(2)).join(",")
                  : undefined
              }
            >
              {marginAvailable
                ? marginRates
                    .map(
                      (rate) =>
                        `${rate.currency} ${rate.percent.toFixed(1)}%`,
                    )
                    .join(" · ")
                : "Unavailable"}
            </p>
            <p className="mt-0.5 text-[9px] leading-3.5 text-muted-foreground">
              {marginAvailable
                ? "Gross profit ÷ total income (revenue + commissions)."
                : "No confirmed income and profit for this source or period."}
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-start gap-2 rounded-md border border-border bg-surface-sunken px-3 py-2">
          <Info
            className="mt-0.5 size-3.5 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <p className="text-[10px] leading-4 text-muted-foreground">
            Financial values are illustrative and appear only for successful
            Mobile Banking transactions where the prototype models a confirmed
            figure. BAAS, POS and Physical Banking financials are unavailable
            rather than estimated. No currency conversion is applied.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
