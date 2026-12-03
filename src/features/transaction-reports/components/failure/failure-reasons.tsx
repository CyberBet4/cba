import { CircleHelp } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatCurrencyTotals, formatPercent } from "@/features/transaction-reports/lib/format";
import type { FailureReasonMetric } from "@/features/transaction-reports/lib/failure";

export function FailureReasonsCard({
  reasons,
  totalFailed,
  onSelectReason,
}: {
  reasons: FailureReasonMetric[];
  totalFailed: number;
  onSelectReason?: (reason: string) => void;
}) {
  const maxCount = Math.max(...reasons.map((reason) => reason.count), 1);

  return (
    <Card data-testid="failure-reasons" data-available={reasons.length > 0}>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle>Failure reasons</CardTitle>
          {reasons.length === 0 ? (
            <Badge variant="muted">Not captured</Badge>
          ) : (
            <Badge variant="outline">Recorded reasons</Badge>
          )}
        </div>
        <CardDescription>
          Reasons are shown only when the source records them. Percentages use
          all failed transactions in the period.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {reasons.length === 0 ? (
          <div className="flex flex-col items-center rounded-md border border-dashed border-border bg-surface-sunken px-4 py-6 text-center">
            <CircleHelp
              className="size-5 text-muted-foreground"
              aria-hidden="true"
            />
            <p className="mt-2 text-[12px] font-medium text-foreground">
              Failure reasons are not captured
            </p>
            <p className="mt-1 max-w-sm text-[10px] leading-4 text-muted-foreground">
              The current transaction model does not record a failure reason,
              error code or provider response. No illustrative reasons are
              generated. Add a reason in source metadata when the contract is
              confirmed.
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {reasons.map((reason) => (
              <li key={reason.reason}>
                <button
                  type="button"
                  onClick={() => onSelectReason?.(reason.reason)}
                  className="w-full rounded-md text-left transition-colors hover:bg-muted/40 focus-visible:ring-[2px] focus-visible:ring-ring/20 focus-visible:outline-none"
                  data-testid={`failure-reason-${reason.reason}`}
                >
                  <span className="flex items-center justify-between gap-3 text-[10px]">
                    <span className="font-medium text-foreground">
                      {reason.reason}
                    </span>
                    <span className="tabular-nums text-muted-foreground">
                      {reason.count.toLocaleString("en-GB")} ·{" "}
                      {formatPercent(reason.count, totalFailed)}
                    </span>
                  </span>
                  <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-muted">
                    <span
                      aria-hidden="true"
                      className="block h-full rounded-full bg-destructive/80"
                      style={{ width: `${(reason.count / maxCount) * 100}%` }}
                    />
                  </span>
                  <span className="mt-1 block text-[9px] text-muted-foreground">
                    {formatCurrencyTotals(reason.totals)} affected
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
