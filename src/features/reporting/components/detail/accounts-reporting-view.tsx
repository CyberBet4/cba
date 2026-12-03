"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  BriefcaseBusiness,
  Building2,
  CircleCheck,
  CircleSlash,
  CreditCard,
  Landmark,
  Layers3,
  Package,
  WalletCards,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { PageHeader } from "@/components/shell/page-header";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { InteractiveBarChart } from "@/components/charts/interactive-bar-chart";
import { reportingAdapter } from "@/features/reporting/adapters";
import { AccountRecordsTable } from "@/features/reporting/components/detail/account-records-table";
import { AccountCommissionSection } from "@/features/reporting/components/detail/account-commission-section";
import { AccountStatusVisual } from "@/features/reporting/components/detail/account-status-visual";
import { ReportingDateFilter } from "@/features/reporting/components/shared/date-filter";
import { ReportingDetailSkeleton } from "@/features/reporting/components/shared/detail-skeleton";
import { ReportingMetricCard } from "@/features/reporting/components/shared/metric-card";
import {
  computeAccountCommissionSummary,
  computeAccountReportingSummary,
  filterAccounts,
  type AccountCategoryBreakdown,
} from "@/features/reporting/lib/analytics";
import {
  formatShortDate,
  getDefaultReportingRange,
} from "@/features/reporting/lib/format";
import type {
  AccountCategoryId,
  AccountStatus,
  ReportingSnapshot,
  TransactionChannelId,
} from "@/features/reporting/types";

const CATEGORY_ICONS: Record<AccountCategoryId, LucideIcon> = {
  virtual: WalletCards,
  savings: Landmark,
  current: Building2,
  "corporate-current": BriefcaseBusiness,
  "pos-static": CreditCard,
  other: Package,
};

function categoryHref(
  category: AccountCategoryId,
  range: { dateFrom: string; dateTo: string },
) {
  return `/reports/accounts/${category}?from=${range.dateFrom}&to=${range.dateTo}`;
}

