"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Info, Smartphone } from "lucide-react";

import { PageHeader } from "@/components/shell/page-header";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { reportingAdapter } from "@/features/reporting/adapters";
import {
  getMobileAppPlatformLabel,
  getMobileAppVersionStatus,
} from "@/features/reporting/config/mobile-app";
import { ReportingDetailSkeleton } from "@/features/reporting/components/shared/detail-skeleton";
import { formatDate, formatDateTime, maskPhone } from "@/features/reporting/lib/format";
import type {
  CustomerRecord,
  MobileAppVersionStatus,
  ReportingSnapshot,
} from "@/features/reporting/types";

function VersionStatusBadge({ status }: { status: MobileAppVersionStatus }) {
  if (status === "latest") return <Badge variant="success">Latest</Badge>;
  if (status === "outdated") return <Badge variant="warning">Outdated</Badge>;
  return <Badge variant="muted">Unknown</Badge>;
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
        {label}
      </dt>
      <dd className="mt-0.5 text-[11px] break-words text-foreground">
        {value}
      </dd>
    </div>
  );
}

export function CustomerMobileProfileView({
  customerId,
}: {
  customerId: string;
}) {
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

  const customer: CustomerRecord | null = useMemo(
    () =>
      snapshot?.customers.find((entry) => entry.customerId === customerId) ??
      null,
    [snapshot, customerId],
  );
  const appStatus = customer?.mobileApp
    ? getMobileAppVersionStatus(
        customer.mobileApp.platform,
        customer.mobileApp.version,
      )
    : null;

  return (
    <div className="space-y-6" data-testid="customer-profile">
      <Link
        href="/reports/mobile-app-versions"
        className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        Back to Mobile App Versions
      </Link>

      <PageHeader
        title={customer?.name ?? "Customer Profile"}
        description="Customer identity and recorded mobile app/device information. Reporting-only prototype view; operational customer workflows remain unchanged."
        actions={<Badge variant="warning">Illustrative data</Badge>}
      />

      {loading ? <ReportingDetailSkeleton /> : null}

      {!loading && error ? (
        <Card className="max-w-2xl" role="alert">
          <CardHeader>
            <CardTitle>Unable to load customer profile</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-[12px] text-muted-foreground">{error}</p>
          </CardContent>
        </Card>
      ) : null}

      {!loading && !error && !customer ? (
        <Card className="max-w-2xl">
          <CardHeader>
            <CardTitle>Customer not found</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-[12px] text-muted-foreground">
              No illustrative customer record matches <strong>{customerId}</strong>.
            </p>
          </CardContent>
        </Card>
      ) : null}

      {!loading && !error && customer ? (
        <>
          <Card data-testid="customer-identity">
            <CardHeader className="pb-3">
              <CardTitle>Customer identity</CardTitle>
              <CardDescription>
                Reporting fields only. No balances or operational customer
                actions are shown.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <Field label="Customer name" value={customer.name} />
                <Field label="Customer ID" value={customer.customerId} />
                <Field
                  label="Phone"
                  value={customer.phone ? maskPhone(customer.phone) : "Unavailable"}
                />
                <Field
                  label="Customer state"
                  value={
                    customer.state.charAt(0).toUpperCase() +
                    customer.state.slice(1)
                  }
                />
                <Field label="Tier" value={String(customer.tier)} />
                <Field label="Created" value={formatDate(customer.createdAt)} />
              </dl>
            </CardContent>
          </Card>

          <Card data-testid="customer-mobile-app-info">
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Smartphone
                    className="size-4 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <CardTitle>Mobile App &amp; Device Information</CardTitle>
                </div>
                {customer.mobileApp ? (
                  <VersionStatusBadge status={appStatus ?? "unknown"} />
                ) : (
                  <Badge variant="muted">Unavailable</Badge>
                )}
              </div>
              <CardDescription>
                Recorded PayRep mobile app version, build and device details.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {customer.mobileApp ? (
                <>
                  <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    <Field
                      label="App version"
                      value={customer.mobileApp.version ?? "Unavailable"}
                    />
                    <Field
                      label="Build number"
                      value={customer.mobileApp.buildNumber ?? "Unavailable"}
                    />
                    <Field
                      label="Platform"
                      value={getMobileAppPlatformLabel(
                        customer.mobileApp.platform,
                      )}
                    />
                    <Field
                      label="Device model"
                      value={customer.mobileApp.deviceModel}
                    />
                    <Field
                      label="OS version"
                      value={customer.mobileApp.osVersion}
                    />
                    <Field
                      label="Last seen"
                      value={formatDateTime(customer.mobileApp.lastSeenAt)}
                    />
                    <Field
                      label="Last version update"
                      value={
                        customer.mobileApp.lastVersionUpdateAt
                          ? formatDate(customer.mobileApp.lastVersionUpdateAt)
                          : "Unavailable"
                      }
                    />
                    <Field
                      label="Version status"
                      value={
                        appStatus === "latest"
                          ? "Latest"
                          : appStatus === "outdated"
                            ? "Outdated"
                            : "Unknown"
                      }
                    />
                  </dl>
                  {!customer.mobileApp.version ? (
                    <div className="mt-4 flex items-start gap-2 rounded-md border border-dashed border-border bg-surface-sunken px-3 py-3">
                      <Info
                        className="mt-0.5 size-3.5 shrink-0 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <p className="text-[10px] leading-4 text-muted-foreground">
                        App version information is missing for this customer.
                        The version, build and last version update are shown as
                        unavailable rather than inferred.
                      </p>
                    </div>
                  ) : null}
                  <p className="mt-4 border-t border-border pt-3 text-[10px] leading-4 text-muted-foreground">
                    Transaction failure attribution by app version is not
                    available in the current data model.
                  </p>
                </>
              ) : (
                <div className="rounded-md border border-dashed border-border bg-surface-sunken px-4 py-6 text-center">
                  <p className="text-[12px] font-medium text-foreground">
                    Mobile app information is unavailable
                  </p>
                  <p className="mt-1 text-[10px] leading-4 text-muted-foreground">
                    This customer has no recorded mobile app version or device
                    telemetry. No values are invented.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  );
}
