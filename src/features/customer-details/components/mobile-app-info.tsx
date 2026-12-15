"use client";

import { useEffect, useState } from "react";
import { Info, Smartphone } from "lucide-react";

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
import { formatDate, formatDateTime } from "@/features/reporting/lib/format";
import type {
  CustomerRecord,
  MobileAppVersionStatus,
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

/**
 * Preserves the existing reporting-focused Mobile App & Device Information
 * card and its data-testid so the Mobile App Versions report deep link still
 * lands on the same reporting information inside the new Overview tab.
 */
export function MobileAppInfoCard({ customerId }: { customerId: string }) {
  const [customer, setCustomer] = useState<CustomerRecord | null>(null);

  useEffect(() => {
    let active = true;
    reportingAdapter
      .getSnapshot()
      .then((snapshot) => {
        if (!active) return;
        setCustomer(
          snapshot.customers.find(
            (entry) => entry.customerId === customerId,
          ) ?? null,
        );
      })
      .catch(() => {
        if (active) setCustomer(null);
      });
    return () => {
      active = false;
    };
  }, [customerId]);

  const appStatus = customer?.mobileApp
    ? getMobileAppVersionStatus(
        customer.mobileApp.platform,
        customer.mobileApp.version,
      )
    : null;

  return (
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
          {customer?.mobileApp ? (
            <VersionStatusBadge status={appStatus ?? "unknown"} />
          ) : (
            <Badge variant="muted">Unavailable</Badge>
          )}
        </div>
        <CardDescription>
          Recorded PayRep mobile app version, build and device details.
          Reporting telemetry, illustrative data.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {customer?.mobileApp ? (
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
                value={getMobileAppPlatformLabel(customer.mobileApp.platform)}
              />
              <Field
                label="Device model"
                value={customer.mobileApp.deviceModel}
              />
              <Field label="OS version" value={customer.mobileApp.osVersion} />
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
                  App version information is missing for this customer. The
                  version, build and last version update are shown as
                  unavailable rather than inferred.
                </p>
              </div>
            ) : null}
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
  );
}
