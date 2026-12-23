"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  useAnimatedDialogClose,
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
  requestedTier,
  scope = "request",
  onCancel,
  onSubmit,
}: {
  document: Pick<TierRequestDocument, "name">;
  requestedTier: number;
  scope?: "request" | "director";
  onCancel: () => void;
  onSubmit: (reason: string, feedback: string) => void;
}) {
  const [reason, setReason] = useState("");
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState<string | null>(null);
  const dialog = useAnimatedDialogClose(onCancel);

  function submit() {
    if (!reason) {
      setError("Select a rejection reason.");
      return;
    }
    if (reason === "other" && feedback.trim().length === 0) {
      setError("Provide a short explanation when selecting Other.");
      return;
    }
    dialog.requestClose(() => onSubmit(reason, feedback.trim()));
  }

  return (
    <Dialog open={dialog.open} onOpenChange={dialog.onOpenChange}>
      <DialogContent data-testid="reject-document-dialog">
        <DialogTitle>
          {scope === "director"
            ? "Reject Identification Document"
            : `Reject Tier ${requestedTier} document`}
        </DialogTitle>
        <DialogDescription>
          {scope === "director"
            ? "This marks only this director's identification document as Rejected. Other directors and the upgrade request are not rejected."
            : `Rejecting this required document declines the Tier ${requestedTier} upgrade request and ${
                requestedTier === 5
                  ? "reverts the customer to Tier 3"
                  : "keeps the customer at Tier 3"
              }. The document and its history are preserved.`}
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
          <Button
            type="button"
            variant="secondary"
            onClick={() => dialog.requestClose()}
          >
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

export function ApproveDocumentDialog({
  document,
  onCancel,
  onConfirm,
}: {
  document: Pick<TierRequestDocument, "name">;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const [confirmed, setConfirmed] = useState(false);
  const dialog = useAnimatedDialogClose(onCancel);

  return (
    <Dialog open={dialog.open} onOpenChange={dialog.onOpenChange}>
      <DialogContent data-testid="approve-document-dialog">
        <DialogTitle>Approve Document?</DialogTitle>
        <DialogDescription>
          Have you reviewed this document and confirmed that the information
          provided is correct?
        </DialogDescription>

        <div className="mt-4 rounded-lg border border-border bg-surface-sunken px-3 py-2.5">
          <p className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
            Document
          </p>
          <p className="mt-1 text-[12px] font-medium text-foreground">
            {document.name}
          </p>
        </div>

        <label className="mt-4 flex cursor-pointer items-start gap-2.5 rounded-lg border border-border px-3 py-3">
          <Checkbox
            checked={confirmed}
            onCheckedChange={(checked) => setConfirmed(checked === true)}
            data-testid="approve-document-confirmation"
            className="mt-0.5"
          />
          <span className="text-[11px] leading-5 text-foreground">
            I confirm that I have reviewed this document and verified that it
            is correct.
          </span>
        </label>

        <div className="mt-5 flex justify-end gap-2 border-t border-border pt-4">
          <Button
            type="button"
            variant="secondary"
            onClick={() => dialog.requestClose()}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => dialog.requestClose(onConfirm)}
            disabled={!confirmed}
            data-testid="confirm-document-approval"
          >
            Confirm Approval
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function DeclineRequestDialog({
  requestReference,
  requestedTier,
  onCancel,
  onSubmit,
}: {
  requestReference: string;
  requestedTier: number;
  onCancel: () => void;
  onSubmit: (feedback: string) => void;
}) {
  const [feedback, setFeedback] = useState("");
  const dialog = useAnimatedDialogClose(onCancel);

  return (
    <Dialog open={dialog.open} onOpenChange={dialog.onOpenChange}>
      <DialogContent data-testid="decline-request-dialog">
        <DialogTitle>Decline tier upgrade request</DialogTitle>
        <DialogDescription>
          {`This declines the entire Tier ${requestedTier} request ${requestReference} and ${
            requestedTier === 5
              ? "reverts the customer to Tier 3"
              : "keeps the customer at Tier 3"
          }. It is separate from rejecting an individual document.`}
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
          <Button
            type="button"
            variant="secondary"
            onClick={() => dialog.requestClose()}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={() =>
              dialog.requestClose(() => onSubmit(feedback.trim()))
            }
          >
            Decline Request
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
