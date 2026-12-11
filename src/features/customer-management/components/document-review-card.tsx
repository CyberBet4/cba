"use client";

import { useState } from "react";
import {
  CalendarDays,
  ChevronDown,
  ChevronUp,
  FileText,
  History,
  ImageIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DocumentStatusBadge } from "@/features/customer-management/components/status-badges";
import { DocumentPagePreview } from "@/features/customer-management/components/document-preview";
import {
  currentSubmission,
  documentStatusLabel,
  isReviewable,
  previousSubmissions,
} from "@/features/customer-management/lib/tier-requests";
import { rejectionReasonLabel } from "@/features/customer-management/mock-tier-upgrade-requests";
import type {
  TierRequestDocument,
  TierRequestStatus,
} from "@/features/customer-management/types";
import { formatDate, formatDateTime } from "@/features/reporting/lib/format";
import { cn } from "@/lib/utils";

export function DocumentReviewCard({
  document,
  requestStatus,
  selected,
  onSelect,
  onAccept,
  onReject,
  onPreview,
}: {
  document: TierRequestDocument;
  requestStatus: TierRequestStatus;
  selected: boolean;
  onSelect: (checked: boolean) => void;
  onAccept: () => void;
  onReject: () => void;
  onPreview: () => void;
}) {
  const [historyOpen, setHistoryOpen] = useState(false);
  const current = currentSubmission(document);
  const previous = previousSubmissions(document);
  const reviewable = requestStatus === "pending" && isReviewable(current);
  const slug = document.name.toLowerCase().replaceAll(" ", "-");
  const FileIcon = current.fileType === "pdf" ? FileText : ImageIcon;

  return (
    <div
      className="rounded-lg border border-border bg-card p-3"
      data-testid={`tier-document-${slug}`}
      data-document-status={current.reviewStatus}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-2">
          {reviewable ? (
            <Checkbox
              checked={selected}
              onCheckedChange={(checked) => onSelect(checked === true)}
              aria-label={`Select ${document.name}`}
              data-testid={`select-document-${slug}`}
              className="mt-0.5"
            />
          ) : null}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="text-[11px] font-semibold text-foreground">
                {document.name}
              </p>
              {document.required ? (
                <Badge variant="outline">Required</Badge>
              ) : (
                <Badge variant="muted">Optional</Badge>
              )}
            </div>
            <p className="mt-0.5 truncate text-[9px] text-muted-foreground">
              {current.fileName}
            </p>
          </div>
        </div>
        <DocumentStatusBadge status={current.reviewStatus} />
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-[130px_minmax(0,1fr)]">
        <button
          type="button"
          onClick={onPreview}
          className="group relative h-[104px] overflow-hidden rounded-md border border-border bg-surface-sunken focus-visible:ring-[2px] focus-visible:ring-ring/20 focus-visible:outline-none"
          aria-label={`View full ${document.name}`}
          data-testid={`preview-document-${slug}`}
        >
          <span className="absolute inset-0 flex justify-center overflow-hidden pt-2">
            <DocumentPagePreview
              documentName={document.name}
              submission={current}
              scale={0.4}
            />
          </span>
          <span className="absolute inset-x-0 bottom-0 bg-card/95 px-2 py-1 text-center text-[8px] font-medium text-muted-foreground">
            View Full
          </span>
        </button>

        <div className="min-w-0 space-y-1.5">
          <p className="flex items-center gap-1.5 text-[9px] text-muted-foreground">
            <CalendarDays className="size-3" aria-hidden="true" />
            Uploaded {formatDateTime(current.uploadedAt)}
          </p>
          <p className="flex items-center gap-1.5 text-[9px] text-muted-foreground">
            <FileIcon className="size-3" aria-hidden="true" />
            {current.fileType === "pdf" ? "PDF document" : "Image document"}
          </p>

          {current.reviewStatus === "resubmitted" ? (
            <p className="text-[9px] font-medium text-warning">
              Replacement uploaded. Ready for review.
            </p>
          ) : null}

          {current.reviewStatus === "rejected" ? (
            <div className="rounded-md border border-destructive-border bg-destructive-soft px-2 py-1.5">
              <p className="text-[9px] font-medium text-destructive">
                {rejectionReasonLabel(current.rejectionReason)}
              </p>
              {current.rejectionFeedback ? (
                <p className="mt-0.5 text-[9px] leading-4 text-destructive/90">
                  {current.rejectionFeedback}
                </p>
              ) : null}
              <p className="mt-1 text-[8px] text-destructive/80">
                Rejected{" "}
                {current.reviewedAt ? formatDateTime(current.reviewedAt) : "—"}
                {current.reviewedBy ? ` · ${current.reviewedBy}` : ""}
              </p>
              <p className="mt-1 text-[8px] font-medium text-destructive">
                Awaiting customer replacement.
              </p>
            </div>
          ) : null}

          {current.reviewStatus === "accepted" ? (
            <p className="text-[9px] text-success">
              Accepted
              {current.reviewedAt
                ? ` ${formatDateTime(current.reviewedAt)}`
                : ""}
              {current.reviewedBy ? ` · ${current.reviewedBy}` : ""}
            </p>
          ) : null}

          {previous.length > 0 ? (
            <p className="text-[9px] text-muted-foreground">
              {previous.length} previous submission
              {previous.length === 1 ? "" : "s"} preserved
            </p>
          ) : null}
        </div>
      </div>

      {reviewable ? (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3">
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={onAccept}
            data-testid={`accept-document-${slug}`}
          >
            Accept Document
          </Button>
          <Button
            type="button"
            size="sm"
            variant="destructive"
            onClick={onReject}
            data-testid={`reject-document-${slug}`}
          >
            Reject Document
          </Button>
          <span className="text-[9px] text-muted-foreground">
            Document decision only
          </span>
        </div>
      ) : null}

      <button
        type="button"
        onClick={() => setHistoryOpen((currentOpen) => !currentOpen)}
        className="mt-3 flex w-full items-center justify-between gap-2 border-t border-border pt-2 text-[9px] font-medium text-muted-foreground hover:text-foreground"
        aria-expanded={historyOpen}
      >
        <span className="inline-flex items-center gap-1.5">
          <History className="size-3" aria-hidden="true" />
          Review history
        </span>
        {historyOpen ? (
          <ChevronUp className="size-3" aria-hidden="true" />
        ) : (
          <ChevronDown className="size-3" aria-hidden="true" />
        )}
      </button>

      {historyOpen ? (
        <div className="mt-2 space-y-2 rounded-md border border-border bg-surface-sunken px-3 py-2.5">
          {document.submissions.map((submission, index) => (
            <div
              key={submission.id}
              className={cn(
                "space-y-1",
                index > 0 && "border-t border-border pt-2",
              )}
            >
              <p className="flex items-center justify-between gap-2 text-[9px]">
                <span className="font-medium text-foreground">
                  {index === document.submissions.length - 1
                    ? "Current submission"
                    : `Previous submission ${index + 1}`}
                </span>
                <span className="text-muted-foreground">
                  {documentStatusLabel(submission.reviewStatus)}
                </span>
              </p>
              <p className="truncate text-[8px] text-muted-foreground">
                {submission.fileName} ·{" "}
                {formatDate(submission.uploadedAt)}
              </p>
              {submission.history.map((reviewEvent) => (
                <p
                  key={reviewEvent.id}
                  className="text-[8px] text-muted-foreground"
                >
                  {formatDateTime(reviewEvent.at)} ·{" "}
                  {reviewEvent.status.replaceAll("-", " ")}
                  {reviewEvent.reviewer ? ` · ${reviewEvent.reviewer}` : ""}
                  {reviewEvent.reason
                    ? ` · ${rejectionReasonLabel(reviewEvent.reason)}`
                    : ""}
                  {reviewEvent.feedback ? ` · ${reviewEvent.feedback}` : ""}
                </p>
              ))}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
