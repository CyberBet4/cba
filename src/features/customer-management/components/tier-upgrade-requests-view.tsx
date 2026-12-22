"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  FileText,
  Search,
  XCircle,
} from "lucide-react";

import { PageHeader } from "@/components/shell/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TierJourney } from "@/features/customer-management/components/tier-journey";
import { TierRequestSidebar } from "@/features/customer-management/components/tier-request-sidebar";
import {
  AccountTypeBadge,
  ChannelBadge,
  RequestStatusBadge,
} from "@/features/customer-management/components/status-badges";
import {
  CUSTOMER_TIERS,
  canApproveRequest,
  isSupportedTierUpgradeRequest,
  isTier4UpgradeRequest,
  tierLabel,
} from "@/features/customer-management/lib/tier-requests";
import { createTierUpgradeRequests } from "@/features/customer-management/mock-tier-upgrade-requests";
import type {
  DocumentReviewEvent,
  DocumentReviewStatus,
  DocumentSubmission,
  TierRequestHistoryEvent,
  TierRequestHistoryEventType,
  TierUpgradeRequest,
} from "@/features/customer-management/types";
import { usePrototypeSession } from "@/features/auth/hooks/use-prototype-session";
import { formatDate } from "@/features/reporting/lib/format";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 8;

type RequestTab = "all" | "customer" | "partner";

const TABS: Array<{ id: RequestTab; label: string }> = [
  { id: "all", label: "All Requests" },
  { id: "customer", label: "Customers" },
  { id: "partner", label: "Partner Customers" },
];

function reviewEvent(
  status: DocumentReviewStatus,
  reviewer: string,
  options?: { reason?: string; feedback?: string },
): DocumentReviewEvent {
  return {
    id: `review_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    status,
    at: new Date().toISOString(),
    reviewer,
    ...options,
  };
}

function requestHistoryEvent(
  type: TierRequestHistoryEventType,
  actor: string,
  options?: {
    detail?: string;
    reason?: string;
    feedback?: string;
    tierAfter?: number;
  },
): TierRequestHistoryEvent {
  return {
    id: `request_hist_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    type,
    at: new Date().toISOString(),
    actor,
    ...options,
  };
}

function SummaryCard({
  label,
  value,
  tone,
  icon: Icon,
}: {
  label: string;
  value: number;
  tone: "warning" | "success" | "destructive";
  icon: typeof Clock3;
}) {
  return (
    <Card data-testid={`tier-summary-${label.toLowerCase().replaceAll(" ", "-")}`}>
      <CardContent className="flex items-center justify-between gap-3 p-4">
        <div>
          <p className="text-[9px] font-medium tracking-[0.08em] text-muted-foreground uppercase">
            {label}
          </p>
          <p className="mt-1 text-xl font-semibold tracking-[-0.02em] tabular-nums text-foreground">
            {value.toLocaleString("en-GB")}
          </p>
        </div>
        <span
          className={cn(
            "flex size-8 items-center justify-center rounded-md border",
            tone === "warning" && "border-warning-border bg-warning-soft text-warning",
            tone === "success" && "border-success-border bg-success-soft text-success",
            tone === "destructive" &&
              "border-destructive-border bg-destructive-soft text-destructive",
          )}
        >
          <Icon className="size-4" aria-hidden="true" />
        </span>
      </CardContent>
    </Card>
  );
}

