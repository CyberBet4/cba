"use client";

import {
  EmptyState,
  SectionCard,
  StatusBadge,
} from "@/features/customer-details/components/shared";
import { formatDateTime } from "@/features/reporting/lib/format";
import { formatNaira } from "@/features/customer-details/lib/format";
import type { ActivityLogEntry } from "@/features/customer-details/types";

export function ActivityLogTab({ entries }: { entries: ActivityLogEntry[] }) {
  return (
    <SectionCard
      title="Activity Log"
      description="Administrative actions performed on this customer's savings subscriptions in the prototype, including previous and updated values."
      testId="activity-log-section"
    >
      {entries.length === 0 ? (
        <EmptyState
          title="No activity recorded"
          description="No administrative savings actions have been recorded for this customer yet."
          testId="activity-log-empty"
        />
      ) : (
        <div className="overflow-x-auto">
          <table
            className="w-full min-w-[860px] text-left text-[10px]"
            data-testid="activity-log-table"
          >
            <thead>
              <tr className="border-b border-border text-[9px] tracking-[0.05em] text-muted-foreground uppercase">
                <th className="py-2 pr-3 font-medium">Date and time</th>
                <th className="py-2 pr-3 font-medium">Administrator</th>
                <th className="py-2 pr-3 font-medium">Action</th>
                <th className="py-2 pr-3 font-medium">Related record</th>
                <th className="py-2 pr-3 font-medium">Previous value</th>
                <th className="py-2 pr-3 font-medium">Updated value</th>
                <th className="py-2 pr-3 font-medium">Reason</th>
                <th className="py-2 pr-3 font-medium">
                  Amount returned / fee
                </th>
                <th className="py-2 pr-3 font-medium">Outcome</th>
                <th className="py-2 font-medium">Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {entries.map((entry) => (
                <tr key={entry.id} data-testid={`activity-row-${entry.id}`}>
                  <td className="py-2.5 pr-3 align-top whitespace-nowrap text-muted-foreground">
                    {formatDateTime(entry.at)}
                  </td>
                  <td className="py-2.5 pr-3 align-top text-foreground">
                    {entry.administrator}
                  </td>
                  <td className="py-2.5 pr-3 align-top font-medium text-foreground">
                    {entry.action}
                    {entry.subscriptionId ? (
                      <p className="mt-0.5 text-[9px] font-normal text-muted-foreground">
                        {entry.subscriptionId}
                      </p>
                    ) : null}
                  </td>
                  <td className="py-2.5 pr-3 align-top text-muted-foreground">
                    {entry.productName ??
                      (entry.verificationType
                        ? `${entry.verificationType} Verification`
                        : "—")}
                    {entry.verificationReference ? (
                      <p className="mt-0.5 text-[9px]">
                        {entry.verificationReference}
                      </p>
                    ) : null}
                  </td>
                  <td className="py-2.5 pr-3 align-top text-muted-foreground">
                    {entry.previousValue ?? "—"}
                  </td>
                  <td className="py-2.5 pr-3 align-top text-muted-foreground">
                    {entry.newValue ?? "—"}
                  </td>
                  <td className="py-2.5 pr-3 align-top text-muted-foreground">
                    {entry.reason ?? "—"}
                  </td>
                  <td className="py-2.5 pr-3 align-top whitespace-nowrap text-muted-foreground">
                    {entry.amountReturned !== undefined
                      ? formatNaira(entry.amountReturned)
                      : "—"}
                    {entry.feeAmount !== undefined
                      ? ` · Fee ${formatNaira(entry.feeAmount)}`
                      : ""}
                  </td>
                  <td className="py-2.5 pr-3 align-top">
                    <StatusBadge
                      tone={entry.outcome === "success" ? "success" : "destructive"}
                    >
                      {entry.outcome === "success" ? "Success" : "Failed"}
                    </StatusBadge>
                  </td>
                  <td className="py-2.5 align-top text-muted-foreground">
                    {entry.note ?? "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </SectionCard>
  );
}
