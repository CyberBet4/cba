"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BadgeCheck,
  TrendingUp,
  TriangleAlert,
  Users,
} from "lucide-react";

import { PageHeader } from "@/components/shell/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { reportingAdapter } from "@/features/reporting/adapters";
import {
  MOBILE_APP_PLATFORMS,
  MOBILE_APP_RELEASES,
} from "@/features/reporting/config/mobile-app";
import { MobileAppCustomerTable } from "@/features/reporting/components/mobile-app/mobile-app-customer-table";
import { ReportingDateFilter } from "@/features/reporting/components/shared/date-filter";
import { ReportingDetailSkeleton } from "@/features/reporting/components/shared/detail-skeleton";
import { ReportingMetricCard } from "@/features/reporting/components/shared/metric-card";
import { ReportingPieBreakdown } from "@/features/reporting/components/shared/pie-breakdown";
import { ReportsSectionTabs } from "@/features/reporting/components/shared/reports-section-tabs";
import {
  computeMobileAppVersionSummary,
  type MobileAppVersionMetric,
} from "@/features/reporting/lib/mobile-app-analytics";
import {
  formatDate,
  formatShortDate,
  getDefaultReportingRange,
} from "@/features/reporting/lib/format";
import type {
  MobileAppPlatform,
  MobileAppVersionStatus,
  ReportingSnapshot,
} from "@/features/reporting/types";

const VERSION_COLORS: Record<MobileAppVersionStatus, string> = {
  latest: "var(--success)",
  outdated: "var(--warning)",
  unknown: "var(--muted-foreground)",
};

const STATUS_LABELS: Record<MobileAppVersionStatus, string> = {
  latest: "Latest",
  outdated: "Outdated",
  unknown: "Unknown",
};

function matchesVersionFilter(
  metric: MobileAppVersionMetric,
  version: string,
) {
  return version === "unknown"
    ? metric.version === null
    : metric.version === version;
}

