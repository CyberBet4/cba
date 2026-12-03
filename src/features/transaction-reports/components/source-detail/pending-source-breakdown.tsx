import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getSourceConfig } from "@/features/transaction-reports/config/sources";
import { formatCurrencyTotals } from "@/features/transaction-reports/lib/format";
import type { ReportOverview } from "@/features/transaction-reports/lib/analytics";
import type { TransactionSourceId } from "@/features/transaction-reports/types";

export function PendingSourceBreakdown({
  sourceId,
  overview,
  note,
}: {
  sourceId: TransactionSourceId;
  overview: ReportOverview;
  note: string;
}) {
  const source = getSourceConfig(sourceId);

  return (
    <Card data-testid="source-breakdown-pending">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle>Activity breakdown</CardTitle>
          <Badge variant="outline">Pending discovery</Badge>
        </div>
        <CardDescription>{note}</CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <div>
            <dt className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
              Unconfirmed activity marker
            </dt>
            <dd className="mt-1 text-[11px] font-medium text-foreground">
              Unclassified / pending discovery
            </dd>
          </div>
          <div>
            <dt className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
              Transactions
            </dt>
            <dd className="mt-1 text-[13px] font-semibold tabular-nums text-foreground">
              {overview.total.toLocaleString("en-GB")}
            </dd>
          </div>
          <div>
            <dt className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
              Value
            </dt>
            <dd className="mt-1 text-[11px] font-semibold tabular-nums text-foreground">
              {formatCurrencyTotals(overview.totals)}
            </dd>
          </div>
        </dl>

        <div className="mt-4 rounded-md border border-dashed border-border bg-surface-sunken px-3 py-3">
          <p className="text-[10px] leading-4 text-muted-foreground">
            {source.label} transactions are attributed to this source, but their
            activity categories are not confirmed. No category, terminal, branch
            or financial breakdown is estimated.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
