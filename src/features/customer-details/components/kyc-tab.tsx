"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  Eye,
  History,
  Loader2,
  MoreHorizontal,
  RotateCcw,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Field,
  InlineNotice,
  SectionCard,
  SideDrawer,
  StatusBadge,
} from "@/features/customer-details/components/shared";
import { textareaClass } from "@/features/customer-details/components/shared";
import { formatDateTime } from "@/features/reporting/lib/format";
import { cn } from "@/lib/utils";
import {
  getKycExceptionApprovals,
  getKycResets,
} from "@/features/customer-details/mock-customer-sections";
import {
  KYC_MAX_NORMAL_RESETS,
  KYC_RESET_WINDOW_HOURS,
  getKycPolicySnapshot,
  hasPerformVerificationLookupPermission,
  hasResetVerificationLimitPermission,
  hasUpdateVerificationInformationPermission,
  kycVerificationStatusLabel,
  kycVerificationStatusTone,
  resetLimitReachedMessage,
} from "@/features/customer-details/lib/kyc";
import {
  VERIFICATION_LOOKUP_FAILURE,
  validateVerificationIdentifier,
} from "@/features/customer-details/lib/kyc-verification";
import type { KycLookupResult } from "@/features/customer-details/lib/kyc-verification";
import type {
  Customer,
  KycExceptionApproval,
  KycResetRecord,
  KycVerificationRecord,
  VerificationType,
} from "@/features/customer-details/types";

export interface KycResetResult {
  ok: boolean;
  error?: string;
  reset?: KycResetRecord;
  exceptionConsumed?: KycExceptionApproval;
}

export interface KycResetRequestResult {
  ok: boolean;
  error?: string;
  request?: KycExceptionApproval;
  existingPending?: KycExceptionApproval;
}

type KycPolicy = ReturnType<typeof getKycPolicySnapshot>;

function usePolicyFor(verification: KycVerificationRecord, revision: number) {
  return useMemo<KycPolicy>(() => {
    void revision;
    return getKycPolicySnapshot({
      resets: getKycResets(verification.identifierKey),
      approvals: getKycExceptionApprovals(verification.identifierKey),
    });
  }, [verification.identifierKey, revision]);
}

function remainingAttempts(verification: KycVerificationRecord) {
  return Math.max(0, verification.maxAttempts - verification.attemptsUsed);
}

function lastLookup(verification: KycVerificationRecord) {
  return [...verification.lookupHistory].sort(
    (left, right) =>
      new Date(right.lookupAt).getTime() - new Date(left.lookupAt).getTime(),
  )[0];
}

function verificationTitle(type: VerificationType) {
  return `${type} Verification`;
}

