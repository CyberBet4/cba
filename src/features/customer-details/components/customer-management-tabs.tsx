"use client";

import { useMemo, useState } from "react";
import { FileText, Gift, MapPin } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import {
  EmptyState,
  Field,
  InlineNotice,
  SectionCard,
  SideDrawer,
  StatusBadge,
  transactionTone,
} from "@/features/customer-details/components/shared";
import { formatDate, formatDateTime } from "@/features/reporting/lib/format";
import { formatTitleCase } from "@/features/customer-details/lib/format";
import type {
  AddressRecord,
  Customer,
  CustomerAddressesData,
  CustomerDocumentRecord,
  CustomerNotificationsData,
  CustomerSecurityProfile,
  DocumentVerificationStatus,
  BonusStructureRecord,
  NotificationChannel,
} from "@/features/customer-details/types";

function dateOnly(value?: string) {
  if (!value) return "—";
  return formatDate(`${value.slice(0, 10)}T00:00:00`);
}

function documentTone(
  status: DocumentVerificationStatus,
): "success" | "warning" | "destructive" | "muted" {
  if (status === "verified") return "success";
  if (status === "pending") return "warning";
  if (status === "rejected" || status === "expired") return "destructive";
  return "muted";
}

export function DocumentsTab({
  customer,
  documents,
}: {
  customer: Customer;
  documents: CustomerDocumentRecord[];
}) {
  const [status, setStatus] = useState<"all" | DocumentVerificationStatus>("all");
  const [selected, setSelected] = useState<CustomerDocumentRecord | null>(null);
  const filtered = useMemo(
    () =>
      documents.filter(
        (document) => status === "all" || document.status === status,
      ),
    [documents, status],
  );

  return (
    <div className="space-y-4" data-testid="documents-tab">
      <SectionCard
        title="Customer Documents"
        description={`Documents recorded for ${customer.name}. Prototype records only — no file storage or document viewer is connected.`}
        action={<Badge variant="outline">{documents.length} documents</Badge>}
        testId="documents-section"
      >
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div className="w-full space-y-1.5 sm:w-56">
            <Label htmlFor="documents-status-filter" className="text-[10px]">
              Verification status
            </Label>
            <Select
              id="documents-status-filter"
              data-testid="documents-status-filter"
              value={status}
              onChange={(event) =>
                setStatus(event.target.value as typeof status)
              }
            >
              <option value="all">All statuses</option>
              <option value="verified">Verified</option>
              <option value="pending">Pending</option>
              <option value="rejected">Rejected</option>
              <option value="expired">Expired</option>
            </Select>
          </div>
          <p className="text-[10px] text-muted-foreground">
            Showing {filtered.length} of {documents.length} document
            {documents.length === 1 ? "" : "s"}
          </p>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="No documents match the selected filter"
            description="Adjust the verification status filter to view the customer's uploaded documents."
            testId="documents-empty-state"
          />
        ) : (
          <div className="overflow-x-auto">
            <table
              className="w-full min-w-[860px] text-left text-[10px]"
              data-testid="documents-table"
            >
              <thead>
                <tr className="border-b border-border text-[9px] tracking-[0.05em] text-muted-foreground uppercase">
                  <th className="py-2 pr-3 font-medium">Document name</th>
                  <th className="py-2 pr-3 font-medium">Document type</th>
                  <th className="py-2 pr-3 font-medium">Reference</th>
                  <th className="py-2 pr-3 font-medium">Upload date</th>
                  <th className="py-2 pr-3 font-medium">Expiry date</th>
                  <th className="py-2 pr-3 font-medium">Verification status</th>
                  <th className="py-2 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((document) => (
                  <tr
                    key={document.id}
                    data-testid={`document-row-${document.id}`}
                  >
                    <td className="py-2.5 pr-3 align-top font-medium text-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <FileText
                          className="size-3.5 text-muted-foreground"
                          aria-hidden="true"
                        />
                        {document.name}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 align-top text-muted-foreground">
                      {document.documentType}
                    </td>
                    <td className="py-2.5 pr-3 align-top tabular-nums text-muted-foreground">
                      {document.reference}
                    </td>
                    <td className="py-2.5 pr-3 align-top whitespace-nowrap text-muted-foreground">
                      {formatDateTime(document.uploadedAt)}
                    </td>
                    <td className="py-2.5 pr-3 align-top whitespace-nowrap text-muted-foreground">
                      {document.expiryDate ? dateOnly(document.expiryDate) : "No expiry"}
                    </td>
                    <td className="py-2.5 pr-3 align-top">
                      <StatusBadge tone={documentTone(document.status)}>
                        {formatTitleCase(document.status)}
                      </StatusBadge>
                    </td>
                    <td className="py-2.5 text-right align-top">
                      <button
                        type="button"
                        onClick={() => setSelected(document)}
                        data-testid={`view-document-${document.id}`}
                        className="rounded-md border border-border-strong px-2.5 py-1 text-[10px] font-medium text-foreground transition-colors hover:bg-secondary focus-visible:ring-[2px] focus-visible:ring-ring/20 focus-visible:outline-none"
                      >
                        View details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      {selected ? (
        <SideDrawer
          title={selected.name}
          description={`${selected.documentType} · ${selected.reference}`}
          onClose={() => setSelected(null)}
          testId="document-details-drawer"
          footer={(requestClose) => (
            <div className="flex items-center justify-between gap-2">
              <p className="text-[9px] text-muted-foreground">
                Prototype document record · no file attached
              </p>
              <button
                type="button"
                onClick={requestClose}
                className="rounded-md border border-border-strong px-3 py-1.5 text-[10px] font-medium text-foreground hover:bg-secondary"
              >
                Close
              </button>
            </div>
          )}
        >
          <div className="space-y-4">
            <SectionCard
              title="Document details"
              description="Metadata retained for this illustrative customer document."
            >
              <dl className="grid gap-3 sm:grid-cols-2">
                <Field label="Document name">{selected.name}</Field>
                <Field label="Document type">{selected.documentType}</Field>
                <Field label="Document reference">{selected.reference}</Field>
                <Field label="Customer">{customer.name}</Field>
                <Field label="Upload date">
                  {formatDateTime(selected.uploadedAt)}
                </Field>
                <Field label="Expiry date">
                  {selected.expiryDate ? dateOnly(selected.expiryDate) : "No expiry date"}
                </Field>
                <Field label="Verification status">
                  <StatusBadge tone={documentTone(selected.status)}>
                    {formatTitleCase(selected.status)}
                  </StatusBadge>
                </Field>
                <Field label="Verified by">
                  {selected.verifiedBy ?? "Not verified yet"}
                </Field>
              </dl>
              {selected.note ? (
                <div className="mt-3">
                  <InlineNotice>{selected.note}</InlineNotice>
                </div>
              ) : null}
            </SectionCard>
            <InlineNotice>
              The original file is not stored in this frontend prototype and no
              download or upload service is connected. Document actions are
              limited to viewing illustrative metadata.
            </InlineNotice>
          </div>
        </SideDrawer>
      ) : null}
    </div>
  );
}