function AccountCategoryCard({
  category,
  href,
}: {
  category: AccountCategoryBreakdown;
  href: string;
}) {
  const Icon = CATEGORY_ICONS[category.id];

  return (
    <Link
      href={href}
      data-testid={`account-category-${category.id}`}
      data-value={category.total}
      data-active={category.active}
      data-inactive={category.inactive}
      data-share={category.share.toFixed(2)}
      className="group rounded-xl focus-visible:ring-[3px] focus-visible:ring-ring/20 focus-visible:outline-none"
      aria-label={`${category.label}: ${category.total} accounts, ${category.active} active, ${category.inactive} inactive, ${category.share.toFixed(1)}% of total`}
    >
      <Card className="h-full transition-colors group-hover:border-primary/40 group-hover:bg-muted/20">
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[10px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
              {category.label}
            </p>
            <span className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-muted/40 text-muted-foreground">
              <Icon className="size-3.5" aria-hidden="true" />
            </span>
          </div>

          <div className="mt-2 flex items-end justify-between gap-2">
            <div>
              <p className="text-lg font-semibold tracking-[-0.02em] tabular-nums text-foreground">
                {category.total.toLocaleString("en-GB")}
              </p>
              <p className="text-[10px] text-muted-foreground">accounts</p>
            </div>
            <span className="text-[11px] font-medium tabular-nums text-foreground">
              {category.share.toFixed(1)}%
            </span>
          </div>

          <dl className="mt-3 grid grid-cols-2 gap-2 border-t border-border pt-3">
            <div>
              <dt className="text-[9px] text-muted-foreground">Active</dt>
              <dd className="mt-0.5 text-[11px] font-medium tabular-nums text-foreground">
                {category.active.toLocaleString("en-GB")}
              </dd>
            </div>
            <div>
              <dt className="text-[9px] text-muted-foreground">Inactive</dt>
              <dd className="mt-0.5 text-[11px] font-medium tabular-nums text-foreground">
                {category.inactive.toLocaleString("en-GB")}
              </dd>
            </div>
          </dl>

          <p className="mt-3 flex items-center gap-1 text-[10px] font-medium text-muted-foreground transition-colors group-hover:text-foreground">
            Open category report
            <ArrowUpRight className="size-3" aria-hidden="true" />
          </p>
        </CardContent>
      </Card>
    </Link>
  );
}

export function AccountsReportingView({
  initialRange,
  initialStatus = "all",
  initialCategory = "all",
  initialChannel = "all",
}: {
  initialRange?: { dateFrom?: string; dateTo?: string };
  initialStatus?: "all" | AccountStatus;
  initialCategory?: "all" | AccountCategoryId;
  initialChannel?: "all" | TransactionChannelId;
}) {
  const defaults = getDefaultReportingRange();
  const [range, setRange] = useState({
    dateFrom: initialRange?.dateFrom ?? defaults.dateFrom,
    dateTo: initialRange?.dateTo ?? defaults.dateTo,
  });
  const [commissionCategory, setCommissionCategory] = useState<
    "all" | AccountCategoryId
  >("all");
  const [snapshot, setSnapshot] = useState<ReportingSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    reportingAdapter
      .getSnapshot()
      .then((next) => {
        if (!active) return;
        setSnapshot(next);
        setError(null);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError("The prototype reporting service is unavailable.");
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const data = useMemo(() => {
    if (!snapshot) return null;
    const accounts = filterAccounts(
      snapshot.accounts,
      range.dateFrom,
      range.dateTo,
    );

    return {
      accounts,
      summary: computeAccountReportingSummary(
        snapshot.accounts,
        range.dateFrom,
        range.dateTo,
      ),
      commission: computeAccountCommissionSummary(
        snapshot.accounts,
        snapshot.transactions,
        range.dateFrom,
        range.dateTo,
      ),
    };
  }, [snapshot, range]);

  const chartGroups =
    data?.summary.categories.map((category) => ({
      key: category.id,
      label: category.shortLabel,
      values: [
        {
          seriesId: "accounts",
          value: category.total,
          tooltipLines: [
            `${category.active.toLocaleString("en-GB")} active · ${category.inactive.toLocaleString("en-GB")} inactive`,
            `${category.share.toFixed(1)}% of total`,
          ],
        },
      ],
    })) ?? [];

  return (
    <div className="space-y-6" data-testid="reporting-category-accounts">
      <Link
        href={`/reports?from=${range.dateFrom}&to=${range.dateTo}`}
        className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        Back to Reports dashboard
      </Link>

      <PageHeader
        title="Accounts"
        description="Account reporting for accounts created in the selected period. Category and status totals reconcile to the same account count. Illustrative prototype data; operational account workflows remain unchanged."
        actions={<Badge variant="warning">Illustrative data</Badge>}
      />

      <ReportingDateFilter
        dateFrom={range.dateFrom}
        dateTo={range.dateTo}
        onApply={setRange}
        loading={loading}
      />

      <div className="flex items-start gap-2 rounded-lg border border-border bg-surface-sunken px-4 py-2.5">
        <Layers3 className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <p className="text-[11px] leading-4 text-muted-foreground">
          All account figures on this page are scoped to accounts created
          between {formatShortDate(range.dateFrom)} and{" "}
          {formatShortDate(range.dateTo)}. Total accounts equal active plus
          inactive accounts, and the six category totals reconcile to the same
          figure.
        </p>
      </div>

      {loading ? <ReportingDetailSkeleton /> : null}

      {!loading && error ? (
        <Card className="max-w-2xl" role="alert">
          <CardHeader>
            <CardTitle>Unable to load account reporting</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-[12px] text-muted-foreground">{error}</p>
          </CardContent>
        </Card>
      ) : null}

      {!loading && !error && data ? (
        <>
          <section
            aria-labelledby="account-overview-heading"
            className="space-y-3"
          >
            <div>
              <h2
                id="account-overview-heading"
                className="text-base font-semibold tracking-[-0.01em] text-foreground"
              >
                Account overview
              </h2>
              <p className="mt-1 text-[12px] text-muted-foreground">
                Three reconciled account measures for the selected reporting
                period.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <ReportingMetricCard
                title="Total Accounts"
                value={data.summary.total.toLocaleString("en-GB")}
                support="Created in selected period"
                icon={CreditCard}
                testId="category-account-total"
                dataValue={data.summary.total}
              />
              <ReportingMetricCard
                title="Active Accounts"
                value={data.summary.active.toLocaleString("en-GB")}
                support="Created in selected period"
                icon={CircleCheck}
                testId="category-account-active"
                dataValue={data.summary.active}
              />
              <ReportingMetricCard
                title="Inactive Accounts"
                value={data.summary.inactive.toLocaleString("en-GB")}
                support="Created in selected period"
                icon={CircleSlash}
                testId="category-account-inactive"
                dataValue={data.summary.inactive}
              />
            </div>
          </section>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card
              className="lg:col-span-2"
              data-testid="account-category-chart-card"
            >
              <CardHeader className="pb-2">
                <CardTitle>Accounts by category</CardTitle>
                <CardDescription>
                  One bar per category. Hover or focus a bar for active,
                  inactive and share details.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[10px] text-muted-foreground">
                  <p>
                    {data.summary.total.toLocaleString("en-GB")} accounts across
                    six categories
                  </p>
                  <p>Bars: account count</p>
                </div>
                <div className="rounded-lg border border-border bg-surface-sunken/60 px-2 py-3 sm:px-3">
                  <InteractiveBarChart
                    groups={chartGroups}
                    series={[
                      {
                        id: "accounts",
                        label: "Accounts",
                        color: "var(--primary)",
                      },
                    ]}
                    formatValue={(value) =>
                      `${value.toLocaleString("en-GB")} accounts`
                    }
                    formatAxis={(value) =>
                      Math.round(value).toLocaleString("en-GB")
                    }
                    ariaLabel={`Accounts by category. ${data.summary.categories
                      .map(
                        (category) =>
                          `${category.label}: ${category.total.toLocaleString("en-GB")}`,
                      )
                      .join(", ")}.`}
                    height={260}
                    testId="account-category-chart"
                    emptyMessage="No accounts were created in this reporting period."
                  />
                </div>

                <div className="sr-only">
                  <table>
                    <caption>Account category totals</caption>
                    <thead>
                      <tr>
                        <th scope="col">Category</th>
                        <th scope="col">Total</th>
                        <th scope="col">Active</th>
                        <th scope="col">Inactive</th>
                        <th scope="col">Share of total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.summary.categories.map((category) => (
                        <tr key={category.id}>
                          <th scope="row">{category.label}</th>
                          <td>{category.total}</td>
                          <td>{category.active}</td>
                          <td>{category.inactive}</td>
                          <td>{category.share.toFixed(1)}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            <AccountStatusVisual
              active={data.summary.active}
              inactive={data.summary.inactive}
              description="Counts and percentages for the same period-scoped accounts."
            />
          </div>

          <section
            aria-labelledby="account-categories-heading"
            className="space-y-3"
          >
            <div>
              <h2
                id="account-categories-heading"
                className="text-base font-semibold tracking-[-0.01em] text-foreground"
              >
                Account categories
              </h2>
              <p className="mt-1 text-[12px] text-muted-foreground">
                Each category reconciles to the total above. Open a category for
                its detailed activity report.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {data.summary.categories.map((category) => (
                <AccountCategoryCard
                  key={category.id}
                  category={category}
                  href={categoryHref(category.id, range)}
                />
              ))}
            </div>
          </section>

          <AccountCommissionSection
            summary={data.commission}
            category={commissionCategory}
            onCategoryChange={setCommissionCategory}
          />

          <AccountRecordsTable
            accounts={data.accounts}
            initialCategory={initialCategory}
            initialStatus={initialStatus}
            initialChannel={initialChannel}
          />
        </>
      ) : null}
    </div>
  );
}
