"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";

import { PageHeader } from "@/components/shell/page-header";
import { UserAvatar } from "@/components/shell/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  useAnimatedDialogClose,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  EmptyState,
  Field,
  InlineNotice,
  MetricCard,
  SectionCard,
  StatusBadge,
  textareaClass,
} from "@/features/customer-details/components/shared";
import { usePrototypeSession } from "@/features/auth/hooks/use-prototype-session";
import {
  administratorAccountId,
  BENEFICIARY_ADMINISTRATORS,
  countAdministrativeResetsLast24Hours,
  getKycPolicySnapshot,
  hasPerformAdministrativeResetPermission,
  hasViewVerificationManagementPermission,
  kycVerificationStatusLabel,
  kycVerificationStatusTone,
} from "@/features/customer-details/lib/kyc";
import {
  createKycVerifications,
  getAllKycResets,
  getKycResets,
  performAdministrativeBvnReset,
} from "@/features/customer-details/mock-customer-sections";
import { CUSTOMERS } from "@/features/customer-details/mock-data";
import { formatDateTime } from "@/features/reporting/lib/format";
import { cn } from "@/lib/utils";
import type { KycVerificationRecord } from "@/features/customer-details/types";
import type { KycPolicySnapshot } from "@/features/customer-details/lib/kyc";

interface BvnRow {
  customerId: string;
  customerName: string;
  accountNumber: string;
  maskedIdentifier: string;
  identifierKey: string;
  verification: KycVerificationRecord;
  attemptsUsed: number;
  maxAttempts: number;
  policy: KycPolicySnapshot;
}

const VERIFICATION_TABS = [
  { id: "records", label: "BVN Verification Records" },
  { id: "activity", label: "Administrative Reset Activity" },
] as const;

function defaultBeneficiary(row: BvnRow) {
  const latestNormalReset = [...getKycResets(row.identifierKey)]
    .filter((reset) => reset.resetType === "normal")
    .sort(
      (left, right) =>
        new Date(right.resetAt).getTime() - new Date(left.resetAt).getTime(),
    )[0];
  const previous = latestNormalReset?.resetBy;
  if (
    previous &&
    (BENEFICIARY_ADMINISTRATORS as readonly string[]).includes(previous)
  ) {
    return previous;
  }
  return BENEFICIARY_ADMINISTRATORS[0];
}

