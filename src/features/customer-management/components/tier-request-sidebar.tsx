"use client";

import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  ImageIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  useAnimatedDialogClose,
} from "@/components/ui/dialog";
import { DocumentReviewCard } from "@/features/customer-management/components/document-review-card";
import {
  ApproveDocumentDialog,
  DeclineRequestDialog,
  RejectDocumentDialog,
} from "@/features/customer-management/components/document-rejection-dialogs";
import {
  DocumentPagePreview,
  DocumentPreviewDialog,
} from "@/features/customer-management/components/document-preview";
import { TierJourney } from "@/features/customer-management/components/tier-journey";
import {
  AccountTypeBadge,
  ChannelBadge,
  DocumentStatusBadge,
  RequestStatusBadge,
} from "@/features/customer-management/components/status-badges";
import {
  approvalBlockers,
  canApproveRequest,
  currentSubmission,
  customerTierForRequest,
  directorApprovalBlockers,
  documentStatusLabel,
  isTier4UpgradeRequest,
  requestHistoryLabel,
  tierLabel,
} from "@/features/customer-management/lib/tier-requests";
import { rejectionReasonLabel } from "@/features/customer-management/mock-tier-upgrade-requests";
import type {
  CompanyDirector,
  TierRequestDocument,
  TierRequestStatus,
  TierUpgradeRequest,
} from "@/features/customer-management/types";
import { formatDate, formatDateTime } from "@/features/reporting/lib/format";

function InfoItem({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div>
      <p className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
        {label}
      </p>
      <div className="mt-1 text-[11px] break-words text-foreground">
        {children}
      </div>
    </div>
  );
}

function InfoValue({ value }: { value: string }) {
  return <p className="text-[11px] break-words text-foreground">{value}</p>;
}

