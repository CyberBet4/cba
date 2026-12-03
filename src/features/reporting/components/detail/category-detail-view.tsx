"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Building2, CreditCard, Layers3, Package, TriangleAlert, UserRoundCheck, Users } from "lucide-react";

import { PageHeader } from "@/components/shell/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { reportingAdapter } from "@/features/reporting/adapters";
import {
  ACCOUNT_TYPES,
  TRANSACTION_CHANNELS,
  TIER_REQUEST_STATUSES,
  getCategoryConfig,
} from "@/features/reporting/config/categories";
import { ReportingBarBreakdown } from "@/features/reporting/components/shared/bar-breakdown";
import { ChannelLabel } from "@/features/reporting/components/shared/channel-label";
import { ReportingPieBreakdown } from "@/features/reporting/components/shared/pie-breakdown";
import { AccountStatusVisual } from "@/features/reporting/components/detail/account-status-visual";
import {
  ReportingComparisonSection,
  type ComparisonMetric,
} from "@/features/reporting/components/shared/comparison-section";
import { ReportingDateFilter } from "@/features/reporting/components/shared/date-filter";
import { ReportingDetailSkeleton } from "@/features/reporting/components/shared/detail-skeleton";
import { ReportingMetricCard } from "@/features/reporting/components/shared/metric-card";
import { ReportingRecordsTable } from "@/features/reporting/components/shared/records-table";
import { ReportingStatusBadge } from "@/features/reporting/components/shared/status-badge";
import { ReportingTrendChart } from "@/features/reporting/components/shared/trend-chart";
import {
  accountTypeLabel,
  computeAccountSummary,
  computeCustomerSummary,
  computeDisputeSummary,
  computeProductSummary,
  computeTellerSummary,
  computeTierRequestSummary,
} from "@/features/reporting/lib/analytics";
import {
  countComparison,
  currencyComparison,
} from "@/features/reporting/lib/comparison-metrics";
import {
  formatCurrency,
  formatCurrencyTotals,
  formatDate,
  getDefaultReportingRange,
  maskAccount,
} from "@/features/reporting/lib/format";
import { getComparisonPeriod } from "@/features/reporting/lib/period";
import type {
  AccountRecord,
  AccountType,
  ChannelTransaction,
  CustomerRecord,
  CustomerState,
  DisputeRecord,
  ProductRecord,
  ReportingCategoryId,
  ReportingSnapshot,
  TierRequestStatus,
  TierUpgradeRequest,
  TransactionChannelId,
  TransactionStatus,
} from "@/features/reporting/types";

type QueryFilters = Record<string, string | undefined>;

const CATEGORY_ICONS = {
  disputes: TriangleAlert,
  customers: Users,
  "tier-upgrades": UserRoundCheck,
  accounts: CreditCard,
  products: Package,
  "teller-operations": Building2,
} as const;

function BadgeForStatus({ value }: { value: string }) {
  const normalized = value.toLowerCase();
  const variant =
    normalized === "resolved" ||
    normalized === "approved" ||
    normalized === "active" ||
    normalized === "registered"
      ? "success"
      : normalized === "open" ||
          normalized === "pending" ||
          normalized === "onboarding"
        ? "warning"
        : normalized === "declined" || normalized === "inactive"
          ? "destructive"
          : "muted";
  return (
    <Badge variant={variant}>
      {value.charAt(0).toUpperCase() + value.slice(1)}
    </Badge>
  );
}

function channelLabel(channel: TransactionChannelId) {
  return TRANSACTION_CHANNELS.find((entry) => entry.id === channel)?.shortLabel ?? channel;
}

function backHref(range: { dateFrom: string; dateTo: string }) {
  return `/reports?from=${range.dateFrom}&to=${range.dateTo}`;
}

