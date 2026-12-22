"use client";

import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Field,
  SectionCard,
  SideDrawer,
} from "@/features/customer-details/components/shared";
import type { ProviderFailureAnalysisRow } from "@/features/reporting/lib/provider-performance";
import { formatDateTime } from "@/features/reporting/lib/format";

export function FailureDetailDrawer({
  failure,
  onClose,
}: {
  failure: ProviderFailureAnalysisRow;
  onClose: () => void;
}) {
  const occurrences = failure.occurrenceRecords;
  return (
    <SideDrawer
      title="Failure detail"
      description={`${failure.reason} · ${failure.providerName}`}
      onClose={onClose}
      testId="failure-detail-drawer"
    >
      <div className="space-y-4">
        <SectionCard title="Summary" testId="failure-detail-summary">
          <dl className="grid gap-3 sm:grid-cols-2">
            <Field label="Failure reason">
              <span data-testid="failure-detail-reason">{failure.reason}</span>
            </Field>
            <Field label="Provider">
              <span data-testid="failure-detail-provider">
                {failure.providerName}
              </span>
            </Field>
            <Field label="Total occurrences">
              <span
                className="tabular-nums"
                data-testid="failure-detail-total-occurrences"
              >
                {failure.occurrences.toLocaleString("en-GB")}
              </span>
            </Field>
            <Field label="Reporting period">
              <span data-testid="failure-detail-period">
                {failure.periodLabel}
              </span>
            </Field>
          </dl>
        </SectionCard>

        <SectionCard
          title="Individual occurrences"
          testId="failure-occurrences-section"
          action={
            <Badge variant="outline" data-testid="failure-detail-occurrence-count">
              {occurrences.length}
            </Badge>
          }
        >
          {occurrences.length === 0 ? (
            <p
              className="rounded-md border border-dashed border-border bg-surface-sunken px-3 py-6 text-center text-[11px] text-muted-foreground"
              data-testid="failure-occurrences-empty"
            >
              No occurrences recorded.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table
                className="min-w-[360px] [&_td]:px-2 [&_th]:px-2"
                data-testid="failure-occurrences-table"
              >
                <TableHeader>
                  <TableRow>
                    <TableHead>Service involved</TableHead>
                    <TableHead>Timestamp</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {occurrences.map((occurrence) => (
                    <TableRow
                      key={occurrence.id}
                      data-testid="failure-occurrence-row"
                      data-occurrence-id={occurrence.id}
                    >
                      <TableCell className="text-[11px] font-medium">
                        {occurrence.service}
                      </TableCell>
                      <TableCell className="text-[10px] whitespace-nowrap tabular-nums text-muted-foreground">
                        {formatDateTime(occurrence.requestedAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </SectionCard>
      </div>
    </SideDrawer>
  );
}
