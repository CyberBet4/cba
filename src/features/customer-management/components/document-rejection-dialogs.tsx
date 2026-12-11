"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  DOCUMENT_REJECTION_REASONS,
  rejectionReasonLabel,
} from "@/features/customer-management/mock-tier-upgrade-requests";
import type { TierRequestDocument } from "@/features/customer-management/types";

const textareaClass =
  "min-h-24 w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground shadow-xs placeholder:text-muted-foreground/85 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/20 focus-visible:outline-none";

export function RejectDocumentDialog({
  document,
  onCancel,
  onSubmit,
}: {
  document: TierRequestDocument;
  onCancel: () => void;
  onSubmit: (reason: string, feedback: string) => void;
}) {
  const [reason, setReason] = useState("");
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState<string | null>(null);

  function submit() {
    if (!reason) {
      setError("Select a rejection reason.");
      return;
    }
    if (reason === "other" && feedback.trim().length === 0) {
      setError("Provide a short explanation when selecting Other.");
      return;
    }
    onSubmit(reason, feedback.trim());
  }

  return (
    <Dialog open onOpenChange={(open) => (!open ? onCancel() : undefined)}>
      <DialogContent data-testid="reject-document-dialog">
        <DialogTitle>Reject document</DialogTitle>
        <DialogDescription>
          This rejects only this document. The overall tier upgrade request
          remains pending.
        </DialogDescription>

        <div className="mt-4 rounded-lg border border-border bg-surface-sunken px-3 py-2.5">
          <p className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
            Document
          </p>
          <p className="mt-1 text-[12px] font-medium text-foreground">
            {document.name}
          </p>
        </div>

        <div className="mt-4 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="document-rejection-reason">
              Rejection reason
            </Label>
            <Select
              id="document-rejection-reason"
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                setError(null);
              }}
            >
              <option value="">Select a reason</option>
              {DOCUMENT_REJECTION_REASONS.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="document-rejection-feedback">
              Additional feedback (optional)
            </Label>
            <textarea
              id="document-rejection-feedback"
              value={feedback}
              onChange={(event) => {
                setFeedback(event.target.value);
                setError(null);
              }}
              placeholder="Provide more details to help the customer correct this document."
              className={textareaClass}
            />
          </div>

          {error ? (
            <p className="text-[11px] font-medium text-destructive" role="alert">
              {error}
            </p>
          ) : null}

          <div className="rounded-lg border border-border px-3 py-3">
            <p className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
              Confirmation preview
            </p>
            <p className="mt-1 text-[11px] text-foreground">
              {document.name}
            </p>
            <p className="mt-0.5 text-[10px] text-muted-foreground">
              {reason ? rejectionReasonLabel(reason) : "No reason selected"}
            </p>
            {feedback.trim() ? (
              <p className="mt-1 text-[10px] text-muted-foreground">
                “{feedback.trim()}”
              </p>
            ) : null}
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2 border-t border-border pt-4">
          <Button type="button" variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="button" variant="destructive" onClick={submit}>
            Send Rejection
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function BulkRejectDocumentsDialog({
  documents,
  onCancel,
  onSubmit,
}: {
  documents: TierRequestDocument[];
  onCancel: () => void;
  onSubmit: (
    decisions: Array<{ documentId: string; reason: string; feedback: string }>,
  ) => void;
}) {
  const [decisions, setDecisions] = useState<
    Record<string, { reason: string; feedback: string }>
  >(
    Object.fromEntries(
      documents.map((document) => [
        document.id,
        { reason: "", feedback: "" },
      ]),
    ),
  );
  const [error, setError] = useState<string | null>(null);

  function update(
    documentId: string,
    patch: Partial<{ reason: string; feedback: string }>,
  ) {
    setDecisions((current) => ({
      ...current,
      [documentId]: { ...current[documentId], ...patch },
    }));
    setError(null);
  }

  function submit() {
    for (const document of documents) {
      const decision = decisions[document.id];
      if (!decision.reason) {
        setError(`Select a rejection reason for ${document.name}.`);
        return;
      }
      if (decision.reason === "other" && decision.feedback.trim().length === 0) {
        setError(`Provide a short explanation for ${document.name}.`);
        return;
      }
    }

    onSubmit(
      documents.map((document) => ({
        documentId: document.id,
        reason: decisions[document.id].reason,
        feedback: decisions[document.id].feedback.trim(),
      })),
    );
  }

  return (
    <Dialog open onOpenChange={(open) => (!open ? onCancel() : undefined)}>
      <DialogContent
        className="max-w-2xl"
        data-testid="bulk-reject-dialog"
      >
        <DialogTitle>Reject selected documents</DialogTitle>
        <DialogDescription>
          {documents.length} document{documents.length === 1 ? "" : "s"}{" "}
          selected. Give each document its own rejection reason.
        </DialogDescription>

        <div className="mt-4 max-h-[55vh] space-y-3 overflow-y-auto pr-1">
          {documents.map((document) => {
            const decision = decisions[document.id];
            const slug = document.name.toLowerCase().replaceAll(" ", "-");
            return (
              <div
                key={document.id}
                className="rounded-lg border border-border px-3 py-3"
                data-testid={`bulk-reject-${slug}`}
              >
                <p className="text-[11px] font-medium text-foreground">
                  {document.name}
                </p>
                <div className="mt-2 grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor={`bulk-reason-${slug}`}>
                      Rejection reason
                    </Label>
                    <Select
                      id={`bulk-reason-${slug}`}
                      value={decision.reason}
                      onChange={(event) =>
                        update(document.id, { reason: event.target.value })
                      }
                    >
                      <option value="">Select a reason</option>
                      {DOCUMENT_REJECTION_REASONS.map((option) => (
                        <option key={option.id} value={option.id}>
                          {option.label}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor={`bulk-feedback-${slug}`}>
                      Additional feedback
                    </Label>
                    <textarea
                      id={`bulk-feedback-${slug}`}
                      value={decision.feedback}
                      onChange={(event) =>
                        update(document.id, { feedback: event.target.value })
                      }
                      placeholder="Optional unless Other is selected."
                      className={`${textareaClass} min-h-20`}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {error ? (
          <p className="mt-3 text-[11px] font-medium text-destructive" role="alert">
            {error}
          </p>
        ) : null}

        <div className="mt-4 flex justify-end gap-2 border-t border-border pt-4">
          <Button type="button" variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="button" variant="destructive" onClick={submit}>
            Reject {documents.length} Document
            {documents.length === 1 ? "" : "s"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function DeclineRequestDialog({
  requestReference,
  onCancel,
  onSubmit,
}: {
  requestReference: string;
  onCancel: () => void;
  onSubmit: (feedback: string) => void;
}) {
  const [feedback, setFeedback] = useState("");

  return (
    <Dialog open onOpenChange={(open) => (!open ? onCancel() : undefined)}>
      <DialogContent data-testid="decline-request-dialog">
        <DialogTitle>Decline tier upgrade request</DialogTitle>
        <DialogDescription>
          This declines the entire request {requestReference}. It is separate
          from rejecting an individual document.
        </DialogDescription>
        <div className="mt-4 space-y-1.5">
          <Label htmlFor="decline-request-feedback">
            Reason or internal note (optional)
          </Label>
          <textarea
            id="decline-request-feedback"
            value={feedback}
            onChange={(event) => setFeedback(event.target.value)}
            placeholder="Add an internal note for this request-level decision."
            className={textareaClass}
          />
        </div>
        <div className="mt-5 flex justify-end gap-2 border-t border-border pt-4">
          <Button type="button" variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={() => onSubmit(feedback.trim())}
          >
            Decline Request
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