export function ReportingCategoryDetailView({
  category,
  initialRange,
  initialFilters,
}: {
  category: Exclude<ReportingCategoryId, "transactions">;
  initialRange?: { dateFrom?: string; dateTo?: string };
  initialFilters?: QueryFilters;
}) {
  const config = getCategoryConfig(category)!;
  const defaults = getDefaultReportingRange();
  const [range, setRange] = useState({
    dateFrom: initialRange?.dateFrom ?? defaults.dateFrom,
    dateTo: initialRange?.dateTo ?? defaults.dateTo,
  });
  const [snapshot, setSnapshot] = useState<ReportingSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [disputeStatus, setDisputeStatus] = useState<"all" | DisputeRecord["status"]>(
    (initialFilters?.status as DisputeRecord["status"]) ?? "all",
  );
  const [disputeChannel, setDisputeChannel] = useState<"all" | TransactionChannelId>(
    (initialFilters?.channel as TransactionChannelId) ?? "all",
  );
  const [customerState, setCustomerState] = useState<"all" | CustomerState>(
    (initialFilters?.state as CustomerState) ?? "all",
  );
  const [customerChannel, setCustomerChannel] = useState<"all" | TransactionChannelId>(
    (initialFilters?.channel as TransactionChannelId) ?? "all",
  );
  const [tierStatus, setTierStatus] = useState<"all" | TierRequestStatus>(
    (initialFilters?.status as TierRequestStatus) ?? "all",
  );
  const [tierChannel, setTierChannel] = useState<"all" | TransactionChannelId>(
    (initialFilters?.channel as TransactionChannelId) ?? "all",
  );
  const [accountStatus, setAccountStatus] = useState<"all" | "active" | "inactive">(
    (initialFilters?.status as "active" | "inactive") ?? "all",
  );
  const [accountType, setAccountType] = useState<"all" | AccountType>(
    (initialFilters?.type as AccountType) ?? "all",
  );
  const [accountChannel, setAccountChannel] = useState<"all" | TransactionChannelId>(
    (initialFilters?.channel as TransactionChannelId) ?? "all",
  );
  const [productType, setProductType] = useState<"all" | AccountType>(
    (initialFilters?.type as AccountType) ?? "all",
  );
  const [productStatus, setProductStatus] = useState<"all" | "active" | "inactive">(
    (initialFilters?.status as "active" | "inactive") ?? "all",
  );
  const [tellerOperation, setTellerOperation] = useState(
    initialFilters?.operation ?? "all",
  );
  const [tellerStatus, setTellerStatus] = useState<"all" | TransactionStatus>("all");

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
    const period = getComparisonPeriod(range.dateFrom, range.dateTo);
    const previousRange = period
      ? { dateFrom: period.previousFrom, dateTo: period.previousTo }
      : range;

    const disputes = computeDisputeSummary(
      snapshot.disputes,
      range.dateFrom,
      range.dateTo,
    );
    const previousDisputes = computeDisputeSummary(
      snapshot.disputes,
      previousRange.dateFrom,
      previousRange.dateTo,
    );
    const customers = computeCustomerSummary(
      snapshot.customers,
      snapshot.tierRequests,
      range.dateFrom,
      range.dateTo,
    );
    const previousCustomers = computeCustomerSummary(
      snapshot.customers,
      snapshot.tierRequests,
      previousRange.dateFrom,
      previousRange.dateTo,
    );
    const tiers = computeTierRequestSummary(
      snapshot.tierRequests,
      range.dateFrom,
      range.dateTo,
    );
    const previousTiers = computeTierRequestSummary(
      snapshot.tierRequests,
      previousRange.dateFrom,
      previousRange.dateTo,
    );
    const accounts = computeAccountSummary(
      snapshot.accounts,
      range.dateFrom,
      range.dateTo,
    );
    const previousAccounts = computeAccountSummary(
      snapshot.accounts,
      previousRange.dateFrom,
      previousRange.dateTo,
    );
    const products = computeProductSummary(snapshot.products);
    const teller = computeTellerSummary(
      snapshot.transactions,
      range.dateFrom,
      range.dateTo,
    );
    const previousTeller = computeTellerSummary(
      snapshot.transactions,
      previousRange.dateFrom,
      previousRange.dateTo,
    );

    return {
      period,
      previousRange,
      disputes,
      previousDisputes,
      customers,
      previousCustomers,
      tiers,
      previousTiers,
      accounts,
      previousAccounts,
      products,
      teller,
      previousTeller,
    };
  }, [snapshot, range]);

  const comparisonMetrics: ComparisonMetric[] = useMemo(() => {
    if (!data) return [];
    if (category === "disputes") {
      return [
        countComparison({ id: "total", label: "Total disputes", current: data.disputes.total, previous: data.previousDisputes.total }),
        countComparison({ id: "open", label: "Open disputes", current: data.disputes.open, previous: data.previousDisputes.open, higherIsBetter: false }),
        countComparison({ id: "resolved", label: "Resolved disputes", current: data.disputes.resolved, previous: data.previousDisputes.resolved }),
        countComparison({ id: "pending", label: "Pending disputes", current: data.disputes.pending, previous: data.previousDisputes.pending, higherIsBetter: false }),
      ];
    }
    if (category === "customers") {
      return [
        countComparison({ id: "new", label: "New customers", current: data.customers.newCustomers, previous: data.previousCustomers.newCustomers }),
        countComparison({ id: "tier", label: "Tier upgrade requests", current: data.customers.tierRequests, previous: data.previousCustomers.tierRequests }),
      ];
    }
    if (category === "tier-upgrades") {
      return [
        countComparison({ id: "total", label: "Total requests", current: data.tiers.total, previous: data.previousTiers.total }),
        countComparison({ id: "approved", label: "Approved", current: data.tiers.approved, previous: data.previousTiers.approved }),
        countComparison({ id: "declined", label: "Declined", current: data.tiers.declined, previous: data.previousTiers.declined, higherIsBetter: false }),
        countComparison({ id: "pending", label: "Pending review", current: data.tiers.pending, previous: data.previousTiers.pending, higherIsBetter: false }),
      ];
    }
    if (category === "accounts") {
      return [
        countComparison({ id: "created", label: "Accounts created", current: data.accounts.created, previous: data.previousAccounts.created }),
      ];
    }
    if (category === "teller-operations") {
      const deposit = data.teller.operations.find((entry) => entry.id === "deposits");
      const previousDeposit = data.previousTeller.operations.find((entry) => entry.id === "deposits");
      return [
        currencyComparison({ id: "value", label: "Teller value", current: data.teller.totals, previous: data.previousTeller.totals }),
        countComparison({ id: "volume", label: "Teller volume", current: data.teller.total, previous: data.previousTeller.total }),
        countComparison({ id: "deposits", label: "Deposits", current: deposit?.count ?? 0, previous: previousDeposit?.count ?? 0 }),
        countComparison({ id: "cheques", label: "Cheque operations", current: data.teller.operations.find((entry) => entry.id === "cheques")?.count ?? 0, previous: data.previousTeller.operations.find((entry) => entry.id === "cheques")?.count ?? 0 }),
      ];
    }
    return [];
  }, [category, data]);

  const disputeRows = (snapshot?.disputes ?? [])
    .filter((row) => {
      const inPeriod =
        row.dateRaised.slice(0, 10) >= range.dateFrom &&
        row.dateRaised.slice(0, 10) <= range.dateTo;
      return (
        inPeriod &&
        (disputeStatus === "all" || row.status === disputeStatus) &&
        (disputeChannel === "all" || row.channel === disputeChannel)
      );
    });
  const customerRows = (snapshot?.customers ?? []).filter(
    (row) =>
      (customerState === "all" || row.state === customerState) &&
      (customerChannel === "all" || row.channel === customerChannel),
  );
  const tierRows = (snapshot?.tierRequests ?? []).filter((row) => {
    const inPeriod =
      row.submittedAt.slice(0, 10) >= range.dateFrom &&
      row.submittedAt.slice(0, 10) <= range.dateTo;
    return (
      inPeriod &&
      (tierStatus === "all" || row.status === tierStatus) &&
      (tierChannel === "all" || row.channel === tierChannel)
    );
  });
  const accountRows = (snapshot?.accounts ?? []).filter(
    (row) =>
      (accountStatus === "all" || row.status === accountStatus) &&
      (accountType === "all" || row.type === accountType) &&
      (accountChannel === "all" || row.openedChannel === accountChannel),
  );
  const productRows = (snapshot?.products ?? []).filter(
    (row) =>
      (productType === "all" || row.type === productType) &&
      (productStatus === "all" ||
        (productStatus === "active" ? row.active : !row.active)),
  );
  const tellerRows = (snapshot?.transactions ?? []).filter((row) => {
    const inPeriod =
      row.timestamp.slice(0, 10) >= range.dateFrom &&
      row.timestamp.slice(0, 10) <= range.dateTo;
    return (
      inPeriod &&
      row.channel === "teller" &&
      (tellerOperation === "all" || row.typeId === tellerOperation) &&
      (tellerStatus === "all" || row.status === tellerStatus)
    );
  });

  const title = config.title;
  const Icon = CATEGORY_ICONS[category];

  return (
    <div className="space-y-6" data-testid={`reporting-category-${category}`}>
      <Link
        href={backHref(range)}
        className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        Back to Reports dashboard
      </Link>
      <PageHeader
        title={title}
        description={`${config.description} Illustrative prototype data; operational workflows remain unchanged.`}
        actions={<Badge variant="warning">Illustrative data</Badge>}
      />

      {config.usesDateFilter ? (
        <ReportingDateFilter
          dateFrom={range.dateFrom}
          dateTo={range.dateTo}
          onApply={setRange}
          loading={loading}
        />
      ) : (
        <div className="flex items-center gap-2 rounded-lg border border-border bg-surface-sunken px-4 py-2.5">
          <Icon className="size-4 text-muted-foreground" aria-hidden="true" />
          <p className="text-[11px] text-muted-foreground">
            Current product inventory snapshot. Date filters do not apply to
            product configuration totals.
          </p>
        </div>
      )}

      {loading ? <ReportingDetailSkeleton /> : null}
      {!loading && error ? (
        <Card className="max-w-2xl" role="alert">
          <CardHeader>
            <CardTitle>Unable to load {title} reporting</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-[12px] text-muted-foreground">{error}</p>
          </CardContent>
        </Card>
      ) : null}

      {!loading && !error && data && data.period ? (
        <>
          {category === "disputes" ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <ReportingMetricCard title="Total Disputes" value={data.disputes.total.toLocaleString("en-GB")} support="Raised in period" icon={TriangleAlert} testId="category-dispute-total" />
                <ReportingMetricCard title="Open Disputes" value={data.disputes.open.toLocaleString("en-GB")} support="Current status of period disputes" icon={TriangleAlert} testId="category-dispute-open" />
                <ReportingMetricCard title="Resolved Disputes" value={data.disputes.resolved.toLocaleString("en-GB")} support="Current status of period disputes" icon={TriangleAlert} testId="category-dispute-resolved" />
                <ReportingMetricCard title="Pending Disputes" value={data.disputes.pending.toLocaleString("en-GB")} support="Distinct prototype status" icon={TriangleAlert} testId="category-dispute-pending" />
              </div>
              <ReportingComparisonSection metrics={comparisonMetrics} period={data.period} />
              <div className="grid gap-4 lg:grid-cols-3">
                <div className="lg:col-span-2">
                  <ReportingTrendChart data={data.disputes.trend} title="Disputes over time" description="Disputes raised per day." allowValue={false} unitLabel="disputes" showValueSummary={false} testId="category-dispute-trend" />
                </div>
                <ReportingBarBreakdown title="Disputes by channel" description="Channel attribution for disputes." items={data.disputes.byChannel} testId="category-dispute-channel" />
              </div>
              <ReportingBarBreakdown title="Disputes by status" description="Status distribution for disputes raised in the period." items={data.disputes.byStatus} testId="category-dispute-status" />
              <ReportingRecordsTable<DisputeRecord>
                title="Dispute records"
                description="Read-only dispute reporting. Resolution actions remain in the operational workflow."
                columns={[
                  { id: "reference", label: "Dispute ref.", sortValue: (row) => row.reference, render: (row) => <span className="font-mono text-[10px]">{row.reference}</span> },
                  { id: "transaction", label: "Transaction ref.", render: (row) => <span className="font-mono text-[10px]">{row.transactionReference}</span> },
                  { id: "channel", label: "Channel", render: (row) => <ChannelLabel channel={row.channel} short /> },
                  { id: "customer", label: "Customer", render: (row) => <span className="text-[10px]">{row.customerName}</span> },
                  { id: "raised", label: "Date raised", sortValue: (row) => new Date(row.dateRaised).getTime(), render: (row) => formatDate(row.dateRaised) },
                  { id: "status", label: "Status", sortValue: (row) => row.status, render: (row) => <BadgeForStatus value={row.status} /> },
                  { id: "resolved", label: "Resolution date", render: (row) => row.resolutionDate ? formatDate(row.resolutionDate) : "—" },
                ]}
                rows={disputeRows}
                searchText={(row) => [row.reference, row.transactionReference, row.customerName, row.channel, row.status].join(" ")}
                filters={
                  <>
                    <div className="space-y-1.5">
                      <Label htmlFor="dispute-status-filter">Status</Label>
                      <Select id="dispute-status-filter" value={disputeStatus} onChange={(event) => setDisputeStatus(event.target.value as typeof disputeStatus)}>
                        <option value="all">All statuses</option>
                        <option value="open">Open</option>
                        <option value="resolved">Resolved</option>
                        <option value="pending">Pending</option>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="dispute-channel-filter">Channel</Label>
                      <Select id="dispute-channel-filter" value={disputeChannel} onChange={(event) => setDisputeChannel(event.target.value as typeof disputeChannel)}>
                        <option value="all">All channels</option>
                        {TRANSACTION_CHANNELS.map((channel) => <option key={channel.id} value={channel.id}>{channel.label}</option>)}
                      </Select>
                    </div>
                  </>
                }
                detailTitle={(row) => row.reference}
                detailFields={(row) => [
                  { label: "Dispute reference", value: row.reference },
                  { label: "Transaction reference", value: row.transactionReference },
                  { label: "Channel", value: channelLabel(row.channel) },
                  { label: "Customer", value: row.customerName },
                  { label: "Date raised", value: formatDate(row.dateRaised) },
                  { label: "Status", value: row.status },
                  { label: "Resolution date", value: row.resolutionDate ? formatDate(row.resolutionDate) : "—" },
                ]}
                testId="dispute-records"
              />
            </>
          ) : null}

          {category === "customers" ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <ReportingMetricCard title="Registered Customers" value={data.customers.registered.toLocaleString("en-GB")} support="Current snapshot" icon={Users} testId="category-customer-registered" />
                <ReportingMetricCard title="Currently Onboarding" value={data.customers.onboarding.toLocaleString("en-GB")} support="Current snapshot; excluded from registered" icon={UserRoundCheck} testId="category-customer-onboarding" />
                <ReportingMetricCard title="New Customers" value={data.customers.newCustomers.toLocaleString("en-GB")} support="Created in selected period" icon={Users} testId="category-customer-new" />
                <ReportingMetricCard title="Tier Upgrade Requests" value={data.customers.tierRequests.toLocaleString("en-GB")} support="Submitted in selected period" icon={ArrowRight} testId="category-customer-tier" />
              </div>
              <ReportingComparisonSection metrics={comparisonMetrics} period={data.period} />
              <div className="grid gap-4 lg:grid-cols-3">
                <div className="lg:col-span-2">
                  <ReportingTrendChart data={data.customers.registrationTrend} title="New registrations" description="New customer registrations per day." allowValue={false} unitLabel="new customers" showValueSummary={false} testId="category-customer-trend" />
                </div>
                <ReportingPieBreakdown
                  title="Registered vs onboarding"
                  description="Current customer-state snapshot."
                  items={data.customers.stateBreakdown}
                  colors={{
                    registered: "var(--foreground)",
                    onboarding: "var(--muted-foreground)",
                  }}
                  testId="category-customer-state"
                  unitLabel="customers"
                />
              </div>
              <div className="grid gap-4 lg:grid-cols-2">
                <ReportingBarBreakdown title="Tier requests by status" description="Requests submitted in the selected period." items={data.customers.tierStatus} testId="category-customer-tier-status" />
                <ReportingBarBreakdown title="Tier requests by channel" description="Originating channel for requests." items={data.customers.tierChannels} testId="category-customer-tier-channel" />
              </div>
              <ReportingRecordsTable<CustomerRecord>
                title="Customer records"
                description="Current customer inventory filtered by state and channel. Date filter applies to new-customer metrics only."
                columns={[
                  { id: "customerId", label: "Customer ID", sortValue: (row) => row.customerId, render: (row) => <span className="font-mono text-[10px]">{row.customerId}</span> },
                  { id: "name", label: "Name", sortValue: (row) => row.name, render: (row) => row.name },
                  { id: "state", label: "State", sortValue: (row) => row.state, render: (row) => <BadgeForStatus value={row.state} /> },
                  { id: "tier", label: "Tier", align: "right", sortValue: (row) => row.tier, render: (row) => row.tier },
                  { id: "channel", label: "Channel", render: (row) => <ChannelLabel channel={row.channel} short /> },
                  { id: "created", label: "Created", sortValue: (row) => new Date(row.createdAt).getTime(), render: (row) => formatDate(row.createdAt) },
                ]}
                rows={customerRows}
                searchText={(row) => [row.customerId, row.name, row.state, row.channel].join(" ")}
                filters={
                  <>
                    <div className="space-y-1.5">
                      <Label htmlFor="customer-state-filter">State</Label>
                      <Select id="customer-state-filter" value={customerState} onChange={(event) => setCustomerState(event.target.value as typeof customerState)}>
                        <option value="all">All states</option>
                        <option value="registered">Registered</option>
                        <option value="onboarding">Onboarding</option>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="customer-channel-filter">Channel</Label>
                      <Select id="customer-channel-filter" value={customerChannel} onChange={(event) => setCustomerChannel(event.target.value as typeof customerChannel)}>
                        <option value="all">All channels</option>
                        {TRANSACTION_CHANNELS.map((channel) => <option key={channel.id} value={channel.id}>{channel.label}</option>)}
                      </Select>
                    </div>
                  </>
                }
                detailTitle={(row) => row.name}
                detailFields={(row) => [
                  { label: "Customer ID", value: row.customerId },
                  { label: "Name", value: row.name },
                  { label: "State", value: row.state },
                  { label: "Tier", value: String(row.tier) },
                  { label: "Channel", value: channelLabel(row.channel) },
                  { label: "Created", value: formatDate(row.createdAt) },
                ]}
                testId="customer-records"
                caption="Customer records are illustrative and masked to reporting fields. No sensitive operational profile data is exposed."
              />
            </>
          ) : null}

          {category === "tier-upgrades" ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <ReportingMetricCard title="Total Requests" value={data.tiers.total.toLocaleString("en-GB")} support="Submitted in period" icon={UserRoundCheck} testId="category-tier-total" />
                <ReportingMetricCard title="Approved" value={data.tiers.approved.toLocaleString("en-GB")} support="Illustrative status model" icon={UserRoundCheck} testId="category-tier-approved" />
                <ReportingMetricCard title="Declined" value={data.tiers.declined.toLocaleString("en-GB")} support="Illustrative status model" icon={TriangleAlert} testId="category-tier-declined" />
                <ReportingMetricCard title="Pending Review" value={data.tiers.pending.toLocaleString("en-GB")} support="Illustrative status model" icon={Users} testId="category-tier-pending" />
              </div>
              <ReportingComparisonSection metrics={comparisonMetrics} period={data.period} />
              <div className="grid gap-4 lg:grid-cols-3">
                <div className="lg:col-span-2">
                  <ReportingTrendChart data={data.tiers.trend} title="Tier upgrade requests" description="Requests submitted per day." allowValue={false} unitLabel="requests" showValueSummary={false} testId="category-tier-trend" />
                </div>
                <ReportingBarBreakdown title="Requests by status" description="Status distribution in the selected period." items={data.tiers.byStatus} testId="category-tier-status" />
              </div>
              <ReportingBarBreakdown title="Requests by channel" description="Originating channel for requests." items={data.tiers.byChannel} testId="category-tier-channel" />
              <ReportingRecordsTable<TierUpgradeRequest>
                title="Tier upgrade requests"
                description="Read-only request reporting. Approval actions remain in the operational workflow."
                columns={[
                  { id: "reference", label: "Reference", sortValue: (row) => row.reference, render: (row) => <span className="font-mono text-[10px]">{row.reference}</span> },
                  { id: "customer", label: "Customer", sortValue: (row) => row.customerName, render: (row) => row.customerName },
                  { id: "tier", label: "Tier change", render: (row) => `${row.currentTier} → ${row.requestedTier}` },
                  { id: "channel", label: "Channel", render: (row) => <ChannelLabel channel={row.channel} short /> },
                  { id: "submitted", label: "Submitted", sortValue: (row) => new Date(row.submittedAt).getTime(), render: (row) => formatDate(row.submittedAt) },
                  { id: "status", label: "Status", sortValue: (row) => row.status, render: (row) => <BadgeForStatus value={row.status} /> },
                  { id: "reviewed", label: "Reviewed", render: (row) => row.reviewedAt ? formatDate(row.reviewedAt) : "—" },
                ]}
                rows={tierRows}
                searchText={(row) => [row.reference, row.customerName, row.channel, row.status].join(" ")}
                filters={
                  <>
                    <div className="space-y-1.5">
                      <Label htmlFor="tier-status-filter">Status</Label>
                      <Select id="tier-status-filter" value={tierStatus} onChange={(event) => setTierStatus(event.target.value as typeof tierStatus)}>
                        <option value="all">All statuses</option>
                        {TIER_REQUEST_STATUSES.map((status) => <option key={status.id} value={status.id}>{status.label}</option>)}
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="tier-channel-filter">Channel</Label>
                      <Select id="tier-channel-filter" value={tierChannel} onChange={(event) => setTierChannel(event.target.value as typeof tierChannel)}>
                        <option value="all">All channels</option>
                        {TRANSACTION_CHANNELS.map((channel) => <option key={channel.id} value={channel.id}>{channel.label}</option>)}
                      </Select>
                    </div>
                  </>
                }
                detailTitle={(row) => row.reference}
                detailFields={(row) => [
                  { label: "Reference", value: row.reference },
                  { label: "Customer", value: row.customerName },
                  { label: "Customer ID", value: row.customerId },
                  { label: "Current tier", value: String(row.currentTier) },
                  { label: "Requested tier", value: String(row.requestedTier) },
                  { label: "Channel", value: channelLabel(row.channel) },
                  { label: "Submitted", value: formatDate(row.submittedAt) },
                  { label: "Status", value: row.status },
                  { label: "Reviewed", value: row.reviewedAt ? formatDate(row.reviewedAt) : "—" },
                ]}
                testId="tier-records"
              />
            </>
          ) : null}

          {category === "accounts" ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <ReportingMetricCard title="Total Accounts" value={data.accounts.total.toLocaleString("en-GB")} support="Current snapshot" icon={CreditCard} testId="category-account-total" />
                <ReportingMetricCard title="Active Accounts" value={data.accounts.active.toLocaleString("en-GB")} support="Current snapshot" icon={CreditCard} testId="category-account-active" />
                <ReportingMetricCard title="Inactive Accounts" value={data.accounts.inactive.toLocaleString("en-GB")} support="Current snapshot" icon={CreditCard} testId="category-account-inactive" />
                <ReportingMetricCard title="Accounts Created" value={data.accounts.created.toLocaleString("en-GB")} support="Created in period" icon={Layers3} testId="category-account-created" />
              </div>
              <ReportingComparisonSection metrics={comparisonMetrics} period={data.period} />
              <div className="grid gap-4 lg:grid-cols-3">
                <div className="lg:col-span-2">
                  <ReportingTrendChart data={data.accounts.createdTrend} title="Accounts created" description="New accounts per day." allowValue={false} unitLabel="accounts" showValueSummary={false} testId="category-account-trend" />
                </div>
                <AccountStatusVisual
                  active={data.accounts.active}
                  inactive={data.accounts.inactive}
                  title="Active vs inactive"
                  description="Current account inventory."
                  testId="category-account-status"
                />
              </div>
              <div className="grid gap-4 lg:grid-cols-2">
                <ReportingBarBreakdown title="Accounts by type" description="Current inventory by type." items={data.accounts.byType} testId="category-account-type" />
                <ReportingBarBreakdown title="Accounts by opening channel" description="Where the account record exposes a channel." items={data.accounts.byChannel} testId="category-account-channel" />
              </div>
              <ReportingRecordsTable<AccountRecord>
                title="Account records"
                description="Current account inventory. Account counts are distinct from customer counts."
                columns={[
                  { id: "account", label: "Account", sortValue: (row) => row.accountNumber, render: (row) => <span className="font-mono text-[10px]">{maskAccount(row.accountNumber)}</span> },
                  { id: "customer", label: "Customer", sortValue: (row) => row.customerName, render: (row) => row.customerName },
                  { id: "type", label: "Type", sortValue: (row) => row.type, render: (row) => accountTypeLabel(row.type) },
                  { id: "product", label: "Product", render: (row) => row.productName },
                  { id: "status", label: "Status", sortValue: (row) => row.status, render: (row) => <BadgeForStatus value={row.status} /> },
                  { id: "currency", label: "Currency", render: (row) => row.currency },
                  { id: "created", label: "Created", sortValue: (row) => new Date(row.createdAt).getTime(), render: (row) => formatDate(row.createdAt) },
                  { id: "channel", label: "Opened via", render: (row) => <ChannelLabel channel={row.openedChannel} short /> },
                ]}
                rows={accountRows}
                searchText={(row) => [row.accountNumber, row.customerName, row.productName, row.type, row.status].join(" ")}
                filters={
                  <>
                    <div className="space-y-1.5">
                      <Label htmlFor="account-status-filter">Status</Label>
                      <Select id="account-status-filter" value={accountStatus} onChange={(event) => setAccountStatus(event.target.value as typeof accountStatus)}>
                        <option value="all">All statuses</option>
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="account-type-filter">Type</Label>
                      <Select id="account-type-filter" value={accountType} onChange={(event) => setAccountType(event.target.value as typeof accountType)}>
                        <option value="all">All types</option>
                        {ACCOUNT_TYPES.map((type) => <option key={type.id} value={type.id}>{type.label}</option>)}
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="account-channel-filter">Channel</Label>
                      <Select id="account-channel-filter" value={accountChannel} onChange={(event) => setAccountChannel(event.target.value as typeof accountChannel)}>
                        <option value="all">All channels</option>
                        {TRANSACTION_CHANNELS.map((channel) => <option key={channel.id} value={channel.id}>{channel.label}</option>)}
                      </Select>
                    </div>
                  </>
                }
                detailTitle={(row) => maskAccount(row.accountNumber)}
                detailFields={(row) => [
                  { label: "Account number", value: maskAccount(row.accountNumber) },
                  { label: "Customer", value: row.customerName },
                  { label: "Customer ID", value: row.customerId },
                  { label: "Type", value: accountTypeLabel(row.type) },
                  { label: "Product", value: row.productName },
                  { label: "Status", value: row.status },
                  { label: "Currency", value: row.currency },
                  { label: "Created", value: formatDate(row.createdAt) },
                  { label: "Opened via", value: channelLabel(row.openedChannel) },
                ]}
                testId="account-records"
              />
            </>
          ) : null}

          {category === "products" ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <ReportingMetricCard title="Total Products" value={data.products.total.toLocaleString("en-GB")} support="Current snapshot" icon={Package} testId="category-product-total" />
                <ReportingMetricCard title="Active Products" value={data.products.active.toLocaleString("en-GB")} support="Current snapshot" icon={Package} testId="category-product-active" />
                <ReportingMetricCard title="Inactive Products" value={data.products.inactive.toLocaleString("en-GB")} support="Current snapshot" icon={Package} testId="category-product-inactive" />
                <ReportingMetricCard title="Default Products" value={data.products.default.toLocaleString("en-GB")} support="Current snapshot" icon={Package} testId="category-product-default" />
              </div>
              <ReportingBarBreakdown title="Products by type" description="Current product inventory by type." items={data.products.byType} testId="category-product-type" />
              <ReportingRecordsTable<ProductRecord>
                title="Product configuration"
                description="Illustrative product configuration. Labels follow the brief; the existing CBA product schema must be confirmed."
                columns={[
                  { id: "name", label: "Product name", sortValue: (row) => row.name, render: (row) => row.name },
                  { id: "type", label: "Type", sortValue: (row) => row.type, render: (row) => accountTypeLabel(row.type) },
                  { id: "accounting", label: "Accounting code", render: (row) => <span className="font-mono text-[10px]">{row.accountingCode}</span> },
                  { id: "stamp", label: "Stamp duty", render: (row) => row.stampDutyEnabled ? formatCurrency(row.stampDutyAmountMinor, "NGN") : "Off" },
                  { id: "camf", label: "CAMF", render: (row) => row.camfEnabled ? formatCurrency(row.camfAmountMinor, "NGN") : "Off" },
                  { id: "interest", label: "Interest", render: (row) => row.interestEnabled && row.interestRate !== null ? `${row.interestRate}%` : "Off" },
                  { id: "default", label: "Default", render: (row) => row.isDefault ? "Yes" : "No" },
                  { id: "negative", label: "Negative balance", render: (row) => row.negativeBalanceAllowed ? "Allowed" : "Not allowed" },
                  { id: "documents", label: "Extra documents", render: (row) => row.extraDocumentsRequired ? "Required" : "Not required" },
                  { id: "status", label: "Status", sortValue: (row) => (row.active ? "active" : "inactive"), render: (row) => <BadgeForStatus value={row.active ? "active" : "inactive"} /> },
                  { id: "legacy", label: "Legacy", render: (row) => row.legacy ? "Yes" : "No" },
                ]}
                rows={productRows}
                searchText={(row) => [row.name, row.type, row.accountingCode, row.description].join(" ")}
                filters={
                  <>
                    <div className="space-y-1.5">
                      <Label htmlFor="product-type-filter">Type</Label>
                      <Select id="product-type-filter" value={productType} onChange={(event) => setProductType(event.target.value as typeof productType)}>
                        <option value="all">All types</option>
                        {ACCOUNT_TYPES.map((type) => <option key={type.id} value={type.id}>{type.label}</option>)}
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="product-status-filter">Status</Label>
                      <Select id="product-status-filter" value={productStatus} onChange={(event) => setProductStatus(event.target.value as typeof productStatus)}>
                        <option value="all">All statuses</option>
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                      </Select>
                    </div>
                  </>
                }
                detailTitle={(row) => row.name}
                detailFields={(row) => [
                  { label: "Product name", value: row.name },
                  { label: "Description", value: row.description },
                  { label: "Type", value: accountTypeLabel(row.type) },
                  { label: "Accounting code", value: row.accountingCode },
                  { label: "Stamp duty", value: row.stampDutyEnabled ? formatCurrency(row.stampDutyAmountMinor, "NGN") : "Off" },
                  { label: "CAMF", value: row.camfEnabled ? formatCurrency(row.camfAmountMinor, "NGN") : "Off" },
                  { label: "Interest", value: row.interestEnabled && row.interestRate !== null ? `${row.interestRate}%` : "Off" },
                  { label: "Default", value: row.isDefault ? "Yes" : "No" },
                  { label: "Custom name", value: row.customName || "—" },
                  { label: "Negative balance", value: row.negativeBalanceAllowed ? "Allowed" : "Not allowed" },
                  { label: "Extra documents", value: row.extraDocumentsRequired ? "Required" : "Not required" },
                  { label: "Legacy", value: row.legacy ? "Yes" : "No" },
                  { label: "Status", value: row.active ? "Active" : "Inactive" },
                ]}
                testId="product-records"
              />
            </>
          ) : null}

          {category === "teller-operations" ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {data.teller.operations.map((operation) => (
                  <ReportingMetricCard
                    key={operation.id}
                    title={operation.label}
                    value={operation.count.toLocaleString("en-GB")}
                    support={formatCurrencyTotals(operation.totals)}
                    icon={Building2}
                    testId={`category-teller-${operation.id}`}
                  />
                ))}
              </div>
              <ReportingComparisonSection metrics={comparisonMetrics} period={data.period} />
              <div className="grid gap-4 lg:grid-cols-3">
                <div className="lg:col-span-2">
                  <ReportingTrendChart data={data.teller.trend} title="Teller transaction trends" description="Teller volume and value over the selected period." testId="category-teller-trend" />
                </div>
                <ReportingBarBreakdown title="Operation distribution" description="Teller operations are a breakdown of Teller Transactions." items={data.teller.operations.map((operation) => ({ id: operation.id, label: operation.label, count: operation.count, totals: operation.totals }))} testId="category-teller-distribution" />
              </div>
              <Card>
                <CardContent className="flex flex-wrap items-center justify-between gap-2 p-4">
                  <p className="text-[11px] text-muted-foreground">
                    Teller Operations is not a sixth transaction channel. It is a
                    breakdown of the Teller Transactions channel.
                  </p>
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/reports/transactions/channels/teller?from=${range.dateFrom}&to=${range.dateTo}`}>
                      Open Teller Transactions
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
              <ReportingRecordsTable<ChannelTransaction>
                title="Teller transaction records"
                description="Read-only teller records. Teller or branch identifiers are not present in the current data model."
                columns={[
                  { id: "operation", label: "Operation", sortValue: (row) => row.type, render: (row) => row.type },
                  { id: "reference", label: "Reference", sortValue: (row) => row.reference, render: (row) => <span className="font-mono text-[10px]">{row.reference}</span> },
                  { id: "account", label: "Account", render: (row) => <span className="font-mono text-[10px]">{maskAccount(row.accountNumber)}</span> },
                  { id: "amount", label: "Amount", align: "right", sortValue: (row) => row.amount.minor, render: (row) => formatCurrency(row.amount.minor, row.amount.currency) },
                  { id: "date", label: "Date", sortValue: (row) => new Date(row.timestamp).getTime(), render: (row) => formatDate(row.timestamp) },
                  { id: "status", label: "Status", sortValue: (row) => row.status, render: (row) => <ReportingStatusBadge status={row.status} /> },
                ]}
                rows={tellerRows}
                searchText={(row) => [row.reference, row.type, row.customerName, row.accountNumber].join(" ")}
                filters={
                  <>
                    <div className="space-y-1.5">
                      <Label htmlFor="teller-operation-filter">Operation</Label>
                      <Select id="teller-operation-filter" value={tellerOperation} onChange={(event) => setTellerOperation(event.target.value)}>
                        <option value="all">All operations</option>
                        {data.teller.operations.map((operation) => <option key={operation.id} value={operation.id}>{operation.label}</option>)}
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="teller-status-filter">Status</Label>
                      <Select id="teller-status-filter" value={tellerStatus} onChange={(event) => setTellerStatus(event.target.value as typeof tellerStatus)}>
                        <option value="all">All statuses</option>
                        <option value="successful">Successful</option>
                        <option value="pending">Pending</option>
                        <option value="failed">Failed</option>
                      </Select>
                    </div>
                  </>
                }
                detailTitle={(row) => row.reference}
                detailFields={(row) => [
                  { label: "Operation", value: row.type },
                  { label: "Reference", value: row.reference },
                  { label: "Account", value: maskAccount(row.accountNumber) },
                  { label: "Customer", value: row.customerName },
                  { label: "Amount", value: formatCurrency(row.amount.minor, row.amount.currency) },
                  { label: "Date", value: formatDate(row.timestamp) },
                  { label: "Status", value: row.status },
                ]}
                testId="teller-records"
                caption="Teller or branch identifiers are unavailable in the current data model. No branch breakdown is shown."
              />
            </>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