export function VerificationManagementView() {
  const session = usePrototypeSession();
  const role = session?.user.role;
  const administrator = session?.user.displayName ?? "System Administrator";
  const administratorAccount = administratorAccountId(administrator);
  const canView = hasViewVerificationManagementPermission(role);
  const canPerform = hasPerformAdministrativeResetPermission(role);

  const [revision, setRevision] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<
    (typeof VERIFICATION_TABS)[number]["id"]
  >("records");
  const [resetTarget, setResetTarget] = useState<BvnRow | null>(null);

  const rows = useMemo<BvnRow[]>(() => {
    void revision;
    return CUSTOMERS.flatMap((customer) =>
      createKycVerifications(customer)
        .filter(
          (verification) =>
            verification.type === "BVN" &&
            !verification.identifierMissing &&
            Boolean(verification.maskedIdentifier) &&
            Boolean(verification.identifierKey),
        )
        .map((verification) => ({
          customerId: customer.id,
          customerName: customer.name,
          accountNumber: customer.accountNumber,
          maskedIdentifier: verification.maskedIdentifier,
          identifierKey: verification.identifierKey,
          verification,
          attemptsUsed: verification.attemptsUsed,
          maxAttempts: verification.maxAttempts,
          policy: getKycPolicySnapshot({
            resets: getKycResets(verification.identifierKey),
          }),
        })),
    );
  }, [revision]);

  const administrativeResets = useMemo(() => {
    void revision;
    return getAllKycResets()
      .filter((reset) => reset.resetType === "administrative")
      .sort(
        (left, right) =>
          new Date(right.resetAt).getTime() - new Date(left.resetAt).getTime(),
      );
  }, [revision]);

  const resetsToday = useMemo(
    () => countAdministrativeResetsLast24Hours(administrativeResets),
    [administrativeResets],
  );

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return rows;
    return rows.filter((row) =>
      `${row.customerName} ${row.customerId} ${row.maskedIdentifier}`
        .toLowerCase()
        .includes(query),
    );
  }, [rows, search]);

  function notify(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(null), 4500);
  }

  function handleResetOnBehalf(
    row: BvnRow,
    beneficiary: string,
    reason: string,
  ) {
    if (!canPerform) {
      return {
        ok: false,
        error: "Only a System Administrator can reset verification limits.",
      };
    }
    const result = performAdministrativeBvnReset({
      identifierKey: row.identifierKey,
      maskedIdentifier: row.maskedIdentifier,
      customerId: row.customerId,
      customerName: row.customerName,
      previousAttempts: row.attemptsUsed,
      reason,
      performedBy: administrator,
      performedByAccountId: administratorAccount,
      onBehalfOf: beneficiary,
      onBehalfOfAccountId: administratorAccountId(beneficiary),
    });
    if (!result.ok || !result.reset) return result;
    setRevision((current) => current + 1);
    notify(
      `BVN attempts reset for ${row.customerName} on behalf of ${beneficiary}. ${result.reset.reference} recorded.`,
    );
    return result;
  }

  if (!canView) {
    return (
      <div className="space-y-5" data-testid="verification-management">
        <PageHeader
          title="Verification Management"
          description="Reset BVN verification attempts on behalf of an administrator."
          actions={<Badge variant="outline">Prototype</Badge>}
        />
        <div className="rounded-xl border border-border bg-card p-5">
          <p className="flex items-center gap-2 text-[13px] font-semibold text-foreground">
            <ShieldCheck
              className="size-4 text-muted-foreground"
              aria-hidden="true"
            />
            Permission required
          </p>
          <p className="mt-1.5 max-w-2xl text-[11px] leading-5 text-muted-foreground">
            Verification Management is available to System Administrators. Your
            current prototype role is{" "}
            <span className="font-medium text-foreground">
              {role ?? "Unassigned"}
            </span>
            .
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5" data-testid="verification-management">
      <PageHeader
        title="Verification Management"
        description="Reset BVN verification attempts on behalf of an administrator."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">{administrator}</Badge>
            <Badge variant="warning">Illustrative data</Badge>
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-2 text-[10px] text-muted-foreground">
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        <Link
          href="/system/branding"
          className="font-medium hover:text-foreground"
        >
          System
        </Link>
        <span>/</span>
        <span className="text-foreground">Verification Management</span>
        <span className="ml-auto">
          Current role: {role ?? "Unassigned"} ·{" "}
          {canPerform
            ? "Reset on behalf enabled"
            : "View only — reset requires System Administrator"}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <MetricCard
          label="Administrative Resets Performed"
          value={administrativeResets.length}
          hint="Recorded by System Administrators"
          testId="admin-reset-metric-total"
        />
        <MetricCard
          label="Resets Today"
          value={resetsToday}
          hint="Administrative resets in the last 24 hours"
          testId="admin-reset-metric-today"
        />
      </div>

      <SectionCard
        title="BVN Verification Records"
        description={
          activeTab === "records"
            ? "Resetting attempts affects the underlying BVN and does not change the normal reset allowance."
            : "Latest resets performed on behalf of an administrator."
        }
        action={
          <Badge variant="outline">
            {activeTab === "records"
              ? `${filteredRows.length} of ${rows.length}`
              : `${administrativeResets.length} reset${
                  administrativeResets.length === 1 ? "" : "s"
                }`}
          </Badge>
        }
        testId="bvn-records-section"
      >
        <div
          role="tablist"
          aria-label="BVN verification views"
          className="mb-4 flex gap-1 overflow-x-auto border-b border-border"
          data-testid="verification-tabs"
        >
          {VERIFICATION_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`verification-tab-${tab.id}`}
              aria-selected={activeTab === tab.id}
              aria-controls={`verification-panel-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              data-testid={`verification-tab-${tab.id}`}
              className={cn(
                "relative -mb-px shrink-0 border-b-2 px-3 py-2.5 text-[12px] font-medium transition-colors focus-visible:ring-[2px] focus-visible:ring-ring/20 focus-visible:outline-none",
                activeTab === tab.id
                  ? "border-foreground text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === "records" ? (
          <div
            role="tabpanel"
            id="verification-panel-records"
            aria-labelledby="verification-tab-records"
          >
            <div className="mb-3 max-w-md space-y-1.5">
              <Label htmlFor="verification-search" className="text-[10px]">
                Search
              </Label>
          <Input
            id="verification-search"
            data-testid="verification-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search customer, ID or masked BVN"
            className="pl-2.5"
          />
        </div>

        {filteredRows.length === 0 ? (
          <EmptyState
            title="No BVN records match your search"
            description="Try a customer name, customer ID or masked BVN."
            testId="verification-empty-state"
          />
        ) : (
          <div className="overflow-x-auto">
            <table
              className="w-full min-w-[760px] text-left text-[10px]"
              data-testid="bvn-records-table"
            >
              <thead>
                <tr className="border-b border-border text-[9px] tracking-[0.05em] text-muted-foreground uppercase">
                  <th className="py-2.5 pr-3 font-medium">Customer</th>
                  <th className="py-2.5 pr-3 font-medium">Customer ID</th>
                  <th className="py-2.5 pr-3 font-medium">Masked BVN</th>
                  <th className="py-2.5 pr-3 text-right font-medium">
                    Attempts Used
                  </th>
                  <th className="py-2.5 pr-3 font-medium">Last Reset</th>
                  <th className="py-2.5 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredRows.map((row) => (
                  <tr
                    key={row.customerId}
                    data-testid={`verification-row-${row.customerId}`}
                    data-identifier-key={row.identifierKey}
                  >
                    <td className="py-2.5 pr-3 align-top">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <UserAvatar
                          name={row.customerName}
                          className="size-7 text-[9px]"
                          testId={`verification-avatar-${row.customerId}`}
                        />
                        <div className="min-w-0">
                          <p className="font-medium text-foreground">
                            {row.customerName}
                          </p>
                          <span
                            className="mt-1 inline-flex"
                            data-testid={`verification-status-${row.customerId}`}
                          >
                            <StatusBadge
                              tone={kycVerificationStatusTone(
                                row.verification.status,
                              )}
                            >
                              {kycVerificationStatusLabel(
                                row.verification.status,
                              )}
                            </StatusBadge>
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 pr-3 align-top tabular-nums text-muted-foreground">
                      {row.customerId}
                    </td>
                    <td className="py-2.5 pr-3 align-top whitespace-nowrap tabular-nums text-muted-foreground">
                      {row.maskedIdentifier}
                    </td>
                    <td
                      className="py-2.5 pr-3 text-right align-top tabular-nums text-foreground"
                      data-testid={`verification-attempts-${row.customerId}`}
                    >
                      {row.attemptsUsed} / {row.maxAttempts}
                    </td>
                    <td
                      className="py-2.5 pr-3 align-top text-muted-foreground"
                      data-testid={`verification-last-reset-${row.customerId}`}
                    >
                      {row.policy.lastReset ? (
                        <span className="whitespace-nowrap tabular-nums text-foreground">
                          {formatDateTime(row.policy.lastReset.resetAt)}
                        </span>
                      ) : (
                        "No resets recorded"
                      )}
                    </td>
                    <td className="py-2.5 text-right align-top">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setResetTarget(row)}
                        disabled={!canPerform}
                        data-testid={`reset-on-behalf-${row.customerId}`}
                      >
                        Reset on Behalf
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-3 text-[9px] leading-4 text-muted-foreground">
          Prototype data only. Resets are shared with Customer Details KYC
          through session-scoped mock state.
        </p>
          </div>
        ) : (
          <div
            role="tabpanel"
            id="verification-panel-activity"
            aria-labelledby="verification-tab-activity"
            data-testid="admin-reset-activity-panel"
          >
            {administrativeResets.length === 0 ? (
              <EmptyState
                title="No administrative resets recorded"
                description="Administrative resets will appear here after a System Administrator resets a BVN on behalf of an administrator."
                testId="admin-reset-activity-empty"
              />
            ) : (
              <ol
                className="divide-y divide-border"
                data-testid="admin-reset-activity-list"
              >
                {administrativeResets.map((reset) => (
                  <li
                    key={reset.id}
                    className="py-2.5 first:pt-0 last:pb-0"
                    data-testid={`admin-reset-activity-${reset.reference}`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 space-y-1">
                        <p className="text-[11px] leading-4 text-foreground">
                          <span className="font-medium">Administrator:</span>{" "}
                          {reset.resetBy}
                        </p>
                        <p className="text-[11px] leading-4 text-foreground">
                          <span className="font-medium">
                            {reset.verificationType}:
                          </span>{" "}
                          <span className="tabular-nums">
                            {reset.maskedIdentifier ?? "Not available"}
                          </span>
                        </p>
                      </div>
                      <Badge variant="outline">Administrative</Badge>
                    </div>
                    <p className="mt-1 text-[10px] leading-4 text-muted-foreground">
                      {formatDateTime(reset.resetAt)}
                      {reset.onBehalfOf
                        ? ` · On behalf of ${reset.onBehalfOf}`
                        : ""}
                    </p>
                    <dl className="mt-1 grid gap-x-4 gap-y-0.5 text-[10px] leading-4 sm:grid-cols-2">
                      <div className="flex flex-wrap gap-x-1">
                        <dt className="font-medium text-foreground">
                          Attempts reset:
                        </dt>{" "}
                        <dd className="tabular-nums text-muted-foreground">
                          {reset.previousAttempts} attempt
                          {reset.previousAttempts === 1 ? "" : "s"}
                        </dd>
                      </div>
                      <div className="flex flex-wrap gap-x-1">
                        <dt className="font-medium text-foreground">
                          Remaining attempts:
                        </dt>{" "}
                        <dd className="tabular-nums text-muted-foreground">
                          {reset.newAttempts}
                        </dd>
                      </div>
                    </dl>
                    <p className="mt-1 text-[10px] leading-4 text-foreground">
                      <span className="font-medium">Reason:</span>{" "}
                      {reset.reason}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}
      </SectionCard>

      {resetTarget ? (
        <ResetOnBehalfDialog
          row={resetTarget}
          canPerform={canPerform}
          onCancel={() => setResetTarget(null)}
          onSubmit={(beneficiary, reason) =>
            handleResetOnBehalf(resetTarget, beneficiary, reason)
          }
        />
      ) : null}

      {toast ? (
        <div
          role="status"
          data-testid="verification-management-toast"
          className="fixed right-4 bottom-4 z-[70] max-w-sm rounded-lg border border-border bg-card px-4 py-3 text-[11px] text-foreground shadow-lg"
        >
          {toast}
        </div>
      ) : null}
    </div>
  );
}

function ResetOnBehalfDialog({
  row,
  canPerform,
  onCancel,
  onSubmit,
}: {
  row: BvnRow;
  canPerform: boolean;
  onCancel: () => void;
  onSubmit: (
    beneficiary: string,
    reason: string,
  ) => { ok: boolean; error?: string };
}) {
  const [beneficiary, setBeneficiary] = useState(() => defaultBeneficiary(row));
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const dialog = useAnimatedDialogClose(onCancel);

  function submit() {
    if (!reason.trim()) {
      setError("Enter the reason for this reset.");
      return;
    }
    const result = onSubmit(beneficiary, reason.trim());
    if (!result.ok) {
      setError(result.error ?? "The reset could not be completed.");
      return;
    }
    dialog.requestClose();
  }

  return (
    <Dialog open={dialog.open} onOpenChange={dialog.onOpenChange}>
      <DialogContent
        className="max-h-[88vh] max-w-lg overflow-y-auto"
        data-testid="reset-on-behalf-dialog"
      >
        <DialogTitle>Reset on Behalf</DialogTitle>
        <DialogDescription>
          Reset this BVN&apos;s verification attempt counter to 0.
        </DialogDescription>

        <div className="mt-3 rounded-lg border border-border bg-surface-sunken px-3 py-2.5">
          <dl className="grid gap-2.5 sm:grid-cols-2">
            <Field label="Customer name">{row.customerName}</Field>
            <Field label="Customer ID">{row.customerId}</Field>
            <Field label="Masked BVN">
              <span className="tabular-nums">{row.maskedIdentifier}</span>
            </Field>
            <Field label="Current attempts">
              <span className="tabular-nums">
                {row.attemptsUsed} of {row.maxAttempts} attempts used
              </span>
            </Field>
            <Field label="Beneficiary administrator" className="sm:col-span-2">
              <Select
                id="reset-on-behalf-beneficiary"
                data-testid="reset-on-behalf-beneficiary"
                value={beneficiary}
                onChange={(event) => {
                  setBeneficiary(event.target.value);
                  setError(null);
                }}
                disabled={!canPerform}
              >
                {BENEFICIARY_ADMINISTRATORS.map((name) => (
                  <option key={name} value={name}>
                    {name} ({administratorAccountId(name)})
                  </option>
                ))}
              </Select>
            </Field>
          </dl>
        </div>

        {!canPerform ? (
          <div className="mt-3">
            <InlineNotice tone="destructive">
              Only a System Administrator can reset verification limits.
            </InlineNotice>
          </div>
        ) : null}

        <div className="mt-4 space-y-1.5">
          <Label htmlFor="reset-on-behalf-reason">Reason</Label>
          <textarea
            id="reset-on-behalf-reason"
            data-testid="reset-on-behalf-reason"
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
              setError(null);
            }}
            placeholder="Enter the reason for this reset."
            className={textareaClass}
            disabled={!canPerform}
          />
          {error ? (
            <p
              className="text-[10px] font-medium text-destructive"
              role="alert"
              data-testid="reset-on-behalf-error"
            >
              {error}
            </p>
          ) : null}
        </div>

        <div className="mt-5 flex justify-end gap-2 border-t border-border pt-4">
          <Button
            type="button"
            variant="secondary"
            onClick={() => dialog.requestClose()}
            data-testid="reset-on-behalf-cancel"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={submit}
            disabled={!canPerform || reason.trim().length === 0}
            data-testid="confirm-reset-on-behalf"
          >
            Confirm Reset
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