export function MobileAppVersionsView({
  initialRange,
}: {
  initialRange?: { dateFrom?: string; dateTo?: string };
}) {
  const defaults = getDefaultReportingRange();
  const [range, setRange] = useState({
    dateFrom: initialRange?.dateFrom ?? defaults.dateFrom,
    dateTo: initialRange?.dateTo ?? defaults.dateTo,
  });
  const [platform, setPlatform] = useState<"all" | MobileAppPlatform>("all");
  const [version, setVersion] = useState<"all" | string>("all");
  const [status, setStatus] = useState<"all" | MobileAppVersionStatus>("all");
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
    return computeMobileAppVersionSummary(snapshot.customers, {
      dateFrom: range.dateFrom,
      dateTo: range.dateTo,
      platform,
      version,
      status,
    });
  }, [snapshot, range, platform, version, status]);

  const versionOptions = useMemo(() => {
    const releases =
      platform === "all"
        ? MOBILE_APP_PLATFORMS.flatMap(
            (entry) => MOBILE_APP_RELEASES[entry.id],
          )
        : MOBILE_APP_RELEASES[platform];
    return [
      ...new Set(releases.map((release) => release.version)),
    ];
  }, [platform]);

  const selectedGroupKey = useMemo(() => {
    if (!data || version === "all") return undefined;
    return data.versions.find(
      (entry) =>
        (platform === "all" || entry.platform === platform) &&
        matchesVersionFilter(entry, version),
    )?.id;
  }, [data, platform, version]);

  const versionGroups =
    data?.versions.map((entry) => ({
      key: entry.id,
      label: entry.label,
      values: [
        {
          seriesId: "users",
          value: entry.count,
          color: VERSION_COLORS[entry.status],
          tooltipLines: [
            `${entry.platformLabel} · ${entry.version ?? "Unknown"}`,
            `${entry.count.toLocaleString("en-GB")} users · ${entry.share.toFixed(1)}% adoption`,
            `${STATUS_LABELS[entry.status]} release status`,
          ],
        },
      ],
    })) ?? [];

  const trendGroups =
    data?.trend.map((point) => ({
      key: point.date,
      label: point.label,
      values: [
        {
          seriesId: "latest",
          value: point.latestUsers,
          tooltipLines: [
            `${point.latestUsers.toLocaleString("en-GB")} on latest`,
            `${point.adoption.toFixed(1)}% latest-version adoption`,
          ],
        },
      ],
    })) ?? [];

  const platformItems =
    data?.platforms.map((entry) => ({
      id: entry.platform,
      label: entry.label,
      count: entry.count,
    })) ?? [];

  const selectedVersionAdoption =
    data && data.baseUsers.length > 0
      ? (data.totalUsers / data.baseUsers.length) * 100
      : 0;

  function selectVersion(metric: MobileAppVersionMetric) {
    setPlatform(metric.platform);
    setVersion(metric.version ?? "unknown");
  }

  function changePlatform(next: "all" | MobileAppPlatform) {
    setPlatform(next);
    if (version === "all" || version === "unknown") return;
    const releases =
      next === "all"
        ? MOBILE_APP_PLATFORMS.flatMap(
            (entry) => MOBILE_APP_RELEASES[entry.id],
          )
        : MOBILE_APP_RELEASES[next];
    if (!releases.some((release) => release.version === version)) {
      setVersion("all");
    }
  }

  function resetFilters() {
    setPlatform("all");
    setVersion("all");
    setStatus("all");
  }

  return (
    <div className="space-y-6" data-testid="mobile-app-versions-report">
      <PageHeader
        title="Mobile App Versions"
        description="Monitor PayRep mobile app versions, platform adoption, outdated installations and customer-level device activity. Illustrative prototype data; no live mobile release or device feed is connected."
        actions={<Badge variant="warning">Illustrative data</Badge>}
      />

      <ReportsSectionTabs activeTab="mobile-app-versions" />

      <ReportingDateFilter
        dateFrom={range.dateFrom}
        dateTo={range.dateTo}
        onApply={setRange}
        loading={loading}
      />

      <Card>
        <CardHeader className="pb-3">
          <CardTitle>App filters</CardTitle>
          <CardDescription>
            Platform, version and status filters apply to the overview metrics,
            platform chart, adoption trend and customer list.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="mobile-app-platform">Platform</Label>
              <Select
                id="mobile-app-platform"
                value={platform}
                onChange={(event) =>
                  changePlatform(
                    event.target.value as "all" | MobileAppPlatform,
                  )
                }
              >
                <option value="all">All platforms</option>
                {MOBILE_APP_PLATFORMS.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.label}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mobile-app-version">App version</Label>
              <Select
                id="mobile-app-version"
                value={version}
                onChange={(event) => setVersion(event.target.value)}
              >
                <option value="all">All versions</option>
                {versionOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
                <option value="unknown">Unknown</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mobile-app-status">Version status</Label>
              <Select
                id="mobile-app-status"
                value={status}
                onChange={(event) =>
                  setStatus(
                    event.target.value as "all" | MobileAppVersionStatus,
                  )
                }
              >
                <option value="all">All statuses</option>
                <option value="latest">Latest</option>
                <option value="outdated">Outdated</option>
                <option value="unknown">Unknown</option>
              </Select>
            </div>
            <div className="flex items-end">
              <Button
                type="button"
                variant="secondary"
                onClick={resetFilters}
                className="w-full"
              >
                Reset filters
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {loading ? <ReportingDetailSkeleton /> : null}

      {!loading && error ? (
        <Card className="max-w-2xl" role="alert">
          <CardHeader>
            <CardTitle>Unable to load mobile app versions</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-[12px] text-muted-foreground">{error}</p>
          </CardContent>
        </Card>
      ) : null}

      {!loading && !error && data ? (
        <>
          <section
            aria-labelledby="mobile-app-summary-heading"
            className="space-y-3"
          >
            <div>
              <h2
                id="mobile-app-summary-heading"
                className="text-base font-semibold tracking-[-0.01em] text-foreground"
              >
                App users overview
              </h2>
              <p className="mt-1 text-[12px] text-muted-foreground">
                Recorded mobile-app users with activity in the selected period.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <ReportingMetricCard
                title="Total App Users"
                value={data.totalUsers.toLocaleString("en-GB")}
                support="Recorded mobile-app users"
                icon={Users}
                testId="mobile-app-total-users"
                dataValue={data.totalUsers}
              />
              <ReportingMetricCard
                title="Latest Version Users"
                value={data.latestUsers.toLocaleString("en-GB")}
                support="Using their platform's latest release"
                icon={BadgeCheck}
                testId="mobile-app-latest-users"
                dataValue={data.latestUsers}
              />
              <ReportingMetricCard
                title="Outdated Version Users"
                value={data.outdatedUsers.toLocaleString("en-GB")}
                support="Older recognised releases"
                icon={TriangleAlert}
                testId="mobile-app-outdated-users"
                dataValue={data.outdatedUsers}
              />
              <ReportingMetricCard
                title="Latest Version Adoption"
                value={`${data.latestAdoption.toFixed(1)}%`}
                support="Latest users ÷ recorded app users"
                icon={TrendingUp}
                testId="mobile-app-adoption"
                dataValue={data.latestAdoption.toFixed(2)}
              />
            </div>
          </section>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card
              className="lg:col-span-2"
              data-testid="mobile-app-version-chart-card"
            >
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <CardTitle>Version distribution</CardTitle>
                    <CardDescription>
                      Users by installed version and platform. Select a bar to
                      filter the customer list.
                    </CardDescription>
                  </div>
                  <div className="flex flex-wrap gap-3 text-[10px] text-muted-foreground">
                    {(
                      ["latest", "outdated", "unknown"] as const
                    ).map((key) => (
                      <span
                        key={key}
                        className="inline-flex items-center gap-1.5"
                      >
                        <span
                          aria-hidden="true"
                          className="size-2 rounded-[2px]"
                          style={{ backgroundColor: VERSION_COLORS[key] }}
                        />
                        {STATUS_LABELS[key]}
                      </span>
                    ))}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[10px] text-muted-foreground">
                  <p>
                    {data.baseUsers.length.toLocaleString("en-GB")} recorded app
                    users
                  </p>
                  <p>Bars: customer count</p>
                </div>
                <div className="rounded-lg border border-border bg-surface-sunken/60 px-2 py-3 sm:px-3">
                  <InteractiveBarChart
                    groups={versionGroups}
                    series={[
                      {
                        id: "users",
                        label: "Customers",
                        color: "var(--primary)",
                      },
                    ]}
                    formatValue={(value) =>
                      `${value.toLocaleString("en-GB")} customers`
                    }
                    formatAxis={(value) =>
                      Math.round(value).toLocaleString("en-GB")
                    }
                    ariaLabel={`Mobile app version distribution. ${data.versions
                      .map(
                        (entry) =>
                          `${entry.label}: ${entry.count.toLocaleString("en-GB")} users`,
                      )
                      .join(", ")}.`}
                    height={280}
                    testId="mobile-app-version-chart"
                    onGroupSelect={(key) => {
                      const metric = data.versions.find(
                        (entry) => entry.id === key,
                      );
                      if (metric) selectVersion(metric);
                    }}
                    selectedGroupKey={selectedGroupKey}
                    emptyMessage="No app version data matches the current filters."
                  />
                </div>

                <div className="sr-only">
                  <table>
                    <caption>Mobile app version distribution</caption>
                    <thead>
                      <tr>
                        <th scope="col">Version</th>
                        <th scope="col">Platform</th>
                        <th scope="col">Users</th>
                        <th scope="col">Adoption</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.versions.map((entry) => (
                        <tr key={entry.id}>
                          <th scope="row">{entry.version ?? "Unknown"}</th>
                          <td>{entry.platformLabel}</td>
                          <td>{entry.count}</td>
                          <td>{entry.share.toFixed(1)}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            <ReportingPieBreakdown
              title="Platform distribution"
              description="Recorded app users by mobile platform."
              items={platformItems}
              colors={{
                android: "var(--primary)",
                ios: "var(--muted-foreground)",
              }}
              testId="mobile-app-platform-chart"
              unitLabel="users"
              emptyMessage="No app users match the current filters."
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card
              className="lg:col-span-2"
              data-testid="mobile-app-adoption-trend-card"
            >
              <CardHeader className="pb-2">
                <CardTitle>Latest-version adoption trend</CardTitle>
                <CardDescription>
                  Cumulative customers on their platform&apos;s latest release, based
                  on the last recorded version update.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[10px] text-muted-foreground">
                  <p>
                    {formatShortDate(range.dateFrom)} –{" "}
                    {formatShortDate(range.dateTo)}
                  </p>
                  <p>Bars: latest-version users</p>
                </div>
                <div className="rounded-lg border border-border bg-surface-sunken/60 px-2 py-3 sm:px-3">
                  <InteractiveBarChart
                    groups={trendGroups}
                    series={[
                      {
                        id: "latest",
                        label: "Latest-version users",
                        color: "var(--success)",
                      },
                    ]}
                    formatValue={(value) =>
                      `${value.toLocaleString("en-GB")} users`
                    }
                    formatAxis={(value) =>
                      Math.round(value).toLocaleString("en-GB")
                    }
                    ariaLabel={`Latest mobile app version adoption from ${formatShortDate(range.dateFrom)} to ${formatShortDate(range.dateTo)}.`}
                    height={240}
                    testId="mobile-app-adoption-trend"
                    emptyMessage="No latest-version adoption data in this period."
                  />
                </div>

                <div className="sr-only">
                  <table>
                    <caption>Latest-version adoption trend</caption>
                    <thead>
                      <tr>
                        <th scope="col">Date</th>
                        <th scope="col">Latest users</th>
                        <th scope="col">Adoption</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.trend.map((point) => (
                        <tr key={point.date}>
                          <th scope="row">{point.label}</th>
                          <td>{point.latestUsers}</td>
                          <td>{point.adoption.toFixed(1)}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            <Card data-testid="mobile-app-release-info">
              <CardHeader className="pb-3">
                <CardTitle>Release information</CardTitle>
                <CardDescription>
                  Latest illustrative release for each platform.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {MOBILE_APP_PLATFORMS.map((entry) => {
                    const release = MOBILE_APP_RELEASES[entry.id][0];
                    return (
                      <div
                        key={entry.id}
                        className="rounded-lg border border-border bg-surface-sunken px-3 py-3"
                        data-testid={`mobile-app-release-${entry.id}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[11px] font-medium text-foreground">
                            {entry.label}
                          </p>
                          <Badge variant="success">Latest</Badge>
                        </div>
                        <p className="mt-1 text-lg font-semibold tracking-[-0.02em] tabular-nums text-foreground">
                          {release.version}
                        </p>
                        <p className="mt-0.5 text-[10px] text-muted-foreground">
                          Build {release.buildNumber} · released{" "}
                          {formatDate(release.releasedAt)}
                        </p>
                      </div>
                    );
                  })}
                </div>
                <p className="mt-4 border-t border-border pt-3 text-[10px] leading-4 text-muted-foreground">
                  Android and iOS release versions are tracked independently.
                  These are illustrative fixtures, not a production release
                  feed.
                </p>
              </CardContent>
            </Card>
          </div>

          {version !== "all" ? (
            <Card data-testid="mobile-app-selected-version">
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <CardTitle>
                      Selected version: {version === "unknown" ? "Unknown" : version}
                    </CardTitle>
                    <CardDescription>
                      {platform === "all"
                        ? "All platforms"
                        : MOBILE_APP_PLATFORMS.find(
                            (entry) => entry.id === platform,
                          )?.label}
                    </CardDescription>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setVersion("all")}
                  >
                    Clear version filter
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 sm:grid-cols-5">
                  <div>
                    <p className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                      Users in selection
                    </p>
                    <p className="mt-1 text-lg font-semibold tabular-nums text-foreground">
                      {data.totalUsers.toLocaleString("en-GB")}
                    </p>
                  </div>
                  <div>
                    <p className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                      Adoption
                    </p>
                    <p
                      className="mt-1 text-lg font-semibold tabular-nums text-foreground"
                      data-testid="mobile-app-selected-version-adoption"
                    >
                      {selectedVersionAdoption.toFixed(1)}%
                    </p>
                  </div>
                  <div>
                    <p className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                      Latest
                    </p>
                    <p className="mt-1 text-lg font-semibold tabular-nums text-foreground">
                      {data.latestUsers.toLocaleString("en-GB")}
                    </p>
                  </div>
                  <div>
                    <p className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                      Outdated
                    </p>
                    <p className="mt-1 text-lg font-semibold tabular-nums text-foreground">
                      {data.outdatedUsers.toLocaleString("en-GB")}
                    </p>
                  </div>
                  <div>
                    <p className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                      Unknown
                    </p>
                    <p className="mt-1 text-lg font-semibold tabular-nums text-foreground">
                      {data.unknownUsers.toLocaleString("en-GB")}
                    </p>
                  </div>
                </div>
                <p className="mt-4 border-t border-border pt-3 text-[10px] leading-4 text-muted-foreground">
                  Transaction failure attribution by app version is not
                  available in the current data model, so it is not shown here.
                </p>
              </CardContent>
            </Card>
          ) : null}

          <MobileAppCustomerTable users={data.users} />

          <p className="text-[10px] leading-4 text-muted-foreground">
            Mobile app and device records are illustrative frontend fixtures.
            New customers and updated version/device information will require a
            confirmed mobile-to-backend telemetry contract.
          </p>
        </>
      ) : null}
    </div>
  );
}