export function SecurityTab({
  customer,
  security,
}: {
  customer: Customer;
  security: CustomerSecurityProfile;
}) {
  return (
    <div className="space-y-4" data-testid="security-tab">
      <div className="grid gap-4 xl:grid-cols-2">
        <SectionCard
          title="Security overview"
          description={`Recorded authentication and account security information for ${customer.name}.`}
          action={
            <StatusBadge
              tone={
                security.securityStatus === "protected" ? "success" : "warning"
              }
            >
              {security.securityStatus === "protected"
                ? "Protected"
                : "Attention required"}
            </StatusBadge>
          }
          testId="security-overview"
        >
          <dl className="grid gap-3 sm:grid-cols-2">
            <Field label="Security status">
              {security.securityStatus === "protected"
                ? "Protected"
                : "Attention required"}
            </Field>
            <Field label="Two-factor authentication">
              <StatusBadge
                tone={security.twoFactorEnabled ? "success" : "warning"}
              >
                {security.twoFactorEnabled ? "Enabled" : "Disabled"}
              </StatusBadge>
            </Field>
            <Field label="Transaction PIN">
              <StatusBadge tone={security.transactionPinSet ? "success" : "warning"}>
                {security.transactionPinSet ? "Set" : "Not set"}
              </StatusBadge>
            </Field>
            <Field label="Biometric login">
              <StatusBadge
                tone={security.biometricLoginEnabled ? "success" : "muted"}
              >
                {security.biometricLoginEnabled ? "Enabled" : "Disabled"}
              </StatusBadge>
            </Field>
            <Field label="Last password change">
              {formatDateTime(security.lastPasswordChangeAt)}
            </Field>
            <Field label="Last login">
              {formatDateTime(security.lastLoginAt)}
            </Field>
            <Field label="Failed logins (last 30 days)">
              {security.failedLoginAttemptsLast30Days}
            </Field>
            <Field label="Active sessions">
              {security.activeSessions}
            </Field>
          </dl>
          <div className="mt-3">
            <InlineNotice>
              Read-only illustrative data. This prototype does not expose PINs,
              biometric credentials or password-reset controls, and does not
              connect to authentication services.
            </InlineNotice>
          </div>
        </SectionCard>

        <SectionCard
          title="Security activity"
          description="Recent authentication-related events recorded for this customer."
          testId="security-activity"
        >
          {security.activity.length === 0 ? (
            <EmptyState
              title="No security activity"
              description="No security events have been recorded for this customer."
            />
          ) : (
            <ul className="divide-y divide-border">
              {security.activity.map((event) => (
                <li
                  key={event.id}
                  className="flex flex-wrap items-start justify-between gap-2 py-2.5 first:pt-0 last:pb-0"
                  data-testid={`security-activity-${event.id}`}
                >
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-foreground">
                      {event.action}
                      <span className="text-[9px] font-normal text-muted-foreground">
                        · {event.channel}
                      </span>
                    </p>
                    <p className="mt-0.5 text-[9px] text-muted-foreground">
                      {formatDateTime(event.at)}
                      {event.detail ? ` · ${event.detail}` : ""}
                    </p>
                  </div>
                  <StatusBadge tone={transactionTone(event.status)}>
                    {event.status === "successful" ? "Successful" : "Failed"}
                  </StatusBadge>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>
    </div>
  );
}

export function NotificationsTab({
  customer,
  notifications,
  onTogglePreference,
}: {
  customer: Customer;
  notifications: CustomerNotificationsData;
  onTogglePreference: (
    preferenceId: string,
    channel: NotificationChannel,
    enabled: boolean,
  ) => void;
}) {
  const channels: NotificationChannel[] = ["Email", "SMS", "Push", "In-app"];
  return (
    <div className="space-y-4" data-testid="notifications-tab">
      <SectionCard
        title="Notification preferences"
        description={`Choose how ${customer.name} receives notifications. Controls are interactive prototype preferences and are not persisted to a backend.`}
        action={
          <Badge variant="outline">Channels: {channels.join(" · ")}</Badge>
        }
        testId="notification-preferences"
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-[10px]">
            <thead>
              <tr className="border-b border-border text-[9px] tracking-[0.05em] text-muted-foreground uppercase">
                <th className="py-2 pr-3 font-medium">Category</th>
                {channels.map((channel) => (
                  <th
                    key={channel}
                    className="py-2 pr-3 text-center font-medium whitespace-nowrap"
                  >
                    {channel}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {notifications.preferences.map((preference) => (
                <tr key={preference.id}>
                  <td className="py-2.5 pr-3 align-top">
                    <p className="font-medium text-foreground">
                      {preference.category}
                    </p>
                    <p className="mt-0.5 max-w-md text-[9px] leading-4 text-muted-foreground">
                      {preference.description}
                    </p>
                  </td>
                  {channels.map((channel) => (
                    <td
                      key={channel}
                      className="py-2.5 pr-3 text-center align-top"
                    >
                      <Checkbox
                        checked={preference.channels[channel]}
                        onCheckedChange={(checked) =>
                          onTogglePreference(
                            preference.id,
                            channel,
                            checked === true,
                          )
                        }
                        aria-label={`${preference.category} ${channel} notifications`}
                        data-testid={`notification-pref-${preference.id}-${channel.toLowerCase()}`}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[9px] text-muted-foreground">
          Changes update the prototype immediately. In production these
          preferences would be stored by the customer notification service and
          respected by delivery channels.
        </p>
      </SectionCard>

      <SectionCard
        title="Notification history"
        description="Recent outbound notifications and their delivery status."
        action={
          <Badge variant="outline">
            {notifications.history.length} records
          </Badge>
        }
        testId="notification-history"
      >
        {notifications.history.length === 0 ? (
          <EmptyState
            title="No notifications sent"
            description="No notification delivery records are available for this customer."
          />
        ) : (
          <div className="overflow-x-auto">
            <table
              className="w-full min-w-[760px] text-left text-[10px]"
              data-testid="notification-history-table"
            >
              <thead>
                <tr className="border-b border-border text-[9px] tracking-[0.05em] text-muted-foreground uppercase">
                  <th className="py-2 pr-3 font-medium">Notification</th>
                  <th className="py-2 pr-3 font-medium">Channel</th>
                  <th className="py-2 pr-3 font-medium">Destination</th>
                  <th className="py-2 pr-3 font-medium">Sent date</th>
                  <th className="py-2 pr-3 font-medium">Delivery status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {notifications.history.map((record) => (
                  <tr
                    key={record.id}
                    data-testid={`notification-row-${record.id}`}
                  >
                    <td className="py-2.5 pr-3 align-top">
                      <p className="font-medium text-foreground">
                        {record.title}
                      </p>
                      <p className="mt-0.5 text-[9px] text-muted-foreground">
                        {record.message}
                      </p>
                    </td>
                    <td className="py-2.5 pr-3 align-top">
                      <Badge variant="outline">{record.channel}</Badge>
                    </td>
                    <td className="py-2.5 pr-3 align-top break-all text-muted-foreground">
                      {record.destination}
                    </td>
                    <td className="py-2.5 pr-3 align-top whitespace-nowrap text-muted-foreground">
                      {formatDateTime(record.sentAt)}
                    </td>
                    <td className="py-2.5 pr-3 align-top">
                      <StatusBadge tone={transactionTone(record.status)}>
                        {formatTitleCase(record.status)}
                      </StatusBadge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  );
}

export function BonusStructuresTab({
  customer,
  bonusStructures,
}: {
  customer: Customer;
  bonusStructures: BonusStructureRecord[];
}) {
  return (
    <div className="space-y-4" data-testid="bonus-structures-tab">
      <SectionCard
        title="Bonus Structures"
        description={`Illustrative bonus campaigns and structures associated with ${customer.name}.`}
        action={
          <Badge variant="outline">
            {bonusStructures.length} structure
            {bonusStructures.length === 1 ? "" : "s"}
          </Badge>
        }
        testId="bonus-structures-section"
      >
        {bonusStructures.length === 0 ? (
          <EmptyState
            title="No bonus structures"
            description="This customer is not associated with any active or historical bonus structures."
          />
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {bonusStructures.map((bonus) => (
              <article
                key={bonus.id}
                className="rounded-lg border border-border bg-card p-3.5"
                data-testid={`bonus-card-${bonus.id}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-start gap-2">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-sunken text-muted-foreground">
                      <Gift className="size-3.5" aria-hidden="true" />
                    </span>
                    <div>
                      <h4 className="text-[12px] font-semibold text-foreground">
                        {bonus.name}
                      </h4>
                      <p className="mt-0.5 text-[9px] text-muted-foreground">
                        {bonus.type}
                      </p>
                    </div>
                  </div>
                  <Badge
                    variant={
                      bonus.status === "active"
                        ? "success"
                        : bonus.status === "expired"
                          ? "muted"
                          : "outline"
                    }
                  >
                    {formatTitleCase(bonus.status)}
                  </Badge>
                </div>
                <p className="mt-3 text-[10px] leading-4 text-muted-foreground">
                  {bonus.summary}
                </p>
                <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-border pt-2.5">
                  <Field label="Bonus value">{bonus.value}</Field>
                  <Field label="Applicable dates">
                    {dateOnly(bonus.startDate)} –{" "}
                    {bonus.endDate ? dateOnly(bonus.endDate) : "Open ended"}
                  </Field>
                  {bonus.qualification ? (
                    <Field label="Qualification" className="col-span-2">
                      {bonus.qualification}
                    </Field>
                  ) : null}
                </dl>
              </article>
            ))}
          </div>
        )}
        <p className="mt-3 text-[9px] text-muted-foreground">
          Illustrative data only. No bonus accrual or payout is calculated by
          this prototype.
        </p>
      </SectionCard>
    </div>
  );
}

function AddressBlock({ address }: { address: AddressRecord }) {
  return (
    <address className="text-[11px] leading-5 not-italic text-foreground">
      {address.line1}
      <br />
      {address.line2 ? (
        <>
          {address.line2}
          <br />
        </>
      ) : null}
      {address.city}, {address.state}
      <br />
      {address.country}
      {address.postalCode ? ` · ${address.postalCode}` : ""}
    </address>
  );
}

export function AddressUpdatesTab({
  customer,
  addresses,
}: {
  customer: Customer;
  addresses: CustomerAddressesData;
}) {
  return (
    <div className="space-y-4" data-testid="address-updates-tab">
      <div className="grid gap-4 xl:grid-cols-2">
        <SectionCard
          title="Current address"
          description={`Residential address recorded for ${customer.name}.`}
          action={
            <StatusBadge
              tone={
                addresses.updateStatus === "verified" ? "success" : "warning"
              }
            >
              {addresses.updateStatus === "verified"
                ? "Verified"
                : "Pending verification"}
            </StatusBadge>
          }
          testId="current-address"
          className="min-w-0"
        >
          <div className="flex items-start gap-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-sunken text-muted-foreground">
              <MapPin className="size-3.5" aria-hidden="true" />
            </span>
            <div>
              <AddressBlock address={addresses.current} />
              <p className="mt-2 text-[9px] text-muted-foreground">
                Effective from {dateOnly(addresses.current.effectiveFrom)} ·
                Last updated {formatDateTime(addresses.lastUpdatedAt)}
              </p>
            </div>
          </div>
        </SectionCard>

        <SectionCard
          title="Previous addresses"
          description="Historical addresses retained on the customer record."
          testId="previous-addresses"
          className="min-w-0"
        >
          {addresses.previous.length === 0 ? (
            <EmptyState
              title="No previous addresses"
              description="No earlier residential addresses are recorded for this customer."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] text-left text-[10px]">
                <thead>
                  <tr className="border-b border-border text-[9px] tracking-[0.05em] text-muted-foreground uppercase">
                    <th className="py-2 pr-3 font-medium">Address</th>
                    <th className="py-2 pr-3 font-medium">Effective period</th>
                    <th className="py-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {addresses.previous.map((address) => (
                    <tr key={address.id} data-testid={`previous-address-${address.id}`}>
                      <td className="py-2.5 pr-3 align-top">
                        <p className="font-medium text-foreground">
                          {address.line1}
                          {address.line2 ? `, ${address.line2}` : ""}
                        </p>
                        <p className="mt-0.5 text-[9px] text-muted-foreground">
                          {address.city}, {address.state}, {address.country}
                        </p>
                      </td>
                      <td className="py-2.5 pr-3 align-top whitespace-nowrap text-muted-foreground">
                        {dateOnly(address.effectiveFrom)} –{" "}
                        {address.effectiveTo
                          ? dateOnly(address.effectiveTo)
                          : "Present"}
                      </td>
                      <td className="py-2.5 align-top">
                        <Badge variant="muted">Previous</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SectionCard>
      </div>

      <SectionCard
        title="Address activity history"
        description="Address update and confirmation events for this customer."
        testId="address-history"
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-[10px]">
            <thead>
              <tr className="border-b border-border text-[9px] tracking-[0.05em] text-muted-foreground uppercase">
                <th className="py-2 pr-3 font-medium">Date and time</th>
                <th className="py-2 pr-3 font-medium">Action</th>
                <th className="py-2 pr-3 font-medium">Update status</th>
                <th className="py-2 pr-3 font-medium">Changed by</th>
                <th className="py-2 font-medium">Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {addresses.activity.map((entry) => (
                <tr key={entry.id} data-testid={`address-activity-${entry.id}`}>
                  <td className="py-2.5 pr-3 align-top whitespace-nowrap text-muted-foreground">
                    {formatDateTime(entry.at)}
                  </td>
                  <td className="py-2.5 pr-3 align-top font-medium text-foreground">
                    {entry.action}
                  </td>
                  <td className="py-2.5 pr-3 align-top">
                    <StatusBadge
                      tone={
                        entry.status === "verified"
                          ? "success"
                          : entry.status === "pending"
                            ? "warning"
                            : "destructive"
                      }
                    >
                      {formatTitleCase(entry.status)}
                    </StatusBadge>
                  </td>
                  <td className="py-2.5 pr-3 align-top text-muted-foreground">
                    {entry.changedBy}
                  </td>
                  <td className="py-2.5 align-top text-muted-foreground">
                    {entry.note ?? "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}