export function KycTab({
  customer,
  verifications,
  role,
  revision,
  onResetVerification,
  onVerifyIdentifier,
  onRequestAdditionalReset,
}: {
  customer: Customer;
  verifications: KycVerificationRecord[];
  role?: string;
  revision: number;
  onResetVerification: (
    verification: KycVerificationRecord,
    reason: string,
  ) => KycResetResult;
  onVerifyIdentifier: (
    verificationType: VerificationType,
    rawIdentifier: string,
  ) => Promise<KycLookupResult>;
  onRequestAdditionalReset: (
    verification: KycVerificationRecord,
    reason: string,
  ) => KycResetRequestResult;
}) {
  const canResetPermission = hasResetVerificationLimitPermission(role);
  const canUpdatePermission = hasUpdateVerificationInformationPermission(role);
  const canLookupPermission = hasPerformVerificationLookupPermission(role);
  const canVerifyWorkflow = canUpdatePermission && canLookupPermission;

  const [detailsFor, setDetailsFor] =
    useState<KycVerificationRecord | null>(null);
  const [lookupFor, setLookupFor] = useState<KycVerificationRecord | null>(
    null,
  );
  const [resetHistoryFor, setResetHistoryFor] =
    useState<KycVerificationRecord | null>(null);
  const [resetDialog, setResetDialog] = useState<{
    verification: KycVerificationRecord;
    policy: KycPolicy;
  } | null>(null);
  const [verifyType, setVerifyType] = useState<VerificationType | null>(null);
  const [requestTarget, setRequestTarget] = useState<VerificationType | null>(
    null,
  );
  const [reason, setReason] = useState("");
  const [resetError, setResetError] = useState<string | null>(null);

  const policies = useMemo(() => {
    void revision;
    return new Map(
      verifications.map((verification) => [
        verification.type,
        getKycPolicySnapshot({
          resets: getKycResets(verification.identifierKey),
          approvals: getKycExceptionApprovals(verification.identifierKey),
        }),
      ]),
    );
  }, [verifications, revision]);

  function openResetDialog(
    verification: KycVerificationRecord,
    policy: KycPolicy,
  ) {
    setReason("");
    setResetError(null);
    setResetDialog({ verification, policy });
  }

  function submitReset() {
    if (!resetDialog) return;
    const result = onResetVerification(
      resetDialog.verification,
      reason.trim(),
    );
    if (!result.ok) {
      setResetError(result.error ?? "The verification limit could not be reset.");
      return;
    }
    setResetDialog(null);
    setReason("");
    setResetError(null);
  }

  return (
    <div className="space-y-4" data-testid="kyc-tab" data-revision={revision}>
      <SectionCard
        title="KYC Details"
        description={`BVN and NIN verification management for ${customer.name}. Lookup attempts and reset counts are tracked separately for each verification type.`}
        action={
          <Badge variant={canResetPermission ? "outline" : "warning"}>
            {canResetPermission
              ? "Reset Verification Limit permission granted"
              : "Reset permission required"}
          </Badge>
        }
        testId="kyc-details-panel"
      >
        <div className="grid gap-3 xl:grid-cols-2">
          {verifications.map((verification) => {
            const policy = policies.get(verification.type)!;
            const title = verificationTitle(verification.type);
            const identifierPresent =
              !verification.identifierMissing &&
              Boolean(verification.maskedIdentifier);
            const resetAllowed =
              canResetPermission && identifierPresent && policy.canReset;
            const updateLabel = `${identifierPresent ? "Update" : "Add"} ${verification.type}`;
            const identifierRequests = identifierPresent
              ? [...getKycExceptionApprovals(verification.identifierKey)].sort(
                  (left, right) =>
                    new Date(right.requestedAt).getTime() -
                    new Date(left.requestedAt).getTime(),
                )
              : [];
            const pendingRequest = identifierRequests.find(
              (request) => request.status === "pending",
            );
            const latestRequest = identifierRequests[0];
            return (
              <article
                key={verification.type}
                className="rounded-lg border border-border bg-card p-3.5"
                data-testid={`kyc-record-${verification.type.toLowerCase()}`}
                data-verification-type={verification.type}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h4 className="text-[12px] font-semibold text-foreground">
                        {title}
                      </h4>
                      <StatusBadge
                        tone={kycVerificationStatusTone(verification.status)}
                      >
                        {kycVerificationStatusLabel(verification.status)}
                      </StatusBadge>
                    </div>
                    <p
                      className="mt-1 text-[13px] font-semibold tracking-[0.02em] tabular-nums text-foreground"
                      data-testid={`kyc-masked-${verification.type.toLowerCase()}`}
                    >
                      {identifierPresent
                        ? verification.maskedIdentifier
                        : "Not provided"}
                    </p>
                    <p className="mt-0.5 text-[9px] text-muted-foreground">
                      {identifierPresent
                        ? `${verification.type} record · identifier masked for privacy`
                        : `No ${verification.type} recorded for this customer.`}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => setVerifyType(verification.type)}
                      disabled={!canVerifyWorkflow}
                      title={
                        canVerifyWorkflow
                          ? updateLabel
                          : "Your role does not include permission to update verification information and perform verification lookups."
                      }
                      data-testid={`kyc-update-${verification.type.toLowerCase()}`}
                    >
                      {updateLabel}
                    </Button>
                    <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        data-testid={`kyc-actions-${verification.type.toLowerCase()}`}
                        aria-label={`Actions for ${verification.type} verification`}
                      >
                        <MoreHorizontal className="size-3.5" aria-hidden="true" />
                        Actions
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel className="text-[9px] tracking-[0.06em] text-muted-foreground uppercase">
                        {verification.type} verification
                      </DropdownMenuLabel>
                      <DropdownMenuItem
                        onSelect={() => setDetailsFor(verification)}
                        data-testid={`kyc-action-details-${verification.type.toLowerCase()}`}
                      >
                        <Eye />
                        View Verification Details
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onSelect={() => setLookupFor(verification)}
                        data-testid={`kyc-action-lookup-${verification.type.toLowerCase()}`}
                      >
                        <Clock3 />
                        View Lookup History
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onSelect={() => setResetHistoryFor(verification)}
                        data-testid={`kyc-action-reset-history-${verification.type.toLowerCase()}`}
                      >
                        <History />
                        View Reset History
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        disabled={!resetAllowed}
                        onSelect={() => {
                          if (resetAllowed) openResetDialog(verification, policy);
                        }}
                        data-testid={`kyc-action-reset-${verification.type.toLowerCase()}`}
                      >
                        <RotateCcw />
                        Reset Verification Limit
                      </DropdownMenuItem>
                      {!resetAllowed ? (
                        <DropdownMenuLabel className="pt-0 text-[9px] leading-4 font-normal text-muted-foreground">
                          {!canResetPermission
                            ? "Your role does not include the Reset Verification Limit permission."
                            : !identifierPresent
                              ? `Add a ${verification.type} identifier before resetting verification limits.`
                              : policy.normalLimitReached
                                ? "Reset limit reached. System Administrator approval is required."
                                : "Reset is unavailable for this record."}
                        </DropdownMenuLabel>
                      ) : null}
                    </DropdownMenuContent>
                  </DropdownMenu>
                  </div>
                </div>

                <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5 sm:grid-cols-4">
                  <Field label="Attempts used">
                    <span className="tabular-nums">
                      {verification.attemptsUsed} / {verification.maxAttempts}
                    </span>
                  </Field>
                  <Field label="Remaining attempts">
                    <span className="tabular-nums">
                      {remainingAttempts(verification)}
                    </span>
                  </Field>
                  <Field label="Successful resets">
                    <span className="tabular-nums">
                      {policy.totalSuccessfulResets}
                    </span>
                  </Field>
                  <Field label="Last reset date">
                    {policy.lastReset
                      ? formatDateTime(policy.lastReset.resetAt)
                      : "No resets recorded"}
                  </Field>
                </dl>

                {policy.normalLimitReached ? (
                  <div
                    className="mt-3 rounded-md border border-warning-border bg-warning-soft px-3 py-2.5 text-warning"
                    data-testid={`kyc-limit-reached-${verification.type.toLowerCase()}`}
                  >
                    <div className="flex items-start gap-2">
                      <AlertTriangle
                        className="mt-0.5 size-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold">
                          Reset limit reached
                        </p>
                        <p className="mt-0.5 text-[9px] leading-4">
                          {resetLimitReachedMessage(verification.type)}
                        </p>
                        {policy.lastReset ? (
                          <p className="mt-1 text-[9px] leading-4">
                            Most recent reset:{" "}
                            <span className="font-medium">
                              {policy.lastReset.reference}
                            </span>{" "}
                            · {formatDateTime(policy.lastReset.resetAt)} ·{" "}
                            {policy.lastReset.resetBy}
                          </p>
                        ) : null}
                        {policy.nextNormalAllowanceAt ? (
                          <p className="mt-0.5 text-[9px] leading-4">
                            Normal reset allowance becomes available again at{" "}
                            <span className="font-medium">
                              {formatDateTime(policy.nextNormalAllowanceAt)}
                            </span>{" "}
                            (rolling {KYC_RESET_WINDOW_HOURS}-hour window).
                          </p>
                        ) : null}
                      </div>
                    </div>
                    {policy.approvedException ? (
                      <div
                        className="mt-2 rounded border border-warning-border bg-card/60 px-2.5 py-2 text-[9px] leading-4 text-foreground"
                        data-testid={`kyc-exception-available-${verification.type.toLowerCase()}`}
                      >
                        <span className="font-medium">
                          Approved exception available:{" "}
                          {policy.approvedException.reference}
                        </span>{" "}
                        · approved by{" "}
                        {policy.approvedException.approvedBy ?? "System Administrator"}{" "}
                        ({policy.approvedException.approvedByAccountId ?? "—"}) on{" "}
                        {policy.approvedException.approvedAt
                          ? formatDateTime(policy.approvedException.approvedAt)
                          : "—"}.
                        This approval grants exactly one additional reset and
                        does not reset attempts automatically. The separate
                        Reset Verification Limit action consumes it.
                      </div>
                    ) : (
                      <p className="mt-1.5 text-[9px] leading-4">
                        No approved exception is available. A System
                        Administrator must approve an exception in System
                        Administration before an additional reset can be
                        performed.
                      </p>
                    )}
                    {pendingRequest ? (
                      <div
                        className="mt-2 rounded border border-warning-border bg-card/60 px-2.5 py-2 text-[9px] leading-4 text-foreground"
                        data-testid={`kyc-request-pending-${verification.type.toLowerCase()}`}
                      >
                        <span className="font-medium">
                          Additional reset request pending:{" "}
                          {pendingRequest.requestReference}
                        </span>{" "}
                        · requested by {pendingRequest.requestedBy} on{" "}
                        {formatDateTime(pendingRequest.requestedAt)}. A System
                        Administrator must review this request. A duplicate
                        pending request cannot be submitted for the same BVN.
                      </div>
                    ) : null}
                    {!pendingRequest &&
                    !policy.approvedException &&
                    latestRequest?.status === "rejected" ? (
                      <div
                        className="mt-2 rounded border border-warning-border bg-card/60 px-2.5 py-2 text-[9px] leading-4 text-foreground"
                        data-testid={`kyc-request-rejected-${verification.type.toLowerCase()}`}
                      >
                        <span className="font-medium">
                          Additional reset request rejected:{" "}
                          {latestRequest.requestReference}
                        </span>{" "}
                        · {latestRequest.rejectionReason ?? "No rejection reason recorded."}
                      </div>
                    ) : null}
                    {!pendingRequest &&
                    !policy.approvedException &&
                    latestRequest?.status === "consumed" ? (
                      <div
                        className="mt-2 rounded border border-warning-border bg-card/60 px-2.5 py-2 text-[9px] leading-4 text-foreground"
                        data-testid={`kyc-request-consumed-${verification.type.toLowerCase()}`}
                      >
                        <span className="font-medium">
                          Additional reset approval consumed:{" "}
                          {latestRequest.approvalReference ?? latestRequest.reference}
                        </span>{" "}
                        · request {latestRequest.requestReference} · reset{" "}
                        {latestRequest.consumedByResetReference ?? "—"}. The
                        approval is single-use and cannot be reused.
                      </div>
                    ) : null}
                    {verification.type === "BVN" &&
                    canResetPermission &&
                    !pendingRequest &&
                    !policy.approvedException ? (
                      <div className="mt-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setRequestTarget("BVN")}
                          data-testid="kyc-request-additional-reset-bvn"
                        >
                          Request Additional Reset
                        </Button>
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <p className="mt-3 text-[9px] leading-4 text-muted-foreground">
                    Normal reset allowance: {policy.normalResetsLast24h} of{" "}
                    {KYC_MAX_NORMAL_RESETS} used in the last{" "}
                    {KYC_RESET_WINDOW_HOURS} hours.
                    {!canResetPermission
                      ? " Your role cannot execute resets."
                      : ""}
                  </p>
                )}
              </article>
            );
          })}
        </div>
        <p className="mt-3 text-[9px] leading-4 text-muted-foreground">
          Policy: maximum {KYC_MAX_NORMAL_RESETS} successful normal resets per
          BVN/NIN within a rolling {KYC_RESET_WINDOW_HOURS}-hour period, applied
          to the underlying identifier across customer records. Prototype data
          only — no production KYC service is connected.
        </p>
      </SectionCard>

      {detailsFor ? (
        <KycDetailsDrawer
          verification={detailsFor}
          customer={customer}
          revision={revision}
          onClose={() => setDetailsFor(null)}
        />
      ) : null}
      {lookupFor ? (
        <KycLookupHistoryDrawer
          verification={lookupFor}
          customer={customer}
          onClose={() => setLookupFor(null)}
        />
      ) : null}
      {resetHistoryFor ? (
        <KycResetHistoryDrawer
          verification={resetHistoryFor}
          customer={customer}
          revision={revision}
          onClose={() => setResetHistoryFor(null)}
        />
      ) : null}

      {resetDialog ? (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) {
              setResetDialog(null);
              setResetError(null);
            }
          }}
        >
          <DialogContent
            className="max-h-[88vh] max-w-xl overflow-y-auto"
            data-testid="kyc-reset-dialog"
          >
            <DialogTitle>
              Reset {resetDialog.verification.type} Verification Limit
            </DialogTitle>
            <DialogDescription>
              After confirmation, the verification attempt counter will reset
              to 0. Previous lookup and reset records will be preserved.
            </DialogDescription>

            <div
              className="mt-3 rounded-lg border border-border bg-surface-sunken px-3 py-2.5"
              data-testid="kyc-reset-customer"
            >
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[11px]">
                <span className="font-semibold text-foreground">
                  {customer.name}
                </span>
                <span className="text-muted-foreground" aria-hidden="true">
                  ·
                </span>
                <span className="font-medium text-foreground">
                  {resetDialog.verification.type} Verification
                </span>
                <span
                  className="tabular-nums text-muted-foreground"
                  data-testid="kyc-reset-masked-identifier"
                >
                  {resetDialog.verification.maskedIdentifier}
                </span>
                <StatusBadge
                  tone={kycVerificationStatusTone(
                    resetDialog.verification.status,
                  )}
                >
                  {kycVerificationStatusLabel(
                    resetDialog.verification.status,
                  )}
                </StatusBadge>
              </div>
            </div>

            <VerificationAttemptsProgress
              used={resetDialog.verification.attemptsUsed}
              max={resetDialog.verification.maxAttempts}
            />

            <div
              className="mt-3 grid grid-cols-2 gap-2.5"
              data-testid="kyc-reset-stats"
            >
              <div className="rounded-lg border border-border bg-surface-sunken px-3 py-2.5">
                <p className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                  Total successful resets
                </p>
                <p
                  className="mt-1 text-[13px] font-semibold tabular-nums text-foreground"
                  data-testid="kyc-total-resets"
                >
                  {resetDialog.policy.totalSuccessfulResets}
                </p>
              </div>
              <div className="rounded-lg border border-border bg-surface-sunken px-3 py-2.5">
                <p className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                  Resets within last 24 hours
                </p>
                <p
                  className="mt-1 text-[13px] font-semibold tabular-nums text-foreground"
                  data-testid="kyc-resets-24h"
                >
                  {resetDialog.policy.resetsLast24h} of{" "}
                  {KYC_MAX_NORMAL_RESETS}
                </p>
              </div>
            </div>

            {resetDialog.policy.canNormalReset ? (
              <div className="mt-3">
                <InlineNotice>
                  This will use one normal reset from the allowance of{" "}
                  {KYC_MAX_NORMAL_RESETS} successful resets per{" "}
                  {KYC_RESET_WINDOW_HOURS} hours.
                </InlineNotice>
              </div>
            ) : resetDialog.policy.approvedException ? (
              <div className="mt-3 space-y-2">
                <InlineNotice tone="warning">
                  The normal reset limit is reached. Confirming this reset will
                  consume the approved exception{" "}
                  {resetDialog.policy.approvedException.reference} (approved by{" "}
                  {resetDialog.policy.approvedException.approvedBy ??
                    "System Administrator"}
                  ). Each
                  approval grants exactly one additional reset and is consumed
                  once; it will be linked to the resulting reset record.
                </InlineNotice>
              </div>
            ) : (
              <div className="mt-3">
                <InlineNotice tone="warning">
                  Reset limit reached.{" "}
                  {resetLimitReachedMessage(
                    resetDialog.verification.type,
                  )}
                </InlineNotice>
              </div>
            )}

            <div className="mt-4 space-y-1.5">
              <Label htmlFor="kyc-reset-reason">Reason for reset</Label>
              <textarea
                id="kyc-reset-reason"
                data-testid="kyc-reset-reason"
                value={reason}
                onChange={(event) => {
                  setReason(event.target.value);
                  setResetError(null);
                }}
                placeholder="Enter the reason for resetting this verification limit."
                className={textareaClass}
              />
              {reason.trim().length === 0 ? (
                <p className="text-[10px] text-muted-foreground">
                  A reason is required before the reset can be confirmed.
                </p>
              ) : null}
            </div>

            {!canResetPermission ? (
              <div className="mt-3">
                <InlineNotice tone="destructive">
                  Your role does not include the Reset Verification Limit
                  permission. A System Administrator must perform this action.
                </InlineNotice>
              </div>
            ) : null}
            {resetError ? (
              <div className="mt-3">
                <InlineNotice tone="destructive" testId="kyc-reset-error">
                  {resetError}
                </InlineNotice>
              </div>
            ) : null}

            <div className="mt-5 flex justify-end gap-2 border-t border-border pt-4">
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setResetDialog(null);
                  setResetError(null);
                }}
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={submitReset}
                disabled={
                  !canResetPermission || reason.trim().length === 0
                }
                data-testid="confirm-kyc-reset"
              >
                Confirm Reset
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      ) : null}

      {verifyType
        ? (() => {
            const verification = verifications.find(
              (entry) => entry.type === verifyType,
            );
            if (!verification) return null;
            return (
              <VerificationIdentifierDialog
                key={verifyType}
                customer={customer}
                verification={verification}
                canUpdatePermission={canUpdatePermission}
                canLookupPermission={canLookupPermission}
                onCancel={() => setVerifyType(null)}
                onVerify={onVerifyIdentifier}
              />
            );
          })()
        : null}

      {requestTarget
        ? (() => {
            const verification = verifications.find(
              (entry) => entry.type === requestTarget,
            );
            const policy = policies.get(requestTarget);
            if (!verification || !policy) return null;
            return (
              <AdditionalResetRequestDialog
                customer={customer}
                verification={verification}
                policy={policy}
                canRequest={canResetPermission}
                onCancel={() => setRequestTarget(null)}
                onSubmit={(reason) =>
                  onRequestAdditionalReset(verification, reason)
                }
              />
            );
          })()
        : null}
    </div>
  );
}

