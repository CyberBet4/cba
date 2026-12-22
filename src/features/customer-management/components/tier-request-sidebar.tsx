"use client";

import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { DocumentReviewCard } from "@/features/customer-management/components/document-review-card";
import {
  ApproveDocumentDialog,
  DeclineRequestDialog,
  RejectDocumentDialog,
} from "@/features/customer-management/components/document-rejection-dialogs";
import { DocumentPreviewDialog } from "@/features/customer-management/components/document-preview";
import { TierJourney } from "@/features/customer-management/components/tier-journey";
import {
  AccountTypeBadge,
  ChannelBadge,
  RequestStatusBadge,
} from "@/features/customer-management/components/status-badges";
import {
  approvalBlockers,
  canApproveRequest,
  currentSubmission,
  customerTierForRequest,
  documentStatusLabel,
  isTier4UpgradeRequest,
  requestHistoryLabel,
  tierLabel,
} from "@/features/customer-management/lib/tier-requests";
import { rejectionReasonLabel } from "@/features/customer-management/mock-tier-upgrade-requests";
import type {
  CompanyDirector,
  TierRequestDocument,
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
}: {
  directors: CompanyDirector[];
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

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
            return (
              <li key={director.id} data-testid={`company-director-${index + 1}`}>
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
                  <span className="inline-flex shrink-0 items-center gap-1 text-[9px] font-medium text-muted-foreground">
                    {expanded ? "Hide details" : "View details"}
                    {expanded ? (
                      <ChevronUp className="size-3" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="size-3" aria-hidden="true" />
                    )}
                  </span>
                </button>
                {expanded ? (
                  <dl
                    className="grid gap-2.5 border-t border-border bg-surface-sunken px-3 py-2.5 sm:grid-cols-2"
                    data-testid={`company-director-details-${index + 1}`}
                  >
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

  const blockers = useMemo(() => approvalBlockers(request), [request]);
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
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent
        showCloseButton
        className="fixed inset-y-0 right-0 left-auto top-0 h-full max-h-none w-full max-w-full translate-x-0 translate-y-0 overflow-hidden rounded-none border-y-0 border-r-0 border-l border-border p-0 sm:w-[560px] lg:w-[640px] xl:w-[700px]"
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

              {!readOnly && blockers.length > 0 ? (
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
                      {blockers
                        .map(
                          (document) =>
                            `${document.name} (${documentStatusLabel(
                              currentSubmission(document).reviewStatus,
                            )})`,
                        )
                        .join(", ")}
                    </p>
                  </div>
                </div>
              ) : null}

              {!readOnly && blockers.length === 0 ? (
                <div className="mt-3 flex items-center gap-2 rounded-lg border border-success-border bg-success-soft px-3 py-2.5 text-success">
                  <CheckCircle2 className="size-3.5" aria-hidden="true" />
                  <p className="text-[10px] font-medium">
                    All required documents are manually accepted for Tier{" "}
                    {targetTier}. Overall approval is available.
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
                  {blockers.length > 0
                    ? ` Approval remains disabled until all required documents are manually accepted for Tier ${targetTier}.`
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
                <Button type="button" variant="secondary" onClick={onClose}>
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