function CompanyDirectorsSection({
  directors,
  requestStatus,
  onPreview,
  onAccept,
  onReject,
}: {
  directors: CompanyDirector[];
  requestStatus: TierRequestStatus;
  onPreview: (director: CompanyDirector, index: number) => void;
  onAccept: (director: CompanyDirector, index: number) => void;
  onReject: (director: CompanyDirector, index: number) => void;
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const readOnly = requestStatus !== "pending";

  return (
    <section
      aria-labelledby="company-directors-heading"
      className="mt-5"
      data-testid="company-directors-section"
    >
      <div className="flex flex-wrap items-center gap-2">
        <h2
          id="company-directors-heading"
          className="text-[12px] font-semibold text-foreground"
        >
          Company Directors ({directors.length})
        </h2>
        <Badge variant="muted">Optional</Badge>
      </div>
      <p className="mt-0.5 text-[10px] text-muted-foreground">
        Optional. Company directors are not required for approval.
      </p>

      {directors.length === 0 ? (
        <p
          className="mt-2 rounded-md border border-border bg-surface-sunken px-3 py-2.5 text-[10px] text-muted-foreground"
          data-testid="company-directors-empty"
        >
          No company directors provided.
        </p>
      ) : (
        <ul className="mt-2 divide-y divide-border rounded-md border border-border bg-card">
          {directors.map((director, index) => {
            const fullName = `${director.firstName} ${director.lastName}`;
            const expanded = expandedId === director.id;
            const document = director.identificationDocument;
            const FileIcon = document.fileType === "pdf" ? FileText : ImageIcon;
            const status = document.reviewStatus;
            const canAccept = !readOnly && status !== "accepted";
            const canReject = !readOnly && status !== "rejected";
            return (
              <li
                key={director.id}
                data-testid={`company-director-${index + 1}`}
                data-director-status={status}
              >
                <button
                  type="button"
                  onClick={() =>
                    setExpandedId((current) =>
                      current === director.id ? null : director.id,
                    )
                  }
                  aria-expanded={expanded}
                  className="flex w-full items-start justify-between gap-2 px-3 py-2.5 text-left focus-visible:ring-[2px] focus-visible:ring-ring/20 focus-visible:outline-none"
                  data-testid={`company-director-toggle-${index + 1}`}
                >
                  <span className="min-w-0 text-[10px] text-foreground">
                    <span className="font-medium">Director {index + 1}</span> —{" "}
                    {fullName} | {director.email}
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-2">
                    <span data-testid={`company-director-status-${index + 1}`}>
                      <DocumentStatusBadge status={status} />
                    </span>
                    <span className="inline-flex items-center gap-1 text-[9px] font-medium text-muted-foreground">
                      {expanded ? "Hide details" : "View details"}
                      {expanded ? (
                        <ChevronUp className="size-3" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="size-3" aria-hidden="true" />
                      )}
                    </span>
                  </span>
                </button>
                {expanded ? (
                  <div
                    className="border-t border-border bg-surface-sunken px-3 py-3"
                    data-testid={`company-director-details-${index + 1}`}
                  >
                    <dl className="grid gap-2.5 sm:grid-cols-2">
                      <InfoItem label="First Name">
                        <InfoValue value={director.firstName} />
                      </InfoItem>
                      <InfoItem label="Last Name">
                        <InfoValue value={director.lastName} />
                      </InfoItem>
                      <InfoItem label="Email">
                        <InfoValue value={director.email} />
                      </InfoItem>
                      <InfoItem label="Phone Number">
                        <InfoValue value={director.phoneNumber} />
                      </InfoItem>
                      <InfoItem label="Date of Birth">
                        <InfoValue value={formatDate(director.dateOfBirth)} />
                      </InfoItem>
                      <InfoItem label="Means of Identification">
                        <InfoValue value={director.meansOfIdentification} />
                      </InfoItem>
                    </dl>

                    <div
                      className="mt-3 rounded-md border border-border bg-card p-2.5"
                      data-testid={`company-director-identification-${index + 1}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[10px] font-semibold text-foreground">
                            Identification Document
                          </p>
                          <p className="mt-0.5 truncate text-[9px] text-muted-foreground">
                            {document.fileName}
                          </p>
                        </div>
                        <DocumentStatusBadge status={status} />
                      </div>

                      <div className="mt-2.5 grid gap-2.5 sm:grid-cols-[112px_minmax(0,1fr)]">
                        <button
                          type="button"
                          onClick={() => onPreview(director, index)}
                          className="group relative h-[92px] overflow-hidden rounded-md border border-border bg-surface-sunken focus-visible:ring-[2px] focus-visible:ring-ring/20 focus-visible:outline-none"
                          aria-label={`View full identification document for ${fullName}`}
                          data-testid={`preview-company-director-document-${index + 1}`}
                        >
                          <span className="absolute inset-0 flex justify-center overflow-hidden pt-1.5">
                            <DocumentPagePreview
                              documentName={director.meansOfIdentification}
                              submission={document}
                              scale={0.33}
                            />
                          </span>
                          <span className="absolute inset-x-0 bottom-0 bg-card/95 px-2 py-1 text-center text-[8px] font-medium text-muted-foreground">
                            View Full
                          </span>
                        </button>

                        <div className="min-w-0 space-y-1.5">
                          <p className="flex items-center gap-1.5 text-[9px] text-muted-foreground">
                            <FileIcon className="size-3" aria-hidden="true" />
                            {document.fileType === "pdf"
                              ? "PDF document"
                              : "Image document"}
                          </p>
                          <p className="flex items-center gap-1.5 text-[9px] text-muted-foreground">
                            <CalendarDays
                              className="size-3"
                              aria-hidden="true"
                            />
                            Uploaded {formatDateTime(document.uploadedAt)}
                          </p>

                          {status === "pending" ? (
                            <p className="text-[9px] font-medium text-warning">
                              Awaiting administrative review.
                            </p>
                          ) : null}

                          {status === "accepted" ? (
                            <p className="text-[9px] text-success">
                              Accepted
                              {document.reviewedAt
                                ? ` ${formatDateTime(document.reviewedAt)}`
                                : ""}
                              {document.reviewedBy
                                ? ` · ${document.reviewedBy}`
                                : ""}
                            </p>
                          ) : null}

                          {status === "rejected" ? (
                            <div className="rounded-md border border-destructive-border bg-destructive-soft px-2 py-1.5">
                              <p className="text-[9px] font-medium text-destructive">
                                Rejected ·{" "}
                                {rejectionReasonLabel(
                                  document.rejectionReason,
                                )}
                              </p>
                              {document.rejectionFeedback ? (
                                <p className="mt-0.5 text-[9px] leading-4 text-destructive/90">
                                  {document.rejectionFeedback}
                                </p>
                              ) : null}
                              <p className="mt-0.5 text-[8px] text-destructive/80">
                                Rejected{" "}
                                {document.reviewedAt
                                  ? formatDateTime(document.reviewedAt)
                                  : "—"}
                                {document.reviewedBy
                                  ? ` · ${document.reviewedBy}`
                                  : ""}
                              </p>
                            </div>
                          ) : null}

                          {canAccept || canReject ? (
                            <div className="flex flex-wrap gap-2 pt-1">
                              {canAccept ? (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="secondary"
                                  onClick={() => onAccept(director, index)}
                                  data-testid={`accept-company-director-document-${index + 1}`}
                                >
                                  Accept Document
                                </Button>
                              ) : null}
                              {canReject ? (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="destructive"
                                  onClick={() => onReject(director, index)}
                                  data-testid={`reject-company-director-document-${index + 1}`}
                                >
                                  Reject Document
                                </Button>
                              ) : null}
                            </div>
                          ) : null}
                        </div>
                      </div>

                      <div
                        className="mt-3 border-t border-border pt-2"
                        data-testid={`company-director-review-history-${index + 1}`}
                      >
                        <p className="text-[9px] font-medium text-muted-foreground">
                          Review history
                        </p>
                        <ul className="mt-1 space-y-1">
                          {document.history.map((reviewEvent) => (
                            <li
                              key={reviewEvent.id}
                              className="text-[8px] leading-4 text-muted-foreground"
                            >
                              {formatDateTime(reviewEvent.at)} ·{" "}
                              {reviewEvent.status === "uploaded"
                                ? "Uploaded"
                                : reviewEvent.status === "accepted"
                                  ? "Accepted"
                                  : reviewEvent.status === "rejected"
                                    ? "Rejected"
                                    : "Resubmitted"}
                              {reviewEvent.reviewer
                                ? ` · ${reviewEvent.reviewer}`
                                : ""}
                              {reviewEvent.reason
                                ? ` · ${rejectionReasonLabel(reviewEvent.reason)}`
                                : ""}
                              {reviewEvent.feedback
                                ? ` · ${reviewEvent.feedback}`
                                : ""}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export function TierRequestSidebar({
  request,
  reviewer,
  onClose,
  onAcceptDocument,
  onRejectDocument,
  onAcceptDirector,
  onRejectDirector,
  onApprove,
  onDecline,
}: {
  request: TierUpgradeRequest;
  reviewer: string;
  onClose: () => void;
  onAcceptDocument: (documentId: string) => void;
  onRejectDocument: (
    documentId: string,
    reason: string,
    feedback: string,
  ) => void;
  onAcceptDirector: (directorId: string) => void;
  onRejectDirector: (
    directorId: string,
    reason: string,
    feedback: string,
  ) => void;
  onApprove: () => void;
  onDecline: (feedback: string) => void;
}) {
  const [previewDocument, setPreviewDocument] =
    useState<TierRequestDocument | null>(null);
  const [approveDocument, setApproveDocument] =
    useState<TierRequestDocument | null>(null);
  const [rejectDocument, setRejectDocument] =
    useState<TierRequestDocument | null>(null);
  const [declineOpen, setDeclineOpen] = useState(false);
  const dialog = useAnimatedDialogClose(onClose, 235);
  const [previewDirector, setPreviewDirector] = useState<{
    director: CompanyDirector;
    index: number;
  } | null>(null);
  const [approveDirector, setApproveDirector] = useState<{
    director: CompanyDirector;
    index: number;
  } | null>(null);
  const [rejectDirector, setRejectDirector] = useState<{
    director: CompanyDirector;
    index: number;
  } | null>(null);

  const blockers = useMemo(() => approvalBlockers(request), [request]);
  const directorBlockers = useMemo(() => {
    const blockedIds = new Set(
      directorApprovalBlockers(request).map((director) => director.id),
    );
    return (request.companyDirectors ?? [])
      .map((director, index) => ({ director, index }))
      .filter(({ director }) => blockedIds.has(director.id));
  }, [request]);
  const totalBlockers = blockers.length + directorBlockers.length;
  const hasDirectors = (request.companyDirectors?.length ?? 0) > 0;
  const approvalAllowed = canApproveRequest(request);
  const readOnly = request.status !== "pending";
  const customerTier = customerTierForRequest(request);
  const isTier4Upgrade = isTier4UpgradeRequest(request);
  const targetTier = request.requestedTier;
  const declineCopy = isTier4Upgrade
    ? "keeps the customer at Tier 3"
    : "reverts the customer to Tier 3";

  const currentDocumentForRejection = rejectDocument
    ? currentSubmission(rejectDocument)
    : null;

  return (
    <Dialog open={dialog.open} onOpenChange={dialog.onOpenChange}>
      <DialogContent
        showCloseButton
        motion="drawer-right"
        className="fixed inset-y-0 right-0 left-auto top-0 z-40 h-full max-h-none w-full max-w-full translate-x-0 translate-y-0 overflow-hidden rounded-none border-y-0 border-r-0 border-l border-border p-0 sm:w-[560px] lg:w-[640px] xl:w-[700px]"
        data-testid="tier-request-sidebar"
      >
        <div className="flex h-full flex-col">
          <header className="shrink-0 border-b border-border px-5 py-4 pr-14">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <DialogTitle>{request.customerName}</DialogTitle>
                <DialogDescription>
                  Tier upgrade request {request.reference} ·{" "}
                  {request.customerKind === "partner"
                    ? "Partner Customer"
                    : "Customer"}
                </DialogDescription>
              </div>
              <RequestStatusBadge status={request.status} />
            </div>
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
            <section aria-labelledby="request-information-heading">
              <h2
                id="request-information-heading"
                className="text-[12px] font-semibold text-foreground"
              >
                Customer and request information
              </h2>
              <dl className="mt-2 grid gap-3 sm:grid-cols-2">
                <InfoItem label="Mobile number">
                  <InfoValue value={request.mobileNumber} />
                </InfoItem>
                <InfoItem label="Account type">
                  <AccountTypeBadge accountType={request.accountType} />
                </InfoItem>
                <InfoItem label="Tier upgrade">
                  <TierJourney
                    currentTier={request.currentTier}
                    requestedTier={request.requestedTier}
                    size="large"
                  />
                </InfoItem>
                <InfoItem label="Customer tier">
                  <Badge
                    variant={
                      request.status === "approved"
                        ? "success"
                        : request.status === "declined"
                          ? "destructive"
                          : "warning"
                    }
                    data-testid="customer-tier-badge"
                  >
                    {tierLabel(customerTier)}
                  </Badge>
                  <p className="mt-1 text-[9px] text-muted-foreground">
                    {request.status === "pending"
                      ? `Tier ${
                          request.currentTier ?? (isTier4Upgrade ? 3 : 4)
                        } until the Tier ${targetTier} request is approved.`
                      : request.status === "approved"
                        ? `Upgraded to Tier ${targetTier} on approval.`
                        : isTier4Upgrade
                          ? "Remains at Tier 3 after decline."
                          : "Reverted to Tier 3 on decline."}
                  </p>
                </InfoItem>
                <InfoItem label="Submission date">
                  <InfoValue value={formatDateTime(request.submittedAt)} />
                </InfoItem>
                <InfoItem label="Channel">
                  <ChannelBadge channel={request.channel} />
                </InfoItem>
                <InfoItem label="Account number">
                  <InfoValue value={request.accountNumber ?? "Not applicable"} />
                </InfoItem>
                {request.partnerName ? (
                  <InfoItem label="Partner">
                    <InfoValue value={request.partnerName} />
                  </InfoItem>
                ) : null}
                {request.reviewedAt ? (
                  <InfoItem label="Request decision">
                    <InfoValue
                      value={`${formatDate(request.reviewedAt)}${
                        request.reviewedBy ? ` · ${request.reviewedBy}` : ""
                      }`}
                    />
                  </InfoItem>
                ) : null}
                {request.decisionNote ? (
                  <InfoItem label="Decision note">
                    <InfoValue value={request.decisionNote} />
                  </InfoItem>
                ) : null}
              </dl>
            </section>

            <section
              aria-labelledby="uploaded-documents-heading"
              className="mt-5"
            >
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2
                    id="uploaded-documents-heading"
                    className="text-[12px] font-semibold text-foreground"
                  >
                    {isTier4Upgrade
                      ? "Required documents"
                      : "Uploaded documents"}
                  </h2>
                  <p className="mt-0.5 text-[10px] text-muted-foreground">
                    {isTier4Upgrade
                      ? "Four required documents must be accepted before approval. Rejecting any required document declines the request and keeps the customer at Tier 3."
                      : "Tier 4 documents were auto-approved during onboarding and now require manual Tier 5 verification. Rejecting any required document declines the request and reverts the customer to Tier 3."}
                  </p>
                </div>
                <Badge variant="outline">
                  {request.documents.length} document
                  {request.documents.length === 1 ? "" : "s"}
                </Badge>
              </div>

              {!readOnly && totalBlockers > 0 ? (
                <div className="mt-3 flex items-start gap-2 rounded-lg border border-warning-border bg-warning-soft px-3 py-2.5 text-warning">
                  <AlertTriangle
                    className="mt-0.5 size-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-[10px] font-medium">
                      Overall approval is blocked
                    </p>
                    <p className="mt-0.5 text-[9px] leading-4">
                      {[
                        ...blockers.map(
                          (document) =>
                            `${document.name} (${documentStatusLabel(
                              currentSubmission(document).reviewStatus,
                            )})`,
                        ),
                        ...directorBlockers.map(
                          ({ director, index }) =>
                            `Director ${index + 1} ${director.firstName} ${
                              director.lastName
                            } (${documentStatusLabel(
                              director.identificationDocument.reviewStatus,
                            )})`,
                        ),
                      ].join(", ")}
                    </p>
                  </div>
                </div>
              ) : null}

              {!readOnly && totalBlockers === 0 ? (
                <div className="mt-3 flex items-center gap-2 rounded-lg border border-success-border bg-success-soft px-3 py-2.5 text-success">
                  <CheckCircle2 className="size-3.5" aria-hidden="true" />
                  <p className="text-[10px] font-medium">
                    {isTier4Upgrade && hasDirectors
                      ? "All required documents and submitted director identification documents are accepted for Tier 4. Overall approval is available."
                      : `All required documents are manually accepted for Tier ${targetTier}. Overall approval is available.`}
                  </p>
                </div>
              ) : null}

              <div className="mt-3 space-y-3">
                {request.documents.map((document) => (
                  <DocumentReviewCard
                    key={document.id}
                    document={document}
                    requestStatus={request.status}
                    requestedTier={request.requestedTier}
                    onAccept={() => setApproveDocument(document)}
                    onReject={() => setRejectDocument(document)}
                    onPreview={() => setPreviewDocument(document)}
                  />
                ))}
              </div>
            </section>

            {isTier4Upgrade ? (
              <CompanyDirectorsSection
                directors={request.companyDirectors ?? []}
                requestStatus={request.status}
                onPreview={(director, index) =>
                  setPreviewDirector({ director, index })
                }
                onAccept={(director, index) =>
                  setApproveDirector({ director, index })
                }
                onReject={(director, index) =>
                  setRejectDirector({ director, index })
                }
              />
            ) : null}

            <section
              aria-labelledby="request-history-heading"
              className="mt-5"
              data-testid="request-history"
            >
              <h2
                id="request-history-heading"
                className="text-[12px] font-semibold text-foreground"
              >
                Request history
              </h2>
              <p className="mt-0.5 text-[10px] text-muted-foreground">
                {isTier4Upgrade
                  ? "Append-only record of this Tier 4 request and customer tier changes."
                  : "Append-only record of this Tier 5 request and customer tier changes. Original Tier 4 upgrade records are preserved."}
              </p>
              <ol className="mt-2 space-y-2.5 rounded-md border border-border bg-surface-sunken px-3 py-2.5">
                {request.history.map((historyEvent) => (
                  <li
                    key={historyEvent.id}
                    className="text-[9px] text-muted-foreground"
                    data-testid={`request-history-${historyEvent.type}`}
                  >
                    <p className="font-medium text-foreground">
                      {requestHistoryLabel(historyEvent.type)}
                    </p>
                    <p className="mt-0.5">
                      {formatDateTime(historyEvent.at)} ·{" "}
                      {historyEvent.actor}
                      {historyEvent.tierAfter !== undefined
                        ? ` · Customer tier: Tier ${historyEvent.tierAfter}`
                        : ""}
                    </p>
                    {historyEvent.detail ? (
                      <p className="mt-0.5 leading-4">{historyEvent.detail}</p>
                    ) : null}
                    {historyEvent.reason ? (
                      <p className="mt-0.5">
                        Reason: {rejectionReasonLabel(historyEvent.reason)}
                      </p>
                    ) : null}
                    {historyEvent.feedback ? (
                      <p className="mt-0.5">
                        Feedback: {historyEvent.feedback}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ol>
            </section>
          </div>

          <footer className="shrink-0 border-t border-border bg-card px-5 py-4">
            {request.status === "pending" ? (
              <div className="flex flex-col gap-3">
                <p className="text-[9px] text-muted-foreground">
                  Reviewing as {reviewer}. Approving upgrades the customer to
                  Tier {targetTier}; rejecting a required document or declining
                  the request {declineCopy}.
                  {totalBlockers > 0
                    ? isTier4Upgrade && hasDirectors
                      ? " Approval remains disabled until all required documents and submitted director identification documents are accepted."
                      : ` Approval remains disabled until all required documents are manually accepted for Tier ${targetTier}.`
                    : ""}
                </p>
                <div className="flex items-center justify-between gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setDeclineOpen(true)}
                    data-testid="decline-request-button"
                  >
                    Decline Request
                  </Button>
                  <Button
                    type="button"
                    onClick={onApprove}
                    disabled={!approvalAllowed}
                    title={
                      approvalAllowed
                        ? "Approve tier upgrade request"
                        : "All required documents must be accepted before approval"
                    }
                    data-testid="approve-request-button"
                  >
                    Approve Request
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2">
                <p className="text-[10px] text-muted-foreground">
                  This request is {request.status} and read-only.{" "}
                  {request.status === "approved"
                    ? `Customer tier updated to Tier ${targetTier}.`
                    : isTier4Upgrade
                      ? "Customer tier remains at Tier 3."
                      : "Customer tier reverted to Tier 3."}
                </p>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => dialog.requestClose()}
                >
                  Close
                </Button>
              </div>
            )}
          </footer>
        </div>

        {previewDocument ? (
          <DocumentPreviewDialog
            open
            onOpenChange={(open) =>
              !open ? setPreviewDocument(null) : undefined
            }
            documentName={previewDocument.name}
            submission={currentSubmission(previewDocument)}
          />
        ) : null}

        {approveDocument ? (
          <ApproveDocumentDialog
            key={approveDocument.id}
            document={approveDocument}
            onCancel={() => setApproveDocument(null)}
            onConfirm={() => {
              onAcceptDocument(approveDocument.id);
              setApproveDocument(null);
            }}
          />
        ) : null}

        {rejectDocument && currentDocumentForRejection ? (
          <RejectDocumentDialog
            key={rejectDocument.id}
            document={rejectDocument}
            requestedTier={request.requestedTier}
            onCancel={() => setRejectDocument(null)}
            onSubmit={(reason, feedback) => {
              onRejectDocument(rejectDocument.id, reason, feedback);
              setRejectDocument(null);
            }}
          />
        ) : null}

        {previewDirector ? (
          <DocumentPreviewDialog
            open
            onOpenChange={(open) =>
              !open ? setPreviewDirector(null) : undefined
            }
            documentName={`${previewDirector.director.firstName} ${previewDirector.director.lastName} — Identification Document`}
            submission={previewDirector.director.identificationDocument}
          />
        ) : null}

        {approveDirector ? (
          <ApproveDocumentDialog
            key={approveDirector.director.id}
            document={{
              name: `${approveDirector.director.firstName} ${approveDirector.director.lastName} — Identification Document`,
            }}
            onCancel={() => setApproveDirector(null)}
            onConfirm={() => {
              onAcceptDirector(approveDirector.director.id);
              setApproveDirector(null);
            }}
          />
        ) : null}

        {rejectDirector ? (
          <RejectDocumentDialog
            key={rejectDirector.director.id}
            document={{
              name: `${rejectDirector.director.firstName} ${rejectDirector.director.lastName} — Identification Document`,
            }}
            requestedTier={request.requestedTier}
            scope="director"
            onCancel={() => setRejectDirector(null)}
            onSubmit={(reason, feedback) => {
              onRejectDirector(rejectDirector.director.id, reason, feedback);
              setRejectDirector(null);
            }}
          />
        ) : null}

        {declineOpen ? (
          <DeclineRequestDialog
            requestReference={request.reference}
            requestedTier={request.requestedTier}
            onCancel={() => setDeclineOpen(false)}
            onSubmit={(feedback) => {
              onDecline(feedback);
              setDeclineOpen(false);
            }}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
