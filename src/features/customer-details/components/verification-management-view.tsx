"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";

import { PageHeader } from "@/components/shell/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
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
  SideDrawer,
  StatusBadge,
  textareaClass,
} from "@/features/customer-details/components/shared";
import { usePrototypeSession } from "@/features/auth/hooks/use-prototype-session";
import {
  administratorAccountId,
  getKycPolicySnapshot,
  hasApproveResetExceptionPermission,
  hasViewResetExceptionsPermission,
  kycVerificationStatusLabel,
  kycVerificationStatusTone,
  KYC_MAX_NORMAL_RESETS,
  KYC_RESET_WINDOW_HOURS,
  type KycPolicySnapshot,
} from "@/features/customer-details/lib/kyc";
import {
  approveKycResetException,
  createKycVerifications,
  getAllKycResetExceptions,
  getKycExceptionApprovals,
  getKycResets,
  rejectKycResetException,
} from "@/features/customer-details/mock-customer-sections";
import { getCustomer } from "@/features/customer-details/mock-data";
import { formatDateTime } from "@/features/reporting/lib/format";
import type {
  KycExceptionApproval,
  ResetExceptionStatus,
} from "@/features/customer-details/types";

const STATUS_ORDER: Record<ResetExceptionStatus, number> = {
  pending: 0,
  approved: 1,
  rejected: 2,
  consumed: 3,
};

function statusLabel(status: ResetExceptionStatus) {
  if (status === "pending") return "Pending";
  if (status === "approved") return "Approved";
  if (status === "rejected") return "Rejected";
  return "Consumed";
}

function statusTone(
  status: ResetExceptionStatus,
): "warning" | "success" | "destructive" | "muted" {
  if (status === "pending") return "warning";
  if (status === "approved") return "success";
  if (status === "rejected") return "destructive";
  return "muted";
}

function truncateReason(reason: string, max = 58) {
  if (reason.length <= max) return reason;
  return `${reason.slice(0, max - 1).trimEnd()}…`;
}

function policyForRequest(request: KycExceptionApproval): KycPolicySnapshot {
  const resets = getKycResets(request.identifierKey);
  return getKycPolicySnapshot({
    resets,
    approvals: getKycExceptionApprovals(request.identifierKey),
  });
}

function verificationStatusForRequest(request: KycExceptionApproval) {
  const customer = getCustomer(request.customerId);
  if (!customer) return null;
  return (
    createKycVerifications(customer).find(
      (verification) => verification.type === request.verificationType,
    ) ?? null
  );
}