export function TierUpgradeRequestsView() {
  const session = usePrototypeSession();
  const reviewer = session?.user.displayName ?? "Demo Operator";
  const [requests, setRequests] = useState<TierUpgradeRequest[]>(() =>
    createTierUpgradeRequests(),
  );
  const [tab, setTab] = useState<RequestTab>("all");
  const [status, setStatus] = useState<"all" | TierUpgradeRequest["status"]>("all");
  const [tier, setTier] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(
    null,
  );
  const [toast, setToast] = useState<string | null>(null);
  const toastTimeout = useRef<number | null>(null);

  function notify(message: string) {
    if (toastTimeout.current !== null) {
      window.clearTimeout(toastTimeout.current);
    }
    setToast(message);
    toastTimeout.current = window.setTimeout(() => {
      setToast(null);
      toastTimeout.current = null;
    }, 3500);
  }

  const counts = useMemo(
    () => ({
      pending: requests.filter((request) => request.status === "pending").length,
      approved: requests.filter((request) => request.status === "approved")
        .length,
      declined: requests.filter((request) => request.status === "declined")
        .length,
    }),
    [requests],
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return requests
      .filter(
        (request) =>
          isSupportedTierUpgradeRequest(request) &&
          (tab === "all" || request.customerKind === tab) &&
          (status === "all" || request.status === status) &&
          (tier === "all" || request.requestedTier === Number(tier)) &&
          (!query ||
            request.customerName.toLowerCase().includes(query) ||
            request.mobileNumber.toLowerCase().includes(query)),
      )
      .sort(
        (left, right) =>
          new Date(right.submittedAt).getTime() -
          new Date(left.submittedAt).getTime(),
      );
  }, [requests, tab, status, tier, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * PAGE_SIZE;
  const pageRows = filtered.slice(start, start + PAGE_SIZE);
  const selectedRequest = requests.find(
    (request) => request.id === selectedRequestId,
  );

  function updateRequest(
    requestId: string,
    updater: (request: TierUpgradeRequest) => TierUpgradeRequest,
  ) {
    setRequests((current) =>
      current.map((request) =>
        request.id === requestId ? updater(request) : request,
      ),
    );
  }

  function updateCurrentSubmission(
    requestId: string,
    documentId: string,
    updater: (submission: DocumentSubmission) => DocumentSubmission,
  ) {
    updateRequest(requestId, (request) => ({
      ...request,
      documents: request.documents.map((document) => {
        if (document.id !== documentId) return document;
        const submissions = [...document.submissions];
        const lastIndex = submissions.length - 1;
        submissions[lastIndex] = updater(submissions[lastIndex]);
        return { ...document, submissions };
      }),
    }));
  }

  function acceptDocument(requestId: string, documentId: string) {
    const reviewedAt = new Date().toISOString();
    updateCurrentSubmission(requestId, documentId, (submission) => ({
      ...submission,
      reviewStatus: "accepted",
      rejectionReason: undefined,
      rejectionFeedback: undefined,
      reviewedAt,
      reviewedBy: reviewer,
      history: [
        ...submission.history,
        reviewEvent("accepted", reviewer),
      ],
    }));
    notify("Document accepted.");
  }

  function rejectDocument(
    requestId: string,
    documentId: string,
    reason: string,
    feedback: string,
  ) {
    const reviewedAt = new Date().toISOString();
    const request = requests.find((entry) => entry.id === requestId);
    const document = request?.documents.find((entry) => entry.id === documentId);
    if (!request || !document) return;

    updateCurrentSubmission(requestId, documentId, (submission) => ({
      ...submission,
      reviewStatus: "rejected",
      rejectionReason: reason,
      rejectionFeedback: feedback || undefined,
      reviewedAt,
      reviewedBy: reviewer,
      history: [
        ...submission.history,
        reviewEvent("rejected", reviewer, {
          reason,
          feedback: feedback || undefined,
        }),
      ],
    }));

    if (document.required && request.status === "pending") {
      const isTier4 = isTier4UpgradeRequest(request);
      const targetTier = request.requestedTier;
      updateRequest(requestId, (current) => ({
        ...current,
        status: "declined",
        reviewedAt,
        reviewedBy: reviewer,
        decisionNote: `Tier ${targetTier} request declined after required document rejection: ${document.name}.`,
        history: [
          ...current.history,
          requestHistoryEvent("document-rejected", reviewer, {
            detail: `Required document rejected during Tier ${targetTier} verification: ${document.name}.`,
            reason,
            feedback: feedback || undefined,
          }),
          requestHistoryEvent("declined", "System", {
            detail: `Tier ${targetTier} upgrade request declined because ${document.name} was rejected.`,
            reason,
            feedback: feedback || undefined,
          }),
          ...(isTier4
            ? []
            : [
                requestHistoryEvent("tier-reverted", "System", {
                  detail: "Customer tier reverted from Tier 4 to Tier 3.",
                  tierAfter: 3,
                }),
              ]),
        ],
      }));
      notify(
        isTier4
          ? `Document rejected. The Tier ${targetTier} request was declined and the customer remains at Tier 3.`
          : `Document rejected. The Tier ${targetTier} request was declined and the customer reverted to Tier 3.`,
      );
      return;
    }

    notify("Document rejected.");
  }

  function acceptDirector(requestId: string, directorId: string) {
    const request = requests.find((entry) => entry.id === requestId);
    const director = request?.companyDirectors?.find(
      (entry) => entry.id === directorId,
    );
    if (!request || request.status !== "pending" || !director) return;
    const reviewedAt = new Date().toISOString();
    updateRequest(requestId, (current) => ({
      ...current,
      companyDirectors: current.companyDirectors?.map((entry) =>
        entry.id === directorId
          ? {
              ...entry,
              identificationDocument: {
                ...entry.identificationDocument,
                reviewStatus: "accepted",
                rejectionReason: undefined,
                rejectionFeedback: undefined,
                reviewedAt,
                reviewedBy: reviewer,
                history: [
                  ...entry.identificationDocument.history,
                  reviewEvent("accepted", reviewer),
                ],
              },
            }
          : entry,
      ),
      history: [
        ...current.history,
        requestHistoryEvent("director-accepted", reviewer, {
          detail: `${director.firstName} ${director.lastName} identification document accepted.`,
        }),
      ],
    }));
    notify("Director identification document accepted.");
  }

  function rejectDirector(
    requestId: string,
    directorId: string,
    reason: string,
    feedback: string,
  ) {
    const request = requests.find((entry) => entry.id === requestId);
    const director = request?.companyDirectors?.find(
      (entry) => entry.id === directorId,
    );
    if (!request || request.status !== "pending" || !director) return;
    const reviewedAt = new Date().toISOString();
    updateRequest(requestId, (current) => ({
      ...current,
      companyDirectors: current.companyDirectors?.map((entry) =>
        entry.id === directorId
          ? {
              ...entry,
              identificationDocument: {
                ...entry.identificationDocument,
                reviewStatus: "rejected",
                rejectionReason: reason,
                rejectionFeedback: feedback || undefined,
                reviewedAt,
                reviewedBy: reviewer,
                history: [
                  ...entry.identificationDocument.history,
                  reviewEvent("rejected", reviewer, {
                    reason,
                    feedback: feedback || undefined,
                  }),
                ],
              },
            }
          : entry,
      ),
      history: [
        ...current.history,
        requestHistoryEvent("director-rejected", reviewer, {
          detail: `${director.firstName} ${director.lastName} identification document rejected.`,
          reason,
          feedback: feedback || undefined,
        }),
      ],
    }));
    notify("Director identification document rejected.");
  }

  function approveRequest(requestId: string) {
    const request = requests.find((entry) => entry.id === requestId);
    if (!request || !canApproveRequest(request)) return;
    const reviewedAt = new Date().toISOString();
    const targetTier = request.requestedTier;
    updateRequest(requestId, (current) => ({
      ...current,
      status: "approved",
      reviewedAt,
      reviewedBy: reviewer,
      history: [
        ...current.history,
        requestHistoryEvent("approved", reviewer, {
          detail: `Tier ${targetTier} upgrade approved. Customer tier updated to Tier ${targetTier}.`,
          tierAfter: targetTier,
        }),
      ],
    }));
    notify(
      `Tier ${targetTier} upgrade request approved. Customer tier updated to Tier ${targetTier}.`,
    );
  }

  function declineRequest(requestId: string, feedback: string) {
    const reviewedAt = new Date().toISOString();
    const request = requests.find((entry) => entry.id === requestId);
    if (!request) return;
    const isTier4 = isTier4UpgradeRequest(request);
    const targetTier = request.requestedTier;
    updateRequest(requestId, (current) => ({
      ...current,
      status: "declined",
      reviewedAt,
      reviewedBy: reviewer,
      decisionNote: feedback || undefined,
      history: [
        ...current.history,
        requestHistoryEvent("declined", reviewer, {
          detail: feedback
            ? `Tier ${targetTier} upgrade request declined. ${feedback}`
            : `Tier ${targetTier} upgrade request declined.`,
        }),
        ...(isTier4
          ? []
          : [
              requestHistoryEvent("tier-reverted", "System", {
                detail: "Customer tier reverted from Tier 4 to Tier 3.",
                tierAfter: 3,
              }),
            ]),
      ],
    }));
    notify(
      isTier4
        ? `Tier ${targetTier} request declined. Customer remains at Tier 3.`
        : `Tier ${targetTier} request declined. Customer tier reverted to Tier 3.`,
    );
  }

  return (
    <div className="space-y-6" data-testid="tier-upgrade-requests">
      <Link
        href="/customers"
        className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        Back to Customers
      </Link>

      <PageHeader
        title="Tier Upgrade Requests"
        description="Review Tier 3 → Tier 4 and Tier 4 → Tier 5 upgrade requests. Illustrative prototype data."
        actions={<Badge variant="warning">Illustrative data</Badge>}
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <SummaryCard
          label="Pending Review"
          value={counts.pending}
          tone="warning"
          icon={Clock3}
        />
        <SummaryCard
          label="Approved"
          value={counts.approved}
          tone="success"
          icon={CheckCircle2}
        />
        <SummaryCard
          label="Declined"
          value={counts.declined}
          tone="destructive"
          icon={XCircle}
        />
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <CardTitle>Requests</CardTitle>
            <p className="text-[10px] text-muted-foreground">
              {filtered.length.toLocaleString("en-GB")} matching request
              {filtered.length === 1 ? "" : "s"}
            </p>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div
            role="tablist"
            aria-label="Request audience"
            className="flex gap-1 overflow-x-auto border-b border-border"
          >
            {TABS.map((entry) => (
              <button
                key={entry.id}
                type="button"
                role="tab"
                aria-selected={tab === entry.id}
                onClick={() => {
                  setTab(entry.id);
                  setPage(1);
                }}
                data-testid={`tier-tab-${entry.id}`}
                className={cn(
                  "relative -mb-px shrink-0 border-b-2 px-3 py-2.5 text-[12px] font-medium transition-colors focus-visible:ring-[2px] focus-visible:ring-ring/20 focus-visible:outline-none",
                  tab === entry.id
                    ? "border-foreground text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {entry.label}
              </button>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="tier-request-search">Search</Label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="tier-request-search"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Name or mobile number"
                  className="pl-8"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tier-request-status">Status</Label>
              <Select
                id="tier-request-status"
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value as typeof status);
                  setPage(1);
                }}
              >
                <option value="all">All statuses</option>
                <option value="pending">Pending Review</option>
                <option value="approved">Approved</option>
                <option value="declined">Declined</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tier-request-tier">Requested tier</Label>
              <Select
                id="tier-request-tier"
                value={tier}
                onChange={(event) => {
                  setTier(event.target.value);
                  setPage(1);
                }}
              >
                <option value="all">All tiers</option>
                {CUSTOMER_TIERS.map((option) => (
                  <option key={option} value={option}>
                    {tierLabel(option)}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <Table className="min-w-[1180px]">
            <TableHeader>
              <TableRow>
                <TableHead>S/N</TableHead>
                <TableHead>Customer name</TableHead>
                <TableHead>Mobile number</TableHead>
                <TableHead>Account type</TableHead>
                <TableHead>Channel</TableHead>
                <TableHead>Tier Upgrade</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date requested</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pageRows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="py-12">
                    <div className="text-center">
                      <p className="text-[13px] font-medium text-foreground">
                        No requests match the current filters.
                      </p>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        Adjust the status, tier or search query.
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                pageRows.map((request, index) => (
                  <TableRow
                    key={request.id}
                    data-testid="tier-request-row"
                    data-request-id={request.id}
                    data-status={request.status}
                    tabIndex={0}
                    role="link"
                    aria-label={`Open tier upgrade request ${request.reference}`}
                    onClick={() => setSelectedRequestId(request.id)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        setSelectedRequestId(request.id);
                      }
                    }}
                    className="cursor-pointer focus-visible:ring-[2px] focus-visible:ring-ring/20 focus-visible:outline-none"
                  >
                    <TableCell className="text-[11px] tabular-nums text-muted-foreground">
                      {start + index + 1}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-medium text-foreground">
                          {request.customerName}
                        </span>
                        {request.customerKind === "partner" ? (
                          <Badge variant="outline">
                            {request.partnerName ?? "Partner"}
                          </Badge>
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-[9px] text-muted-foreground">
                        {request.reference}
                      </p>
                    </TableCell>
                    <TableCell className="text-[11px] tabular-nums">
                      {request.mobileNumber}
                    </TableCell>
                    <TableCell>
                      <AccountTypeBadge accountType={request.accountType} />
                    </TableCell>
                    <TableCell>
                      <ChannelBadge channel={request.channel} />
                    </TableCell>
                    <TableCell>
                      <TierJourney
                        currentTier={request.currentTier}
                        requestedTier={request.requestedTier}
                      />
                    </TableCell>
                    <TableCell>
                      <RequestStatusBadge status={request.status} />
                    </TableCell>
                    <TableCell className="text-[10px] whitespace-nowrap">
                      {formatDate(request.submittedAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={(event) => {
                          event.stopPropagation();
                          setSelectedRequestId(request.id);
                        }}
                        data-testid={`open-request-${request.id}`}
                      >
                        <FileText className="size-3.5" aria-hidden="true" />
                        {request.status === "pending" ? "Review" : "View"}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
            <TableCaption>
              Select a request to review its required documents. Rejecting a
              required document declines the request.
            </TableCaption>
          </Table>

          <div className="flex flex-col gap-3 border-t border-border pt-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[10px] text-muted-foreground">
              {filtered.length === 0
                ? "No requests"
                : `Showing ${start + 1}–${Math.min(
                    start + PAGE_SIZE,
                    filtered.length,
                  )} of ${filtered.length.toLocaleString("en-GB")}`}
            </p>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={currentPage <= 1}
              >
                Previous
              </Button>
              <span className="min-w-[5.5rem] text-center text-[10px] text-muted-foreground">
                Page {currentPage} of {totalPages}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setPage((current) => Math.min(totalPages, current + 1))
                }
                disabled={currentPage >= totalPages}
              >
                Next
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {selectedRequest ? (
        <TierRequestSidebar
          key={selectedRequest.id}
          request={selectedRequest}
          reviewer={reviewer}
          onClose={() => setSelectedRequestId(null)}
          onAcceptDocument={(documentId) =>
            acceptDocument(selectedRequest.id, documentId)
          }
          onRejectDocument={(documentId, reason, feedback) =>
            rejectDocument(selectedRequest.id, documentId, reason, feedback)
          }
          onAcceptDirector={(directorId) =>
            acceptDirector(selectedRequest.id, directorId)
          }
          onRejectDirector={(directorId, reason, feedback) =>
            rejectDirector(selectedRequest.id, directorId, reason, feedback)
          }
          onApprove={() => approveRequest(selectedRequest.id)}
          onDecline={(feedback) =>
            declineRequest(selectedRequest.id, feedback)
          }
        />
      ) : null}

      {toast ? (
        <div
          role="status"
          className="fixed right-4 bottom-4 z-[60] max-w-sm rounded-lg border border-border bg-card px-4 py-3 text-[11px] text-foreground shadow-lg"
          data-testid="tier-review-toast"
        >
          {toast}
        </div>
      ) : null}
    </div>
  );
}