function AdditionalResetRequestDialog({
  customer,
  verification,
  policy,
  canRequest,
  onCancel,
  onSubmit,
}: {
  customer: Customer;
  verification: KycVerificationRecord;
  policy: KycPolicy;
  canRequest: boolean;
  onCancel: () => void;
  onSubmit: (reason: string) => KycResetRequestResult;
}) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  function submit() {
    if (!reason.trim()) {
      setError("Enter the reason for requesting an additional reset.");
      return;
    }
    const result = onSubmit(reason.trim());
    if (!result.ok) {
      setError(result.error ?? "The additional reset request could not be created.");
      return;
    }
    onCancel();
  }

  return (
    <Dialog open onOpenChange={(open) => (!open ? onCancel() : undefined)}>
      <DialogContent
        className="max-h-[88vh] max-w-lg overflow-y-auto"
        data-testid="kyc-request-reset-dialog"
      >
        <DialogTitle>Request Additional Reset</DialogTitle>
        <DialogDescription>
          The normal BVN reset allowance is exhausted. Submit a request for
          System Administrator approval for one additional reset. Submitting a
          request does not grant or execute a reset, and the normal reset
          restriction remains in place until an exception is approved and
          executed separately.
        </DialogDescription>

        <div className="mt-3 rounded-lg border border-border bg-surface-sunken px-3 py-2.5">
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-2">
            <Field label="Customer name">{customer.name}</Field>
            <Field label="Masked BVN">
              <span className="tabular-nums">{verification.maskedIdentifier}</span>
            </Field>
            <Field label="Current reset count (last 24 hours)">
              {policy.resetsLast24h}
            </Field>
            <Field label="Most recent reset date and time">
              {policy.lastReset
                ? formatDateTime(policy.lastReset.resetAt)
                : "No resets recorded"}
            </Field>
          </dl>
        </div>

        {!canRequest ? (
          <div className="mt-3">
            <InlineNotice tone="destructive">
              Your role does not include permission to request an additional
              reset.
            </InlineNotice>
          </div>
        ) : null}

        <div className="mt-4 space-y-1.5">
          <Label htmlFor="kyc-request-reset-reason">Request reason</Label>
          <textarea
            id="kyc-request-reset-reason"
            data-testid="kyc-request-reset-reason"
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
              setError(null);
            }}
            placeholder="Explain why this additional BVN reset is required."
            className={textareaClass}
          />
          {error ? (
            <p
              className="text-[10px] font-medium text-destructive"
              role="alert"
              data-testid="kyc-request-reset-error"
            >
              {error}
            </p>
          ) : null}
        </div>

        <div className="mt-3">
          <InlineNotice>
            Prototype request only. A System Administrator will review the
            request in System → Verification Management → Reset Exceptions. A
            separate approved exception and separate reset reason are required
            before an additional reset can be executed.
          </InlineNotice>
        </div>

        <div className="mt-5 flex justify-end gap-2 border-t border-border pt-4">
          <Button
            type="button"
            variant="secondary"
            onClick={onCancel}
            data-testid="kyc-request-reset-cancel"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={submit}
            disabled={!canRequest || reason.trim().length === 0}
            data-testid="kyc-request-reset-submit"
          >
            Submit Request
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function VerificationIdentifierDialog({
  customer,
  verification,
  canUpdatePermission,
  canLookupPermission,
  onCancel,
  onVerify,
}: {
  customer: Customer;
  verification: KycVerificationRecord;
  canUpdatePermission: boolean;
  canLookupPermission: boolean;
  onCancel: () => void;
  onVerify: (
    verificationType: VerificationType,
    rawIdentifier: string,
  ) => Promise<KycLookupResult>;
}) {
  const identifierPresent =
    !verification.identifierMissing && Boolean(verification.maskedIdentifier);
  const initialIdentifier = identifierPresent
    ? (verification.identifier ?? "")
    : "";
  const [identifierInput, setIdentifierInput] = useState(initialIdentifier);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<KycLookupResult | null>(null);
  const type = verification.type;
  const title = `${identifierPresent ? "Update" : "Add"} ${type}`;
  const canVerifyWorkflow = canUpdatePermission && canLookupPermission;
  const remainingBefore = Math.max(
    0,
    verification.maxAttempts - verification.attemptsUsed,
  );
  const limitReached = remainingBefore <= 0;

  async function handleVerify() {
    if (loading) return;
    if (!canVerifyWorkflow) {
      setError(
        "Your role does not include permission to update verification information and perform verification lookups.",
      );
      return;
    }
    const validation = validateVerificationIdentifier(type, identifierInput);
    if (!validation.normalized) {
      setError(validation.error ?? `Enter a valid 11-digit ${type} number.`);
      return;
    }
    if (limitReached) {
      setError(
        `${VERIFICATION_LOOKUP_FAILURE.limitReached} An authorised Reset Verification Limit is required before another lookup can be performed.`,
      );
      return;
    }
    setError(null);
    setResult(null);
    setLoading(true);
    try {
      const outcome = await onVerify(type, validation.normalized);
      setResult(outcome);
    } catch {
      setResult({
        outcome: "failure",
        failureReason: "Verification provider unavailable.",
        verification,
        attemptsRemaining: remainingBefore,
        identifierChanged: false,
        existingIdentifierPreserved: identifierPresent,
      });
    } finally {
      setLoading(false);
    }
  }

  const dialogTitle = result
    ? result.outcome === "success"
      ? `${type} verified successfully`
      : "Verification unsuccessful"
    : title;

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !loading) onCancel();
      }}
    >
      <DialogContent
        className="max-h-[88vh] max-w-lg overflow-y-auto"
        data-testid="kyc-verify-dialog"
      >
        <DialogTitle>{dialogTitle}</DialogTitle>

        {!result && !loading ? (
          <>
            <DialogDescription>
              Enter the customer&apos;s 11-digit {type} and select Verify to run
              a simulated verification lookup. Entering or changing the
              identifier does not trigger verification.
            </DialogDescription>

            <div
              className="mt-3 rounded-lg border border-border bg-surface-sunken px-3 py-2.5"
              data-testid="kyc-verify-customer"
            >
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3">
                <Field label="Customer name">{customer.name}</Field>
                <Field label="Customer ID">{customer.id}</Field>
                <Field label="Verification type">{type}</Field>
              </dl>
            </div>

            {!canVerifyWorkflow ? (
              <div className="mt-3">
                <InlineNotice tone="destructive">
                  {!canUpdatePermission && !canLookupPermission
                    ? "Your role does not include permission to update verification information and perform verification lookups."
                    : !canUpdatePermission
                      ? "Your role does not include permission to update verification information."
                      : "Your role does not include permission to perform verification lookups."}
                </InlineNotice>
              </div>
            ) : null}

            <div className="mt-4 space-y-1.5">
              <Label htmlFor="kyc-verify-identifier">{type}</Label>
              <Input
                id="kyc-verify-identifier"
                data-testid="kyc-verify-identifier"
                value={identifierInput}
                onChange={(event) => {
                  setIdentifierInput(
                    event.target.value.replace(/\D/g, "").slice(0, 11),
                  );
                  setError(null);
                }}
                inputMode="numeric"
                autoComplete="off"
                placeholder={`Enter 11-digit ${type} number`}
                maxLength={11}
                disabled={!canVerifyWorkflow || loading}
                aria-invalid={Boolean(error)}
              />
              <p className="text-[9px] leading-4 text-muted-foreground">
                {identifierPresent
                  ? `Current identifier on record: ${verification.maskedIdentifier}. The full mocked value above is shown only for editing; cards, lookup history and activity logs use masked identifiers or internal references.`
                  : `No ${type} is currently recorded for this customer.`}
              </p>
              {identifierPresent ? (
                <p className="text-[9px] text-muted-foreground">
                  Changing the identifier does not reset the lookup attempt
                  counter or transfer the previous identifier&apos;s reset
                  allowance.
                </p>
              ) : null}
              {error ? (
                <p
                  className="text-[10px] font-medium text-destructive"
                  role="alert"
                  data-testid="kyc-verify-validation-error"
                >
                  {error}
                </p>
              ) : null}
            </div>

            {limitReached ? (
              <div className="mt-3" data-testid="kyc-verify-limit-blocked">
                <InlineNotice tone="warning">
                  <span className="font-medium">
                    Verification attempt limit reached.
                  </span>{" "}
                  This {type} has used {verification.attemptsUsed} of{" "}
                  {verification.maxAttempts} lookup attempts. An authorised{" "}
                  <span className="font-medium">
                    Reset Verification Limit
                  </span>{" "}
                  or applicable approved exception is required before another
                  lookup can be performed.
                </InlineNotice>
              </div>
            ) : (
              <p className="mt-3 text-[9px] text-muted-foreground">
                Lookup attempts: {verification.attemptsUsed} of{" "}
                {verification.maxAttempts} used · {remainingBefore} remaining.
                Each Verify click that runs a lookup counts as one attempt.
              </p>
            )}

            <div className="mt-3">
              <InlineNotice>
                Simulated verification service for this prototype. No real
                BVN/NIN provider or production API is contacted.
              </InlineNotice>
            </div>

            <div className="mt-5 flex justify-end gap-2 border-t border-border pt-4">
              <Button
                type="button"
                variant="secondary"
                onClick={onCancel}
                data-testid="kyc-verify-cancel"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleVerify}
                disabled={
                  !canVerifyWorkflow || limitReached || loading
                }
                data-testid="kyc-verify-submit"
              >
                Verify
              </Button>
            </div>
          </>
        ) : null}

        {loading ? (
          <div
            className="flex flex-col items-center justify-center gap-2 px-4 py-10 text-center"
            role="status"
            aria-live="polite"
            data-testid="kyc-verify-loading"
          >
            <Loader2
              className="size-6 animate-spin text-muted-foreground"
              aria-hidden="true"
            />
            <p className="text-[12px] font-medium text-foreground">
              Verifying {type}…
            </p>
            <p className="text-[10px] text-muted-foreground">
              Running simulated verification lookup. Please wait.
            </p>
          </div>
        ) : null}

        {result && result.outcome === "success" ? (
          <div data-testid="kyc-verify-success">
            <div className="mt-1 flex items-center gap-2 text-success">
              <CheckCircle2 className="size-5" aria-hidden="true" />
              <p className="text-[12px] font-medium">
                {`The ${type} has been verified and the customer's KYC information has been updated.`}
              </p>
            </div>
            <dl className="mt-4 grid gap-3 rounded-lg border border-border bg-surface-sunken px-3 py-3 sm:grid-cols-2">
              <Field label="Masked verified identifier">
                <span className="tabular-nums">
                  {result.verification.maskedIdentifier}
                </span>
              </Field>
              <Field label="Verification type">{type}</Field>
              <Field label="Verification status">
                <StatusBadge tone="success">Verified</StatusBadge>
              </Field>
              <Field label="Lookup date and time">
                {result.lookupAt ? formatDateTime(result.lookupAt) : "Just now"}
              </Field>
              <Field label="Attempts used">
                {result.verification.attemptsUsed} of{" "}
                {result.verification.maxAttempts}
              </Field>
              <Field label="Remaining attempts">
                {result.attemptsRemaining}
              </Field>
            </dl>
            {result.identifierChanged ? (
              <p className="mt-2 text-[9px] leading-4 text-muted-foreground">
                The previous identifier&apos;s lookup and reset history is
                preserved. Reset limits are tracked against the newly verified
                identifier.
              </p>
            ) : null}
            <p className="mt-2 text-[9px] leading-4 text-muted-foreground">
              Simulated verification result — no real BVN/NIN provider
              verification occurred.
            </p>
            <div className="mt-5 flex justify-end border-t border-border pt-4">
              <Button
                type="button"
                onClick={onCancel}
                data-testid="kyc-verify-done"
              >
                Done
              </Button>
            </div>
          </div>
        ) : null}

        {result && result.outcome !== "success" ? (
          <div data-testid="kyc-verify-failure">
            <div className="mt-1 rounded-lg border border-destructive-border bg-destructive-soft px-3 py-2.5 text-destructive">
              <p className="text-[12px] font-medium">
                We could not verify this information. Check the identifier and
                try again.
              </p>
              <p
                className="mt-1 text-[10px] leading-4"
                data-testid="kyc-verify-failure-reason"
              >
                {result.failureReason ?? "Verification lookup failed."}
              </p>
            </div>
            {result.existingIdentifierPreserved ? (
              <p
                className="mt-2 text-[10px] leading-4 text-muted-foreground"
                data-testid="kyc-verify-preserved-note"
              >
                The existing {type} record ({verification.maskedIdentifier})
                was not changed and remains{" "}
                {kycVerificationStatusLabel(verification.status)}. Attempts
                used: {result.verification.attemptsUsed} of{" "}
                {result.verification.maxAttempts} · {result.attemptsRemaining}{" "}
                remaining.
              </p>
            ) : (
              <p className="mt-2 text-[10px] leading-4 text-muted-foreground">
                No identifier was saved. Attempts used:{" "}
                {result.verification.attemptsUsed} of{" "}
                {result.verification.maxAttempts} · {result.attemptsRemaining}{" "}
                remaining.
              </p>
            )}
            {result.failureReason ===
              VERIFICATION_LOOKUP_FAILURE.limitReached ||
            result.attemptsRemaining <= 0 ? (
              <div className="mt-2">
                <InlineNotice tone="warning">
                  Verification attempt limit reached. An authorised Reset
                  Verification Limit or applicable approved exception is
                  required before another lookup can be performed.
                </InlineNotice>
              </div>
            ) : null}
            <p className="mt-2 text-[9px] leading-4 text-muted-foreground">
              Simulated verification result — no real BVN/NIN provider was
              contacted.
            </p>
            <div className="mt-5 flex justify-end gap-2 border-t border-border pt-4">
              <Button
                type="button"
                variant="secondary"
                onClick={onCancel}
                data-testid="kyc-verify-close"
              >
                Close
              </Button>
              <Button
                type="button"
                onClick={() => {
                  setResult(null);
                  setError(null);
                }}
                disabled={result.attemptsRemaining <= 0}
                data-testid="kyc-verify-retry"
              >
                Try Again
              </Button>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function VerificationAttemptsProgress({
  used,
  max,
}: {
  used: number;
  max: number;
}) {
  const remaining = Math.max(0, max - used);
  const percent =
    max > 0 ? Math.min(100, Math.max(0, (used / max) * 100)) : 0;
  const level: "normal" | "high" | "limit" =
    max > 0 && used >= max
      ? "limit"
      : max > 0 && used / max >= 2 / 3
        ? "high"
        : "normal";
  const fillClass =
    level === "limit"
      ? "bg-destructive"
      : level === "high"
        ? "bg-warning"
        : "bg-foreground/55";

  return (
    <div
      className="mt-3 rounded-lg border border-border px-3.5 py-3"
      data-testid="kyc-attempt-summary"
      data-usage-level={level}
    >
      <p className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
        Verification Attempts
      </p>
      <div className="mt-1.5 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
        <span
          className="text-2xl leading-7 font-semibold tabular-nums text-foreground"
          data-testid="kyc-attempt-used"
        >
          {used}
        </span>
        <span className="text-[11px] text-muted-foreground">
          {" "}of {max} attempts used
        </span>
      </div>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(percent)}
        aria-label="Verification attempts used"
        data-testid="kyc-attempt-progress"
        data-fill={percent.toFixed(1)}
        data-level={level}
        className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-muted"
      >
        <div
          className={cn("h-full rounded-full transition-[width]", fillClass)}
          style={{ width: `${percent}%` }}
          data-testid="kyc-attempt-progress-fill"
        />
      </div>
      <div className="mt-1.5 flex items-center justify-between text-[9px] text-muted-foreground">
        <span>{used} used</span>
        <span>{remaining} remaining</span>
      </div>
    </div>
  );
}

function KycDetailsDrawer({
  verification,
  customer,
  revision,
  onClose,
}: {
  verification: KycVerificationRecord;
  customer: Customer;
  revision: number;
  onClose: () => void;
}) {
  const policy = usePolicyFor(verification, revision);
  const lookup = lastLookup(verification);
  return (
    <SideDrawer
      title={`${verificationTitle(verification.type)} Details`}
      description={`${customer.name} · ${customer.id}`}
      onClose={onClose}
      testId="kyc-details-drawer"
    >
      <div className="space-y-4">
        <SectionCard
          title="Verification record"
          description="Identity details for this verification type."
        >
          <dl className="grid gap-3 sm:grid-cols-2">
            <Field label="Verification type">
              {verification.type}
            </Field>
            <Field label="Masked verification identifier">
              <span className="tabular-nums">
                {verification.maskedIdentifier || "Not provided"}
              </span>
            </Field>
            <Field label="Verification status">
              <StatusBadge
                tone={kycVerificationStatusTone(verification.status)}
              >
                {kycVerificationStatusLabel(verification.status)}
              </StatusBadge>
            </Field>
            <Field label="Maximum attempts">
              {verification.maxAttempts}
            </Field>
          </dl>
        </SectionCard>

        <SectionCard
          title="Lookup attempts"
          description="Current verification attempt counter and the most recent lookup. These are not reset counts."
          testId="kyc-details-lookup"
        >
          <dl className="grid gap-3 sm:grid-cols-2">
            <Field label="Attempts used">
              <span className="tabular-nums">
                {verification.attemptsUsed} / {verification.maxAttempts}
              </span>
            </Field>
            <Field label="Maximum attempts">
              {verification.maxAttempts}
            </Field>
            <Field label="Remaining attempts">
              {remainingAttempts(verification)}
            </Field>
            <Field label="Last lookup date">
              {lookup ? formatDateTime(lookup.lookupAt) : "No lookups recorded"}
            </Field>
            <Field label="Last lookup outcome">
              {lookup ? (
                <StatusBadge
                  tone={
                    lookup.outcome === "successful" ? "success" : "destructive"
                  }
                >
                  {lookup.outcome === "successful" ? "Successful" : "Failed"}
                </StatusBadge>
              ) : (
                "No lookups recorded"
              )}
            </Field>
            <Field label="Last lookup administrator">
              {lookup
                ? `${lookup.administratorName} (${lookup.administratorAccountId})`
                : "—"}
            </Field>
          </dl>
        </SectionCard>

        <SectionCard
          title="Reset counters"
          description={`Successful verification limit resets for the underlying ${verification.type} identifier.`}
          testId="kyc-details-resets"
        >
          <dl className="grid gap-3 sm:grid-cols-2">
            <Field label="Total successful resets">
              {policy.totalSuccessfulResets}
            </Field>
            <Field label="Resets within last 24 hours">
              {policy.resetsLast24h}
            </Field>
            <Field label="Normal resets remaining">
              {policy.normalResetsRemaining} of {KYC_MAX_NORMAL_RESETS}
            </Field>
            <Field label="Next normal allowance">
              {policy.nextNormalAllowanceAt
                ? formatDateTime(policy.nextNormalAllowanceAt)
                : "Available now"}
            </Field>
            <Field label="Last reset date">
              {policy.lastReset
                ? formatDateTime(policy.lastReset.resetAt)
                : "No resets recorded"}
            </Field>
            <Field label="Last reset administrator">
              {policy.lastReset
                ? `${policy.lastReset.resetBy} (${policy.lastReset.resetByAccountId})`
                : "—"}
            </Field>
          </dl>
        </SectionCard>
      </div>
    </SideDrawer>
  );
}

function KycLookupHistoryDrawer({
  verification,
  customer,
  onClose,
}: {
  verification: KycVerificationRecord;
  customer: Customer;
  onClose: () => void;
}) {
  const rows = [...verification.lookupHistory].sort(
    (left, right) =>
      new Date(right.lookupAt).getTime() - new Date(left.lookupAt).getTime(),
  );
  return (
    <SideDrawer
      title={`${verificationTitle(verification.type)} Lookup History`}
      description={`${customer.name} · ${verification.maskedIdentifier || "Not provided"}`}
      onClose={onClose}
      testId="kyc-lookup-history-drawer"
    >
      <SectionCard
        title="Lookup attempts"
        description="Each lookup retains the administrator who initiated it. New lookups never overwrite earlier administrator attribution."
      >
        {rows.length === 0 ? (
          <div
            className="rounded-lg border border-dashed border-border bg-surface-sunken px-4 py-6 text-center text-[10px] text-muted-foreground"
            data-testid="kyc-lookup-history-empty"
          >
            No lookup attempts have been recorded for this{" "}
            {verification.type} verification.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table
              className="w-full min-w-[620px] text-left text-[10px]"
              data-testid="kyc-lookup-history-table"
            >
              <thead>
                <tr className="border-b border-border text-[9px] tracking-[0.05em] text-muted-foreground uppercase">
                  <th className="py-2 pr-2 font-medium">Administrator</th>
                  <th className="py-2 pr-2 font-medium">Account ID</th>
                  <th className="py-2 pr-2 font-medium">Verification type</th>
                  <th className="py-2 pr-2 font-medium">Lookup date</th>
                  <th className="py-2 pr-2 text-right font-medium">
                    Attempt number
                  </th>
                  <th className="py-2 font-medium">Outcome</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((row) => (
                  <tr
                    key={row.id}
                    data-testid={`kyc-lookup-row-${row.id}`}
                    data-outcome={row.outcome}
                  >
                    <td className="py-2 pr-2 align-top font-medium text-foreground">
                      {row.administratorName}
                    </td>
                    <td className="py-2 pr-2 align-top tabular-nums text-muted-foreground">
                      {row.administratorAccountId}
                    </td>
                    <td className="py-2 pr-2 align-top text-muted-foreground">
                      {row.verificationType}
                      {row.maskedIdentifier ? (
                        <p className="mt-0.5 text-[9px] tabular-nums">
                          {row.maskedIdentifier}
                        </p>
                      ) : null}
                    </td>
                    <td className="py-2 pr-2 align-top whitespace-nowrap text-muted-foreground">
                      {formatDateTime(row.lookupAt)}
                    </td>
                    <td className="py-2 pr-2 text-right align-top tabular-nums text-foreground">
                      {row.attemptNumber}
                    </td>
                    <td className="py-2 align-top">
                      <StatusBadge
                        tone={
                          row.outcome === "successful"
                            ? "success"
                            : "destructive"
                        }
                      >
                        {row.outcome === "successful" ? "Successful" : "Failed"}
                      </StatusBadge>
                      {row.failureReason ? (
                        <p
                          className="mt-0.5 text-[9px] text-destructive"
                          data-testid="kyc-lookup-failure-reason"
                        >
                          {row.failureReason}
                        </p>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </SideDrawer>
  );
}

function KycResetHistoryDrawer({
  verification,
  customer,
  revision,
  onClose,
}: {
  verification: KycVerificationRecord;
  customer: Customer;
  revision: number;
  onClose: () => void;
}) {
  const previousIdentifiers = useMemo(
    () => verification.previousIdentifiers ?? [],
    [verification.previousIdentifiers],
  );
  const resets = useMemo(() => {
    void revision;
    const keys = [
      verification.identifierKey,
      ...previousIdentifiers.map((entry) => entry.identifierKey),
    ].filter(Boolean);
    const unique = new Map<string, KycResetRecord>();
    for (const key of keys) {
      for (const record of getKycResets(key)) {
        unique.set(record.id, record);
      }
    }
    return [...unique.values()].sort(
      (left, right) =>
        new Date(right.resetAt).getTime() - new Date(left.resetAt).getTime(),
    );
  }, [verification.identifierKey, previousIdentifiers, revision]);
  const maskedByIdentifier = useMemo(() => {
    const map = new Map<string, string>();
    if (verification.identifierKey) {
      map.set(verification.identifierKey, verification.maskedIdentifier);
    }
    for (const entry of previousIdentifiers) {
      map.set(entry.identifierKey, entry.maskedIdentifier);
    }
    return map;
  }, [verification.identifierKey, verification.maskedIdentifier, previousIdentifiers]);
  return (
    <SideDrawer
      title={`${verificationTitle(verification.type)} Reset History`}
      description={`${customer.name} · ${verification.maskedIdentifier || "Not provided"}`}
      onClose={onClose}
      testId="kyc-reset-history-drawer"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">
            Total successful resets: {resets.length}
          </Badge>
          <Badge variant="outline">
            Underlying {verification.type} resets are shared across customer
            records referencing the same identifier.
          </Badge>
        </div>
        {previousIdentifiers.length > 0 ? (
          <div
            className="rounded-lg border border-border bg-surface-sunken px-3 py-2.5 text-[9px] leading-4 text-muted-foreground"
            data-testid="kyc-previous-identifier-history-note"
          >
            Reset history from previous identifier
            {previousIdentifiers.length === 1 ? "" : "s"}{" "}
            {previousIdentifiers
              .map((entry) => entry.maskedIdentifier)
              .join(", ")}{" "}
            is preserved for audit. The rolling 24-hour reset allowance is
            calculated only for the current identifier
            {verification.identifierKey
              ? ` (${verification.maskedIdentifier})`
              : ""}{" "}
            and previous reset counts are not transferred.
          </div>
        ) : null}
        <SectionCard
          title="Reset history"
          description="Previous reset records remain accessible. Exception-authorised resets are linked to their approval reference."
        >
          {resets.length === 0 ? (
            <div
              className="rounded-lg border border-dashed border-border bg-surface-sunken px-4 py-6 text-center text-[10px] text-muted-foreground"
              data-testid="kyc-reset-history-empty"
            >
              No resets have been recorded for this {verification.type}{" "}
              verification.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table
                className="w-full min-w-[820px] text-left text-[10px]"
                data-testid="kyc-reset-history-table"
              >
                <thead>
                  <tr className="border-b border-border text-[9px] tracking-[0.05em] text-muted-foreground uppercase">
                    <th className="py-2 pr-2 font-medium">Reset reference</th>
                    <th className="py-2 pr-2 font-medium">Verification type</th>
                    <th className="py-2 pr-2 text-right font-medium">
                      Previous attempts
                    </th>
                    <th className="py-2 pr-2 text-right font-medium">
                      New attempts
                    </th>
                    <th className="py-2 pr-2 font-medium">Reset reason</th>
                    <th className="py-2 pr-2 font-medium">Reset by</th>
                    <th className="py-2 pr-2 font-medium">Reset date</th>
                    <th className="py-2 pr-2 font-medium">Reset type</th>
                    <th className="py-2 font-medium">Exception reference</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {resets.map((reset) => (
                    <tr
                      key={reset.id}
                      data-testid={`kyc-reset-row-${reset.reference}`}
                      data-reset-type={reset.resetType}
                    >
                      <td className="py-2 pr-2 align-top font-medium tabular-nums text-foreground">
                        {reset.reference}
                      </td>
                      <td className="py-2 pr-2 align-top text-muted-foreground">
                        {reset.verificationType}
                        {maskedByIdentifier.get(reset.identifierKey) ? (
                          <p className="mt-0.5 text-[9px] tabular-nums">
                            {maskedByIdentifier.get(reset.identifierKey)}
                          </p>
                        ) : null}
                      </td>
                      <td className="py-2 pr-2 text-right align-top tabular-nums text-muted-foreground">
                        {reset.previousAttempts}
                      </td>
                      <td className="py-2 pr-2 text-right align-top tabular-nums text-muted-foreground">
                        {reset.newAttempts}
                      </td>
                      <td className="max-w-[220px] py-2 pr-2 align-top text-foreground">
                        {reset.reason}
                      </td>
                      <td className="py-2 pr-2 align-top text-muted-foreground">
                        {reset.resetBy}
                        <p className="text-[9px] tabular-nums">
                          {reset.resetByAccountId}
                        </p>
                      </td>
                      <td className="py-2 pr-2 align-top whitespace-nowrap text-muted-foreground">
                        {formatDateTime(reset.resetAt)}
                      </td>
                      <td className="py-2 pr-2 align-top">
                        <StatusBadge
                          tone={
                            reset.resetType === "normal" ? "outline" : "warning"
                          }
                        >
                          {reset.resetType === "normal"
                            ? "Normal"
                            : "Exception-authorised"}
                        </StatusBadge>
                      </td>
                      <td className="py-2 align-top tabular-nums text-muted-foreground">
                        {reset.exceptionReference ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SectionCard>
      </div>
    </SideDrawer>
  );
}
