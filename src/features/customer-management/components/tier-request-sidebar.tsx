"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { DocumentReviewCard } from "@/features/customer-management/components/document-review-card";
import {
  BulkRejectDocumentsDialog,
  DeclineRequestDialog,
  RejectDocumentDialog,
} from "@/features/customer-management/components/document-rejection-dialogs";
import { DocumentPreviewDialog } from "@/features/customer-management/components/document-preview";
import {
  RequestStatusBadge,
} from "@/features/customer-management/components/status-badges";
import {
  approvalBlockers,
  canApproveRequest,
  currentSubmission,
  documentStatusLabel,
  reviewableDocuments,
  tierLabel,
} from "@/features/customer-management/lib/tier-requests";
import type {
  TierRequestDocument,
  TierUpgradeRequest,
} from "@/features/customer-management/types";
import {
  formatDate,
  formatDateTime,
} from "@/features/reporting/lib/format";

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
        {label}
      </p>
      <p className="mt-0.5 text-[11px] break-words text-foreground">{value}</p>
    </div>
  );
}

export function TierRequestSidebar({
  request,
  reviewer,
  onClose,
  onAcceptDocument,
  onRejectDocument,
  onRejectDocuments,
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
  onRejectDocuments: (
    decisions: Array<{ documentId: string; reason: string; feedback: string }>,
  ) => void;
  onApprove: () => void;
  onDecline: (feedback: string) => void;
}) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [previewDocument, setPreviewDocument] =
    useState<TierRequestDocument | null>(null);
  const [rejectDocument, setRejectDocument] =
    useState<TierRequestDocument | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [declineOpen, setDeclineOpen] = useState(false);

  const reviewable = useMemo(
    () => reviewableDocuments(request),
    [request],
  );
  const blockers = useMemo(() => approvalBlockers(request), [request]);
  const allSelected =
    reviewable.length > 0 &&
    reviewable.every((document) => selectedIds.includes(document.id));
  const selectedDocuments = request.documents.filter((document) =>
    selectedIds.includes(document.id),
  );
  const approvalAllowed = canApproveRequest(request);
  const readOnly = request.status !== "pending";

  function toggleSelection(documentId: string, selected: boolean) {
    setSelectedIds((current) =>
      selected
        ? [...new Set([...current, documentId])]
        : current.filter((id) => id !== documentId),
    );
  }

  function toggleAll() {
    setSelectedIds(allSelected ? [] : reviewable.map((document) => document.id));
  }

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
                <InfoItem label="Mobile number" value={request.mobileNumber} />
                <InfoItem
                  label="Current tier"
                  value={tierLabel(request.currentTier)}
                />
                <InfoItem
                  label="Requested tier"
                  value={tierLabel(request.requestedTier)}
                />
                <InfoItem
                  label="Submission date"
                  value={formatDateTime(request.submittedAt)}
                />
                <InfoItem label="Channel" value={request.channel} />
                <InfoItem
                  label="Account number"
                  value={request.accountNumber ?? "Not applicable"}
                />
                {request.partnerName ? (
                  <InfoItem label="Partner" value={request.partnerName} />
                ) : null}
                {request.reviewedAt ? (
                  <InfoItem
                    label="Request decision"
                    value={`${formatDate(request.reviewedAt)}${
                      request.reviewedBy ? ` · ${request.reviewedBy}` : ""
                    }`}
                  />
                ) : null}
                {request.decisionNote ? (
                  <InfoItem
                    label="Decision note"
                    value={request.decisionNote}
                  />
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
                    Uploaded documents
                  </h2>
                  <p className="mt-0.5 text-[10px] text-muted-foreground">
                    Review each document independently. A document rejection
                    does not decline the request.
                  </p>
                </div>
                <Badge variant="outline">
                  {request.documents.length} document
                  {request.documents.length === 1 ? "" : "s"}
                </Badge>
              </div>

              {!readOnly && reviewable.length > 0 ? (
                <div className="mt-3 rounded-lg border border-border bg-surface-sunken px-3 py-2.5">
                  <label className="flex items-center gap-2 text-[10px] font-medium text-foreground">
                    <Checkbox
                      checked={allSelected}
                      onCheckedChange={toggleAll}
                      aria-label="Select all reviewable documents"
                      data-testid="select-all-documents"
                    />
                    Select all reviewable documents
                  </label>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[10px] text-muted-foreground">
                      {selectedIds.length} document
                      {selectedIds.length === 1 ? "" : "s"} selected
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      {selectedIds.length > 0 ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setSelectedIds([])}
                        >
                          Clear selected
                        </Button>
                      ) : null}
                      <Button
                        type="button"
                        size="sm"
                        variant="destructive"
                        disabled={selectedIds.length === 0}
                        onClick={() => setBulkOpen(true)}
                        data-testid="bulk-reject-button"
                      >
                        Reject Selected Documents
                      </Button>
                    </div>
                  </div>
                </div>
              ) : null}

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
                    All required documents are accepted. Overall approval is
                    available.
                  </p>
                </div>
              ) : null}

              <div className="mt-3 space-y-3">
                {request.documents.map((document) => (
                  <DocumentReviewCard
                    key={document.id}
                    document={document}
                    requestStatus={request.status}
                    selected={selectedIds.includes(document.id)}
                    onSelect={(checked) =>
                      toggleSelection(document.id, checked)
                    }
                    onAccept={() => onAcceptDocument(document.id)}
                    onReject={() => setRejectDocument(document)}
                    onPreview={() => setPreviewDocument(document)}
                  />
                ))}
              </div>
            </section>
          </div>

          <footer className="shrink-0 border-t border-border bg-card px-5 py-4">
            {request.status === "pending" ? (
              <div className="flex flex-col gap-3">
                <p className="text-[9px] text-muted-foreground">
                  Reviewing as {reviewer}. Overall request decisions are
                  separate from document review.
                  {blockers.length > 0
                    ? " Approval remains disabled until all required documents are accepted."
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
                  This request is {request.status} and read-only.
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
            onOpenChange={(open) => (!open ? setPreviewDocument(null) : undefined)}
            documentName={previewDocument.name}
            submission={currentSubmission(previewDocument)}
          />
        ) : null}

        {rejectDocument && currentDocumentForRejection ? (
          <RejectDocumentDialog
            key={rejectDocument.id}
            document={rejectDocument}
            onCancel={() => setRejectDocument(null)}
            onSubmit={(reason, feedback) => {
              onRejectDocument(rejectDocument.id, reason, feedback);
              setRejectDocument(null);
            }}
          />
        ) : null}

        {bulkOpen ? (
          <BulkRejectDocumentsDialog
            key={selectedIds.join("-")}
            documents={selectedDocuments}
            onCancel={() => setBulkOpen(false)}
            onSubmit={(decisions) => {
              onRejectDocuments(decisions);
              setBulkOpen(false);
              setSelectedIds([]);
            }}
          />
        ) : null}

        {declineOpen ? (
          <DeclineRequestDialog
            requestReference={request.reference}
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