export function VerificationManagementView() {
  const session = usePrototypeSession();
  const role = session?.user.role;
  const administrator = session?.user.displayName ?? "Demo Operator";
  const administratorId = administratorAccountId(administrator);
  const canView = hasViewResetExceptionsPermission(role);
  const canApprove = hasApproveResetExceptionPermission(role);

  const [revision, setRevision] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<"all" | ResetExceptionStatus>(
    "all",
  );
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [requesterFilter, setRequesterFilter] = useState("all");
  const [customerFilter, setCustomerFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedReference, setSelectedReference] = useState<string | null>(
    null,
  );
  const [showCompleteResetHistory, setShowCompleteResetHistory] =
    useState(false);
  const [approveOpen, setApproveOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);

  const requests = useMemo(() => {
    void revision;
    return getAllKycResetExceptions();
  }, [revision]);

  const summary = useMemo(() => {
    return {
      pending: requests.filter((request) => request.status === "pending").length,
      approved: requests.filter((request) => request.status === "approved")
        .length,
      rejected: requests.filter((request) => request.status === "rejected")
        .length,
      consumed: requests.filter((request) => request.status === "consumed")
        .length,
    };
  }, [requests]);

  const requesterOptions = useMemo(
    () =>
      [...new Set(requests.map((request) => request.requestedBy))].sort(
        (left, right) => left.localeCompare(right),
      ),
    [requests],
  );

  const customerOptions = useMemo(() => {
    const map = new Map<string, string>();
    requests.forEach((request) =>
      map.set(request.customerId, request.customerName),
    );
    return [...map.entries()].sort((left, right) =>
      left[1].localeCompare(right[1]),
    );
  }, [requests]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return requests
      .filter((request) => {
        if (statusFilter !== "all" && request.status !== statusFilter)
          return false;
        if (
          requesterFilter !== "all" &&
          request.requestedBy !== requesterFilter
        )
          return false;
        if (
          customerFilter !== "all" &&
          request.customerId !== customerFilter
        )
          return false;
        const dateKey = request.requestedAt.slice(0, 10);
        if (fromDate && dateKey < fromDate) return false;
        if (toDate && dateKey > toDate) return false;
        if (query) {
          const haystack = `${request.customerName} ${request.requestReference} ${request.maskedIdentifier}`.toLowerCase();
          if (!haystack.includes(query)) return false;
        }
        return true;
      })
      .sort((left, right) => {
        const priority =
          STATUS_ORDER[left.status] - STATUS_ORDER[right.status];
        if (priority !== 0) return priority;
        return (
          new Date(right.requestedAt).getTime() -
          new Date(left.requestedAt).getTime()
        );
      });
  }, [
    requests,
    statusFilter,
    requesterFilter,
    customerFilter,
    fromDate,
    toDate,
    search,
  ]);

  const selectedRequest =
    requests.find(
      (request) => request.requestReference === selectedReference,
    ) ?? null;
  const selectedPolicy = selectedRequest
    ? policyForRequest(selectedRequest)
    : null;
  const selectedResets = selectedRequest
    ? getKycResets(selectedRequest.identifierKey).sort(
        (left, right) =>
          new Date(right.resetAt).getTime() - new Date(left.resetAt).getTime(),
      )
    : [];
  const selectedVerification = selectedRequest
    ? verificationStatusForRequest(selectedRequest)
    : null;
  const isOwnRequest =
    selectedRequest?.requestedByAccountId === administratorId;
  const canDecideSelected =
    Boolean(selectedRequest) &&
    selectedRequest?.status === "pending" &&
    canApprove &&
    !isOwnRequest;

  function notify(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(null), 4500);
  }

  function resetFilters() {
    setStatusFilter("all");
    setFromDate("");
    setToDate("");
    setRequesterFilter("all");
    setCustomerFilter("all");
    setSearch("");
  }

  function handleApprove(requestReference: string, approvalReason: string) {
    if (!canApprove) {
      return {
        ok: false,
        error:
          "Only a System Administrator with Approve Reset Exception permission can approve requests.",
      };
    }
    const result = approveKycResetException({
      requestReference,
      approvalReason,
      approvedBy: administrator,
      approvedByAccountId: administratorId,
    });
    if (!result.ok || !result.request) return result;
    setRevision((current) => current + 1);
    notify(
      `Exception approved. ${result.request.approvalReference} grants one additional reset; the BVN attempt counter was not changed.`,
    );
    return result;
  }

  function handleReject(requestReference: string, rejectionReason: string) {
    if (!canApprove) {
      return {
        ok: false,
        error:
          "Only a System Administrator with Approve Reset Exception permission can reject requests.",
      };
    }
    const result = rejectKycResetException({
      requestReference,
      rejectionReason,
      rejectedBy: administrator,
      rejectedByAccountId: administratorId,
    });
    if (!result.ok || !result.request) return result;
    setRevision((current) => current + 1);
    notify(
      "Exception request rejected. Normal BVN reset restriction remains in place.",
    );
    return result;
  }

  if (!canView) {
    return (
      <div className="space-y-5" data-testid="verification-management">
        <PageHeader
          title="Verification Management"
          description="Review and decide BVN verification reset exception requests."
          actions={<Badge variant="outline">Prototype</Badge>}
        />
        <div className="rounded-xl border border-border bg-card p-5">
          <p className="flex items-center gap-2 text-[13px] font-semibold text-foreground">
            <ShieldCheck className="size-4 text-muted-foreground" aria-hidden="true" />
            Permission required
          </p>
          <p className="mt-1.5 max-w-2xl text-[11px] leading-5 text-muted-foreground">
            Viewing reset exception requests requires the{" "}
            <span className="font-medium text-foreground">
              View Reset Exceptions
            </span>{" "}
            permission. Your current prototype role is{" "}
            <span className="font-medium text-foreground">
              {role ?? "Unassigned"}
            </span>
            . Switch to the System Administrator prototype role from the account
            menu to review requests.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5" data-testid="verification-management">
      <PageHeader
        title="Verification Management"
        description="Reset Exceptions — review BVN verification reset exception requests, approve or reject pending requests, and audit how approvals were consumed."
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
          {canApprove
            ? "Approval and rejection enabled"
            : "View only — approval requires System Administrator"}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Pending Requests"
          value={summary.pending}
          hint="Awaiting System Administrator decision"
          testId="exception-metric-pending"
        />
        <MetricCard
          label="Approved Requests"
          value={summary.approved}
          hint="Approved exceptions awaiting separate reset execution"
          testId="exception-metric-approved"
        />
        <MetricCard
          label="Rejected Requests"
          value={summary.rejected}
          hint="Rejected requests do not grant additional resets"
          testId="exception-metric-rejected"
        />
        <MetricCard
          label="Additional Resets Executed"
          value={summary.consumed}
          hint="Consumed approvals — single-use, executed separately in Customer Details"
          testId="exception-metric-consumed"
        />
      </div>

      <SectionCard
        title="Reset exception requests"
        description={`BVN normal reset allowance: ${KYC_MAX_NORMAL_RESETS} successful resets per rolling ${KYC_RESET_WINDOW_HOURS} hours. Pending requests are shown first. Approval does not reset the BVN attempt counter.`}
        action={
          <Badge variant="outline">
            {filtered.length} of {requests.length} request
            {requests.length === 1 ? "" : "s"}
          </Badge>
        }
        testId="reset-exceptions-section"
      >
        <div className="mb-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <div className="space-y-1.5 xl:col-span-2">
            <Label htmlFor="exception-search" className="text-[10px]">
              Search
            </Label>
            <Input
              id="exception-search"
              data-testid="exception-search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Customer name, request reference or masked BVN"
              className="pl-2.5"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="exception-status" className="text-[10px]">
              Request status
            </Label>
            <Select
              id="exception-status"
              data-testid="exception-filter-status"
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as typeof statusFilter)
              }
            >
              <option value="all">All statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="consumed">Consumed</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="exception-requester" className="text-[10px]">
              Requesting administrator
            </Label>
            <Select
              id="exception-requester"
              data-testid="exception-filter-requester"
              value={requesterFilter}
              onChange={(event) => setRequesterFilter(event.target.value)}
            >
              <option value="all">All administrators</option>
              {requesterOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="exception-customer" className="text-[10px]">
              Customer
            </Label>
            <Select
              id="exception-customer"
              data-testid="exception-filter-customer"
              value={customerFilter}
              onChange={(event) => setCustomerFilter(event.target.value)}
            >
              <option value="all">All customers</option>
              {customerOptions.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="exception-from" className="text-[10px]">
              From date
            </Label>
            <Input
              id="exception-from"
              data-testid="exception-filter-from"
              type="date"
              value={fromDate}
              onChange={(event) => setFromDate(event.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="exception-to" className="text-[10px]">
              To date
            </Label>
            <Input
              id="exception-to"
              data-testid="exception-filter-to"
              type="date"
              value={toDate}
              onChange={(event) => setToDate(event.target.value)}
            />
          </div>
        </div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[10px] text-muted-foreground">
            Default ordering prioritises Pending requests, followed by Approved,
            Rejected and Consumed.
          </p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={resetFilters}
            data-testid="exception-reset-filters"
          >
            Clear filters
          </Button>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="No exception requests match the current filters"
            description="Adjust the status, requesting administrator, customer, date range or search query to see more exception requests."
            testId="exception-empty-state"
          />
        ) : (
          <div className="overflow-x-auto">
            <table
              className="w-full min-w-[1080px] text-left text-[10px]"
              data-testid="exception-requests-table"
            >
              <thead>
                <tr className="border-b border-border text-[9px] tracking-[0.05em] text-muted-foreground uppercase">
                  <th className="py-2.5 pr-3 font-medium">Request reference</th>
                  <th className="py-2.5 pr-3 font-medium">Customer</th>
                  <th className="py-2.5 pr-3 font-medium">BVN</th>
                  <th className="py-2.5 pr-3 text-right font-medium">
                    Reset count
                  </th>
                  <th className="py-2.5 pr-3 font-medium">Requested by</th>
                  <th className="py-2.5 pr-3 font-medium">Request date</th>
                  <th className="py-2.5 pr-3 font-medium">Reason</th>
                  <th className="py-2.5 pr-3 font-medium">Status</th>
                  <th className="py-2.5 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((request) => {
                  const policy = policyForRequest(request);
                  return (
                    <tr
                      key={request.requestReference}
                      data-testid={`exception-row-${request.requestReference}`}
                      data-status={request.status}
                    >
                      <td className="py-2.5 pr-3 align-top font-medium whitespace-nowrap tabular-nums text-foreground">
                        {request.requestReference}
                      </td>
                      <td className="py-2.5 pr-3 align-top">
                        <p className="font-medium text-foreground">
                          {request.customerName}
                        </p>
                        <p className="mt-0.5 text-[9px] text-muted-foreground">
                          {request.customerId}
                        </p>
                      </td>
                      <td className="py-2.5 pr-3 align-top whitespace-nowrap tabular-nums text-muted-foreground">
                        {request.maskedIdentifier}
                      </td>
                      <td
                        className="py-2.5 pr-3 text-right align-top tabular-nums text-foreground"
                        title={`Reset count at request: ${request.resetCountAtRequest}`}
                        data-testid={`exception-reset-count-${request.requestReference}`}
                      >
                        {policy.resetsLast24h}
                      </td>
                      <td className="py-2.5 pr-3 align-top text-muted-foreground">
                        {request.requestedBy}
                      </td>
                      <td className="py-2.5 pr-3 align-top whitespace-nowrap text-muted-foreground">
                        {formatDateTime(request.requestedAt)}
                      </td>
                      <td className="max-w-[220px] py-2.5 pr-3 align-top text-muted-foreground">
                        <span title={request.requestReason}>
                          {truncateReason(request.requestReason)}
                        </span>
                        {request.requestReason.length > 58 ? (
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedReference(request.requestReference)
                            }
                            className="ml-1 text-[9px] font-medium text-foreground underline-offset-2 hover:underline"
                            data-testid={`exception-reason-more-${request.requestReference}`}
                          >
                            View more
                          </button>
                        ) : null}
                      </td>
                      <td className="py-2.5 pr-3 align-top">
                        <StatusBadge tone={statusTone(request.status)}>
                          {statusLabel(request.status)}
                        </StatusBadge>
                      </td>
                      <td className="py-2.5 text-right align-top">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setSelectedReference(request.requestReference)
                          }
                          data-testid={`view-exception-${request.requestReference}`}
                        >
                          View Details
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-3 text-[9px] leading-4 text-muted-foreground">
          Prototype data only. Requests, approvals, rejections and execution
          events are shared with Customer Details KYC through session-scoped
          mock state. Each approval grants exactly one additional reset for one
          specific BVN and must be executed separately using Reset Verification
          Limit.
        </p>
      </SectionCard>

      {selectedRequest && selectedPolicy ? (
        <SideDrawer
          title="Reset Exception Request"
          description={`${selectedRequest.requestReference} · ${selectedRequest.customerName}`}
          onClose={() => {
            setSelectedReference(null);
            setShowCompleteResetHistory(false);
            setApproveOpen(false);
            setRejectOpen(false);
          }}
          testId="reset-exception-drawer"
          footer={
            selectedRequest.status === "pending" ? (
              <div className="space-y-2.5">
                {!canApprove ? (
                  <InlineNotice tone="warning">
                    Only a System Administrator with{" "}
                    <span className="font-medium">Approve Reset Exception</span>{" "}
                    permission can approve or reject requests. Your current role
                    is {role ?? "Unassigned"}.
                  </InlineNotice>
                ) : null}
                {canApprove && isOwnRequest ? (
                  <InlineNotice tone="warning">
                    The administrator who requested an exception cannot approve
                    or reject their own request. A different System
                    Administrator must decide this request.
                  </InlineNotice>
                ) : null}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setSelectedReference(null);
                      setShowCompleteResetHistory(false);
                    }}
                  >
                    Close
                  </Button>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="destructive"
                      onClick={() => setRejectOpen(true)}
                      disabled={!canDecideSelected}
                      title={
                        !canApprove
                          ? "Only a System Administrator can reject exception requests."
                          : isOwnRequest
                            ? "You cannot reject a request you submitted."
                            : "Reject request"
                      }
                      data-testid="reject-exception-button"
                    >
                      Reject Request
                    </Button>
                    <Button
                      type="button"
                      onClick={() => setApproveOpen(true)}
                      disabled={!canDecideSelected}
                      title={
                        !canApprove
                          ? "Only a System Administrator can approve exception requests."
                          : isOwnRequest
                            ? "You cannot approve a request you submitted."
                            : "Approve exception"
                      }
                      data-testid="approve-exception-button"
                    >
                      Approve Exception
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[10px] text-muted-foreground">
                  {selectedRequest.status === "approved"
                    ? "Approved — awaiting separate reset execution."
                    : selectedRequest.status === "rejected"
                      ? "Rejected — normal reset restriction remains in place."
                      : "Consumed — approval has been used and cannot be reused."}
                </p>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setSelectedReference(null);
                    setShowCompleteResetHistory(false);
                  }}
                >
                  Close
                </Button>
              </div>
            )
          }
        >
          <div className="space-y-4">
            <SectionCard
              title="Customer information"
              description="Customer attached to this exception request."
              testId="exception-customer-info"
            >
              <dl className="grid gap-3 sm:grid-cols-2">
                <Field label="Customer name">
                  {selectedRequest.customerName}
                </Field>
                <Field label="Customer ID">
                  {selectedRequest.customerId}
                </Field>
                <Field label="Account number">
                  {selectedRequest.accountNumber ??
                    getCustomer(selectedRequest.customerId)?.accountNumber ??
                    "Not applicable"}
                </Field>
                <Field label="Masked BVN">
                  <span className="tabular-nums">
                    {selectedRequest.maskedIdentifier}
                  </span>
                </Field>
                <Field label="Verification status">
                  {selectedVerification ? (
                    <StatusBadge
                      tone={kycVerificationStatusTone(
                        selectedVerification.status,
                      )}
                    >
                      {kycVerificationStatusLabel(selectedVerification.status)}
                    </StatusBadge>
                  ) : (
                    "Unavailable"
                  )}
                </Field>
              </dl>
            </SectionCard>

            <SectionCard
              title="Reset information"
              description="Rolling 24-hour reset window and complete reset history for this BVN identifier."
              testId="exception-reset-info"
            >
              <dl className="grid gap-3 sm:grid-cols-2">
                <Field label="Maximum normal resets">
                  {KYC_MAX_NORMAL_RESETS} per rolling{" "}
                  {KYC_RESET_WINDOW_HOURS} hours
                </Field>
                <Field label="Successful resets within current rolling window">
                  {selectedPolicy.resetsLast24h}
                </Field>
                <Field label="Total successful resets">
                  {selectedPolicy.totalSuccessfulResets}
                </Field>
                <Field label="Most recent reset date and time">
                  {selectedPolicy.lastReset
                    ? formatDateTime(selectedPolicy.lastReset.resetAt)
                    : "No resets recorded"}
                </Field>
                <Field label="Most recent reset administrator">
                  {selectedPolicy.lastReset
                    ? `${selectedPolicy.lastReset.resetBy} (${selectedPolicy.lastReset.resetByAccountId})`
                    : "—"}
                </Field>
                <Field label="Resets required at request">
                  {selectedRequest.resetCountAtRequest}
                </Field>
              </dl>
              <div className="mt-3 border-t border-border pt-2.5">
                <p className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                  Previous reset reasons
                </p>
                {selectedResets.length === 0 ? (
                  <p className="mt-1 text-[10px] text-muted-foreground">
                    No reset records found for this BVN identifier.
                  </p>
                ) : (
                  <ul className="mt-1.5 space-y-1.5">
                    {selectedResets.map((reset) => (
                      <li
                        key={reset.id}
                        className="text-[10px] leading-4 text-muted-foreground"
                      >
                        <span className="font-medium text-foreground">
                          {reset.reference}
                        </span>{" "}
                        · {formatDateTime(reset.resetAt)} · {reset.resetBy} ·{" "}
                        {reset.reason}
                        {reset.exceptionReference
                          ? ` · Exception ${reset.exceptionReference}`
                          : ""}
                      </li>
                    ))}
                  </ul>
                )}
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  className="mt-2.5"
                  onClick={() =>
                    setShowCompleteResetHistory((current) => !current)
                  }
                  data-testid="complete-reset-history-toggle"
                >
                  {showCompleteResetHistory
                    ? "Hide complete reset history"
                    : "View complete reset history"}
                </Button>
                {showCompleteResetHistory ? (
                  selectedResets.length === 0 ? (
                    <p className="mt-2 text-[10px] text-muted-foreground">
                      No complete reset history is available.
                    </p>
                  ) : (
                    <div className="mt-2 overflow-x-auto">
                      <table
                        className="w-full min-w-[760px] text-left text-[10px]"
                        data-testid="complete-reset-history-table"
                      >
                        <thead>
                          <tr className="border-b border-border text-[9px] tracking-[0.05em] text-muted-foreground uppercase">
                            <th className="py-2 pr-2 font-medium">Reference</th>
                            <th className="py-2 pr-2 font-medium">
                              Previous attempts
                            </th>
                            <th className="py-2 pr-2 font-medium">
                              New attempts
                            </th>
                            <th className="py-2 pr-2 font-medium">Reason</th>
                            <th className="py-2 pr-2 font-medium">Reset by</th>
                            <th className="py-2 pr-2 font-medium">Reset date</th>
                            <th className="py-2 pr-2 font-medium">Type</th>
                            <th className="py-2 font-medium">
                              Exception reference
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {selectedResets.map((reset) => (
                            <tr key={`full-${reset.id}`}>
                              <td className="py-2 pr-2 align-top font-medium tabular-nums text-foreground">
                                {reset.reference}
                              </td>
                              <td className="py-2 pr-2 align-top tabular-nums text-muted-foreground">
                                {reset.previousAttempts}
                              </td>
                              <td className="py-2 pr-2 align-top tabular-nums text-muted-foreground">
                                {reset.newAttempts}
                              </td>
                              <td className="py-2 pr-2 align-top text-muted-foreground">
                                {reset.reason}
                              </td>
                              <td className="py-2 pr-2 align-top text-muted-foreground">
                                {reset.resetBy}
                              </td>
                              <td className="py-2 pr-2 align-top whitespace-nowrap text-muted-foreground">
                                {formatDateTime(reset.resetAt)}
                              </td>
                              <td className="py-2 pr-2 align-top text-muted-foreground">
                                {reset.resetType === "normal"
                                  ? "Normal"
                                  : "Exception-authorised"}
                              </td>
                              <td className="py-2 align-top tabular-nums text-muted-foreground">
                                {reset.exceptionReference ?? "—"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )
                ) : null}
              </div>
            </SectionCard>

            <SectionCard
              title="Request information"
              description="Request submitted by the administrator and its current decision state."
              testId="exception-request-info"
            >
              <dl className="grid gap-3 sm:grid-cols-2">
                <Field label="Request reference">
                  {selectedRequest.requestReference}
                </Field>
                <Field label="Requesting administrator">
                  {selectedRequest.requestedBy}
                </Field>
                <Field label="Administrator account ID">
                  {selectedRequest.requestedByAccountId}
                </Field>
                <Field label="Request date and time">
                  {formatDateTime(selectedRequest.requestedAt)}
                </Field>
                <Field label="Current request status">
                  <StatusBadge tone={statusTone(selectedRequest.status)}>
                    {statusLabel(selectedRequest.status)}
                  </StatusBadge>
                </Field>
                <Field label="Exception approval reference">
                  {selectedRequest.approvalReference ?? "Not issued"}
                </Field>
                <Field label="Request reason" className="sm:col-span-2">
                  {selectedRequest.requestReason}
                </Field>
              </dl>
            </SectionCard>

            <SectionCard
              title="Approval, rejection and execution history"
              description="Approval and actual reset execution are separate audit events. Historical records are never overwritten."
              testId="exception-audit-trail"
            >
              <ol className="space-y-2.5">
                <li className="rounded-md border border-border bg-surface-sunken px-3 py-2.5 text-[10px] leading-4">
                  <p className="font-medium text-foreground">
                    Request submitted · {selectedRequest.requestReference}
                  </p>
                  <p className="text-muted-foreground">
                    {formatDateTime(selectedRequest.requestedAt)} ·{" "}
                    {selectedRequest.requestedBy} (
                    {selectedRequest.requestedByAccountId})
                  </p>
                  <p className="mt-0.5 text-foreground">
                    {selectedRequest.requestReason}
                  </p>
                </li>
                {selectedRequest.status === "approved" ||
                selectedRequest.status === "consumed" ? (
                  <li
                    className="rounded-md border border-border bg-surface-sunken px-3 py-2.5 text-[10px] leading-4"
                    data-testid="audit-event-approved"
                  >
                    <p className="font-medium text-foreground">
                      Exception approved ·{" "}
                      {selectedRequest.approvalReference ??
                        selectedRequest.reference}
                    </p>
                    <p className="text-muted-foreground">
                      {selectedRequest.approvedAt
                        ? formatDateTime(selectedRequest.approvedAt)
                        : "—"}{" "}
                      · {selectedRequest.approvedBy ?? "System Administrator"}{" "}
                      ({selectedRequest.approvedByAccountId ?? "—"})
                    </p>
                    <p className="mt-0.5 text-foreground">
                      {selectedRequest.approvalReason ??
                        "No approval reason recorded."}
                    </p>
                    <p className="mt-0.5 text-muted-foreground">
                      Approval authorised exactly one additional reset. The BVN
                      attempt counter was not changed automatically.
                    </p>
                  </li>
                ) : null}
                {selectedRequest.status === "rejected" ? (
                  <li
                    className="rounded-md border border-border bg-surface-sunken px-3 py-2.5 text-[10px] leading-4"
                    data-testid="audit-event-rejected"
                  >
                    <p className="font-medium text-foreground">
                      Exception rejected · {selectedRequest.requestReference}
                    </p>
                    <p className="text-muted-foreground">
                      {selectedRequest.rejectedAt
                        ? formatDateTime(selectedRequest.rejectedAt)
                        : "—"}{" "}
                      · {selectedRequest.rejectedBy ?? "System Administrator"}{" "}
                      ({selectedRequest.rejectedByAccountId ?? "—"})
                    </p>
                    <p className="mt-0.5 text-foreground">
                      {selectedRequest.rejectionReason ??
                        "No rejection reason recorded."}
                    </p>
                    <p className="mt-0.5 text-muted-foreground">
                      Rejected requests do not grant an additional reset. The
                      normal BVN reset restriction remains in place.
                    </p>
                  </li>
                ) : null}
                {selectedRequest.status === "consumed" ? (
                  <li
                    className="rounded-md border border-border bg-surface-sunken px-3 py-2.5 text-[10px] leading-4"
                    data-testid="audit-event-consumed"
                  >
                    <p className="font-medium text-foreground">
                      Additional reset executed separately ·{" "}
                      {selectedRequest.consumedByResetReference ?? "—"}
                    </p>
                    <p className="text-muted-foreground">
                      {selectedRequest.consumedAt
                        ? formatDateTime(selectedRequest.consumedAt)
                        : "—"}{" "}
                      · {selectedRequest.consumedBy ?? "Demo Operator"} (
                      {selectedRequest.consumedByAccountId ?? "—"})
                    </p>
                    <p className="mt-0.5 text-muted-foreground">
                      Approval{" "}
                      {selectedRequest.approvalReference ??
                        selectedRequest.reference}
                      : marked Consumed after successful reset execution.
                      Single-use approval — cannot be reused.
                    </p>
                  </li>
                ) : null}
                {selectedRequest.status === "pending" ? (
                  <li className="rounded-md border border-dashed border-border px-3 py-2.5 text-[10px] text-muted-foreground">
                    No approval or rejection decision has been recorded yet.
                  </li>
                ) : null}
              </ol>
            </SectionCard>
          </div>

          {approveOpen ? (
            <ApproveExceptionDialog
              request={selectedRequest}
              policy={selectedPolicy}
              onCancel={() => setApproveOpen(false)}
              onSubmit={(reason) =>
                handleApprove(selectedRequest.requestReference, reason)
              }
            />
          ) : null}
          {rejectOpen ? (
            <RejectExceptionDialog
              request={selectedRequest}
              onCancel={() => setRejectOpen(false)}
              onSubmit={(reason) =>
                handleReject(selectedRequest.requestReference, reason)
              }
            />
          ) : null}
        </SideDrawer>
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

function ApproveExceptionDialog({
  request,
  policy,
  onCancel,
  onSubmit,
}: {
  request: KycExceptionApproval;
  policy: KycPolicySnapshot;
  onCancel: () => void;
  onSubmit: (reason: string) => { ok: boolean; error?: string };
}) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  function submit() {
    if (!reason.trim()) {
      setError("Enter the reason for approving this additional reset.");
      return;
    }
    const result = onSubmit(reason.trim());
    if (!result.ok) {
      setError(result.error ?? "The exception request could not be approved.");
      return;
    }
    onCancel();
  }

  return (
    <Dialog open onOpenChange={(open) => (!open ? onCancel() : undefined)}>
      <DialogContent
        className="max-h-[88vh] max-w-lg overflow-y-auto"
        data-testid="approve-exception-dialog"
      >
        <DialogTitle>Approve Reset Exception</DialogTitle>
        <DialogDescription>
          Approving grants exactly one additional BVN reset authorisation for
          this request. It does not reset the BVN attempt counter. The
          additional reset must be executed separately from Customer Details
          with Reset Verification Limit permission and a separate reset reason.
        </DialogDescription>

        <div className="mt-3 rounded-lg border border-border bg-surface-sunken px-3 py-2.5">
          <dl className="grid gap-2.5 sm:grid-cols-2">
            <Field label="Customer name">{request.customerName}</Field>
            <Field label="Masked BVN">
              <span className="tabular-nums">{request.maskedIdentifier}</span>
            </Field>
            <Field label="Current reset count (last 24 hours)">
              {policy.resetsLast24h}
            </Field>
            <Field label="Requesting administrator">
              {request.requestedBy} ({request.requestedByAccountId})
            </Field>
            <Field label="Original request reason" className="sm:col-span-2">
              {request.requestReason}
            </Field>
          </dl>
        </div>

        <div className="mt-4 space-y-1.5">
          <Label htmlFor="exception-approval-reason">Approval reason</Label>
          <textarea
            id="exception-approval-reason"
            data-testid="exception-approval-reason"
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
              setError(null);
            }}
            placeholder="Enter the reason for approving this additional reset."
            className={textareaClass}
          />
          {error ? (
            <p
              className="text-[10px] font-medium text-destructive"
              role="alert"
              data-testid="exception-approval-error"
            >
              {error}
            </p>
          ) : null}
        </div>

        <div className="mt-3">
          <InlineNotice>
            Approval and reset execution are separate events. The approval will
            be consumed only after the additional reset is successfully
            executed in Customer Details; it cannot be reused or transferred to
            another BVN.
          </InlineNotice>
        </div>

        <div className="mt-5 flex justify-end gap-2 border-t border-border pt-4">
          <Button type="button" variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button
            type="button"
            onClick={submit}
            disabled={reason.trim().length === 0}
            data-testid="confirm-approve-exception"
          >
            Approve Exception
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function RejectExceptionDialog({
  request,
  onCancel,
  onSubmit,
}: {
  request: KycExceptionApproval;
  onCancel: () => void;
  onSubmit: (reason: string) => { ok: boolean; error?: string };
}) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  function submit() {
    if (!reason.trim()) {
      setError("Explain why this exception request is being rejected.");
      return;
    }
    const result = onSubmit(reason.trim());
    if (!result.ok) {
      setError(result.error ?? "The exception request could not be rejected.");
      return;
    }
    onCancel();
  }

  return (
    <Dialog open onOpenChange={(open) => (!open ? onCancel() : undefined)}>
      <DialogContent
        className="max-h-[88vh] max-w-lg overflow-y-auto"
        data-testid="reject-exception-dialog"
      >
        <DialogTitle>Reject Reset Exception Request</DialogTitle>
        <DialogDescription>
          Rejecting keeps the normal BVN reset restriction in place and does
          not grant an additional reset. The request and previous reset history
          are preserved.
        </DialogDescription>

        <div className="mt-3 rounded-lg border border-border bg-surface-sunken px-3 py-2.5">
          <dl className="grid gap-2.5 sm:grid-cols-2">
            <Field label="Customer name">{request.customerName}</Field>
            <Field label="Masked BVN">
              <span className="tabular-nums">{request.maskedIdentifier}</span>
            </Field>
            <Field label="Requesting administrator" className="sm:col-span-2">
              {request.requestedBy} ({request.requestedByAccountId})
            </Field>
            <Field label="Original request reason" className="sm:col-span-2">
              {request.requestReason}
            </Field>
          </dl>
        </div>

        <div className="mt-4 space-y-1.5">
          <Label htmlFor="exception-rejection-reason">Rejection reason</Label>
          <textarea
            id="exception-rejection-reason"
            data-testid="exception-rejection-reason"
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
              setError(null);
            }}
            placeholder="Explain why this exception request is being rejected."
            className={textareaClass}
          />
          {error ? (
            <p
              className="text-[10px] font-medium text-destructive"
              role="alert"
              data-testid="exception-rejection-error"
            >
              {error}
            </p>
          ) : null}
        </div>

        <div className="mt-5 flex justify-end gap-2 border-t border-border pt-4">
          <Button type="button" variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={submit}
            disabled={reason.trim().length === 0}
            data-testid="confirm-reject-exception"
          >
            Reject Request
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
