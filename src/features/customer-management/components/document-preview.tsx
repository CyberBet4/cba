"use client";

import { useState } from "react";
import { FileText, ImageIcon, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDateTime } from "@/features/reporting/lib/format";
import type { DocumentSubmission } from "@/features/customer-management/types";

export function DocumentPagePreview({
  documentName,
  submission,
  scale = 1,
}: {
  documentName: string;
  submission: DocumentSubmission;
  scale?: number;
}) {
  const Icon = submission.fileType === "pdf" ? FileText : ImageIcon;

  return (
    <div
      className="mx-auto w-[320px] origin-top rounded-sm border border-slate-300 bg-white p-5 text-slate-900 shadow-sm"
      style={{ transform: `scale(${scale})` }}
      data-testid="document-page-preview"
    >
      <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
        <div>
          <p className="text-[8px] font-semibold tracking-[0.12em] uppercase">
            PayRep CBA
          </p>
          <p className="mt-0.5 text-[7px] text-slate-500">
            Illustrative document preview
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded border border-slate-200 px-1.5 py-0.5 text-[7px] font-medium text-slate-500 uppercase">
          <Icon className="size-2.5" aria-hidden="true" />
          {submission.fileType}
        </span>
      </div>
      <div className="pt-4">
        <p className="text-[10px] font-semibold">{documentName}</p>
        <p className="mt-1 break-all text-[7px] text-slate-500">
          {submission.fileName}
        </p>
        <div className="mt-4 space-y-2">
          <div className="h-2 w-3/4 rounded bg-slate-200" />
          <div className="h-2 w-full rounded bg-slate-100" />
          <div className="h-2 w-full rounded bg-slate-100" />
          <div className="h-2 w-5/6 rounded bg-slate-100" />
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-200 pt-3">
          <div>
            <p className="text-[6px] uppercase text-slate-400">Uploaded</p>
            <p className="mt-0.5 text-[7px]">
              {formatDateTime(submission.uploadedAt)}
            </p>
          </div>
          <div>
            <p className="text-[6px] uppercase text-slate-400">Source</p>
            <p className="mt-0.5 text-[7px] capitalize">
              {submission.uploadedBy}
            </p>
          </div>
        </div>
        <div className="mt-4 h-2 w-2/3 rounded bg-slate-100" />
        <div className="mt-2 h-2 w-1/2 rounded bg-slate-100" />
        <div className="mt-8 flex items-end justify-between border-t border-slate-200 pt-3">
          <p className="text-[6px] text-slate-400">
            Prototype document facsimile
          </p>
          <p className="text-[6px] text-slate-400">Page 1 of 1</p>
        </div>
      </div>
    </div>
  );
}

export function DocumentPreviewDialog({
  open,
  onOpenChange,
  documentName,
  submission,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  documentName: string;
  submission: DocumentSubmission | null;
}) {
  const [zoom, setZoom] = useState(1);
  const [renderedOpen, setRenderedOpen] = useState(open);

  function handleOpenChange(next: boolean) {
    if (next) {
      setRenderedOpen(true);
      onOpenChange(true);
      return;
    }
    setRenderedOpen(false);
    window.setTimeout(() => onOpenChange(false), 175);
  }

  return (
    <Dialog open={renderedOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-3xl" data-testid="document-preview-dialog">
        <DialogTitle>{documentName}</DialogTitle>
        <DialogDescription>
          {submission
            ? `Uploaded ${formatDateTime(submission.uploadedAt)} · ${
                submission.fileType === "pdf" ? "PDF" : "Image"
              }`
            : "Document preview"}
        </DialogDescription>

        {submission ? (
          <>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-sunken px-3 py-2">
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  aria-label="Zoom out"
                  onClick={() =>
                    setZoom((current) => Math.max(0.6, current - 0.1))
                  }
                >
                  <ZoomOut className="size-3.5" aria-hidden="true" />
                </Button>
                <span className="min-w-14 text-center text-[10px] tabular-nums text-muted-foreground">
                  {Math.round(zoom * 100)}%
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  aria-label="Zoom in"
                  onClick={() =>
                    setZoom((current) => Math.min(1.6, current + 0.1))
                  }
                >
                  <ZoomIn className="size-3.5" aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Reset zoom"
                  onClick={() => setZoom(1)}
                >
                  <RotateCcw className="size-3.5" aria-hidden="true" />
                </Button>
              </div>
              <Badge variant="outline">Illustrative preview</Badge>
            </div>

            <div className="mt-3 max-h-[55vh] overflow-auto rounded-lg border border-border bg-muted/40 p-4">
              <DocumentPagePreview
                documentName={documentName}
                submission={submission}
                scale={zoom}
              />
            </div>

            <p className="mt-3 text-[10px] leading-4 text-muted-foreground">
              The original file is not stored in this frontend prototype. The
              preview is an illustrative facsimile, not a production document
              viewer.
            </p>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
