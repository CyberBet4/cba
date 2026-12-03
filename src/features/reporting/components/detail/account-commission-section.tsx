"use client";

import {
  ChartNoAxesColumn,
  Layers3,
  WalletCards,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { InteractiveBarChart } from "@/components/charts/interactive-bar-chart";
import type {
  AccountCommissionSummary,
  CommissionAccountPerformance,
  CommissionTrendGranularity,
} from "@/features/reporting/lib/analytics";
import {
  formatCurrency,
  formatCurrencyTotals,
  maskAccount,
} from "@/features/reporting/lib/format";
import type { AccountCategoryId } from "@/features/reporting/types";

const GRANULARITY_LABEL: Record<CommissionTrendGranularity, string> = {
  daily: "Daily",
  weekly: "Weekly",
  monthly: "Monthly",
};

function compactCurrency(minor: number, currency: string) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(minor / 100);
}

function CommissionRanking({
  title,
  description,
  rows,
  testId,
}: {
  title: string;
  description: string;
  rows: CommissionAccountPerformance[];
  testId: string;
}) {
  return (
    <Card data-testid={testId}>
      <CardHeader className="pb-3">
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <ol className="divide-y divide-border/70">
          {rows.map((row, index) => (
            <li
              key={row.accountNumber}
              data-testid={`${testId}-row`}
              data-rank={index + 1}
              data-commission={row.minor}
              data-category={row.category}
              className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0"
            >
              <span className="flex size-6 shrink-0 items-center justify-center rounded-md border border-border bg-muted/40 text-[10px] font-medium tabular-nums text-muted-foreground">
                {index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-mono text-[10px] text-foreground">
                  {maskAccount(row.accountNumber)}
                </p>
                <p className="mt-0.5 text-[10px] text-muted-foreground">
                  {row.categoryLabel} ·{" "}
                  {row.transactionCount.toLocaleString("en-GB")} transactions
                </p>
              </div>
              <p className="shrink-0 text-right text-[11px] font-medium tabular-nums text-foreground">
                {formatCurrencyTotals(row.totals)}
              </p>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}

export function AccountCommissionSection({
  summary,
  category,
  onCategoryChange,
  testId = "account-commission-section",
}: {
  summary: AccountCommissionSummary;
  category: "all" | AccountCategoryId;
  onCategoryChange: (value: "all" | AccountCategoryId) => void;
  testId?: string;
}) {
  const filteredAccounts =
    category === "all"
      ? summary.accounts
      : summary.accounts.filter((account) => account.category === category);
  const topAccounts = filteredAccounts.slice(0, 5);
  const lowestAccounts = filteredAccounts.slice(-5).reverse();
  const categoryGroups = summary.categories.map((entry) => ({
    key: entry.id,
    label: entry.shortLabel,
    values: [
      {
        seriesId: "commission",
        value: entry.minor,
        tooltipLines: [
          `${entry.share.toFixed(1)}% of total commission`,
          formatCurrencyTotals(entry.totals),
        ],
      },
    ],
  }));
  const trendGroups = summary.trend.map((point) => ({
    key: point.date,
    label: point.label,
    values: [
      {
        seriesId: "commission",
        value: point.minor,
        tooltipLines: [formatCurrencyTotals(point.totals)],
      },
    ],
  }));
  const formatCommission = (value: number) =>
    summary.currency
      ? formatCurrency(value, summary.currency)
      : formatCurrencyTotals(summary.total);
  const formatAxis = (value: number) =>
    summary.currency ? compactCurrency(value, summary.currency) : "";

  return (
    <section
      aria-labelledby="commission-overview-heading"
      className="space-y-3"
      data-testid={testId}
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2
            id="commission-overview-heading"
            className="text-base font-semibold tracking-[-0.01em] text-foreground"
          >
            Commission overview
          </h2>
          <p className="mt-1 text-[12px] text-muted-foreground">
            Commission generated in the selected reporting period. Rankings use
            commission only, never balances, transaction volume or value.
          </p>
        </div>
        <Badge variant="warning">Illustrative commission</Badge>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Card data-testid="commission-total" data-value={summary.totalMinor}>
          <CardContent className="p-4">
            <div className="flex items-start justify-between gap-2">
              <p className="text-[10px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                Total Commission
              </p>
              <span className="flex size-7 items-center justify-center rounded-md border border-border bg-muted/40 text-muted-foreground">
                <WalletCards className="size-3.5" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2 text-lg font-semibold tracking-[-0.02em] tabular-nums text-foreground sm:text-xl">
              {formatCurrencyTotals(summary.total)}
            </p>
            <p className="mt-1 text-[10px] leading-4 text-muted-foreground">
              Commission recorded in the selected period
            </p>
          </CardContent>
        </Card>
        <Card
          data-testid="commission-accounts"
          data-value={summary.accountsWithCommission}
        >
          <CardContent className="p-4">
            <div className="flex items-start justify-between gap-2">
              <p className="text-[10px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                Accounts Earning Commission
              </p>
              <span className="flex size-7 items-center justify-center rounded-md border border-border bg-muted/40 text-muted-foreground">
                <Layers3 className="size-3.5" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2 text-lg font-semibold tracking-[-0.02em] tabular-nums text-foreground sm:text-xl">
              {summary.accountsWithCommission.toLocaleString("en-GB")}
            </p>
            <p className="mt-1 text-[10px] leading-4 text-muted-foreground">
              Accounts with recorded commission
            </p>
          </CardContent>
        </Card>
        <Card
          data-testid="commission-transactions"
          data-value={summary.commissionTransactions}
        >
          <CardContent className="p-4">
            <div className="flex items-start justify-between gap-2">
              <p className="text-[10px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                Commission Transactions
              </p>
              <span className="flex size-7 items-center justify-center rounded-md border border-border bg-muted/40 text-muted-foreground">
                <ChartNoAxesColumn className="size-3.5" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2 text-lg font-semibold tracking-[-0.02em] tabular-nums text-foreground sm:text-xl">
              {summary.commissionTransactions.toLocaleString("en-GB")}
            </p>
            <p className="mt-1 text-[10px] leading-4 text-muted-foreground">
              Successful commission-bearing transactions
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card
          className="lg:col-span-2"
          data-testid="commission-category-chart-card"
        >
          <CardHeader className="pb-2">
            <CardTitle>Commission by category</CardTitle>
            <CardDescription>
              One bar per account category. Hover or focus a bar for the exact
              commission value and contribution.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[10px] text-muted-foreground">
              <p>
                {formatCurrencyTotals(summary.total)} across six categories
              </p>
              <p>Bars: commission</p>
            </div>
            <div className="rounded-lg border border-border bg-surface-sunken/60 px-2 py-3 sm:px-3">
              <InteractiveBarChart
                groups={categoryGroups}
                series={[
                  {
                    id: "commission",
                    label: "Commission",
                    color: "var(--primary)",
                  },
                ]}
                formatValue={formatCommission}
                formatAxis={formatAxis}
                ariaLabel={`Commission by account category. ${summary.categories
                  .map(
                    (entry) =>
                      `${entry.label}: ${formatCurrencyTotals(entry.totals)}`,
                  )
                  .join(", ")}.`}
                height={260}
                testId="commission-category-chart"
                emptyMessage="No commission was recorded in this period."
              />
            </div>

            <div className="sr-only">
              <table>
                <caption>Commission by account category</caption>
                <thead>
                  <tr>
                    <th scope="col">Category</th>
                    <th scope="col">Commission</th>
                    <th scope="col">Contribution</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.categories.map((entry) => (
                    <tr key={entry.id}>
                      <th scope="row">{entry.label}</th>
                      <td>{formatCurrencyTotals(entry.totals)}</td>
                      <td>{entry.share.toFixed(1)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        <Card data-testid="commission-contribution">
          <CardHeader className="pb-3">
            <CardTitle>Contribution by category</CardTitle>
            <CardDescription>
              Share of commission generated across all six categories.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {summary.categories.map((entry) => (
                <li
                  key={entry.id}
                  data-testid={`commission-contribution-${entry.id}`}
                  data-value={entry.minor}
                >
                  <div className="flex items-center justify-between gap-3 text-[10px]">
                    <span className="font-medium text-foreground">
                      {entry.shortLabel}
                    </span>
                    <span className="tabular-nums text-muted-foreground">
                      {entry.share.toFixed(1)}%
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-3 text-[10px] tabular-nums text-muted-foreground">
                    <span className="font-medium text-foreground">
                      {formatCurrencyTotals(entry.totals)}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                    <span
                      aria-hidden="true"
                      className="block h-full rounded-full bg-primary"
                      style={{
                        width:
                          entry.share === 0
                            ? "0%"
                            : `${Math.max(2, entry.share)}%`,
                      }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      <Card data-testid="commission-trend-card">
        <CardHeader className="pb-2">
          <CardTitle>Commission trend</CardTitle>
          <CardDescription>
            {GRANULARITY_LABEL[summary.trendGranularity]} commission over the
            selected reporting period. Hover or focus a bar for the exact value.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[10px] text-muted-foreground">
            <p>{GRANULARITY_LABEL[summary.trendGranularity]} grouping</p>
            <p>Bars: commission</p>
          </div>
          <div className="rounded-lg border border-border bg-surface-sunken/60 px-2 py-3 sm:px-3">
            <InteractiveBarChart
              groups={trendGroups}
              series={[
                {
                  id: "commission",
                  label: "Commission",
                  color: "var(--primary)",
                },
              ]}
              formatValue={formatCommission}
              formatAxis={formatAxis}
              ariaLabel={`${GRANULARITY_LABEL[summary.trendGranularity]} commission trend with total ${formatCurrencyTotals(summary.total)}.`}
              height={240}
              testId="commission-trend-chart"
              emptyMessage="No commission was recorded in this period."
            />
          </div>

          <div className="sr-only">
            <table>
              <caption>Commission trend</caption>
              <thead>
                <tr>
                  <th scope="col">Period</th>
                  <th scope="col">Commission</th>
                </tr>
              </thead>
              <tbody>
                {summary.trend.map((point) => (
                  <tr key={point.date}>
                    <th scope="row">{point.label}</th>
                    <td>{formatCurrencyTotals(point.totals)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-3" data-testid="commission-rankings">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold tracking-[-0.01em] text-foreground">
              Account performance ranking
            </h3>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Ranked solely by commission generated. Accounts without recorded
              commission in the selected period are excluded.
            </p>
          </div>
          <div className="w-full space-y-1.5 sm:w-56">
            <Label htmlFor="commission-category-filter">
              Account category
            </Label>
            <Select
              id="commission-category-filter"
              value={category}
              onChange={(event) =>
                onCategoryChange(
                  event.target.value as "all" | AccountCategoryId,
                )
              }
            >
              <option value="all">All categories</option>
              {summary.categories.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.label}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {filteredAccounts.length === 0 ? (
          <Card data-testid="commission-rankings-unavailable">
            <CardContent className="py-8 text-center">
              <p className="text-[13px] font-medium text-foreground">
                Account-level commission data is unavailable
              </p>
              <p className="mx-auto mt-1 max-w-xl text-[11px] leading-5 text-muted-foreground">
                No account-level commission was recorded for this period or
                category. Rankings are hidden rather than inferred from
                balances, transaction volume or transaction value.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            <CommissionRanking
              title="Top-performing accounts"
              description="Highest commission first. Rank 1 is the highest."
              rows={topAccounts}
              testId="commission-top-accounts"
            />
            <CommissionRanking
              title="Lowest-performing accounts"
              description="Lowest commission first. Rank 1 is the lowest."
              rows={lowestAccounts}
              testId="commission-lowest-accounts"
            />
          </div>
        )}
      </div>

      <p className="text-[10px] leading-4 text-muted-foreground">
        Commission figures are illustrative local mock data based on the
        existing prototype commission model. They are not production financial
        data and do not imply a confirmed commission rate, settlement rule or
        account-level attribution model.
      </p>
    </section>
  );
}
