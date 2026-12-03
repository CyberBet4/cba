import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getSourceConfig } from "@/features/transaction-reports/config/sources";
import { formatPercent } from "@/features/transaction-reports/lib/format";
import type { FailureCodeMetric } from "@/features/transaction-reports/lib/failure";
import type { TransactionSourceId } from "@/features/transaction-reports/types";

export function FailureResponseCodesCard({
  codes,
  totalFailed,
}: {
  codes: FailureCodeMetric[];
  totalFailed: number;
}) {
  if (codes.length === 0) return null;

  return (
    <Card data-testid="failure-response-codes" className="min-w-0">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle>Response codes</CardTitle>
          <Badge variant="outline">Illustrative responses</Badge>
        </div>
        <CardDescription>
          Failed transactions grouped by response code and returned message.
          Percentages use all failed transactions in the period.
        </CardDescription>
      </CardHeader>
      <CardContent className="px-0 pb-0">
        <Table className="min-w-[620px]">
          <TableHeader>
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>Returned message</TableHead>
              <TableHead className="text-right">Affected</TableHead>
              <TableHead className="text-right">% failed</TableHead>
              <TableHead>Channel</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {codes.map((entry) => {
              const channels = (
                Object.entries(entry.bySource) as Array<
                  [TransactionSourceId, number]
                >
              )
                .filter(([, count]) => count > 0)
                .map(([sourceId]) => getSourceConfig(sourceId).shortLabel)
                .join(", ");

              return (
                <TableRow
                  key={`${entry.code}-${entry.message}`}
                  data-testid={`failure-code-${entry.code}`}
                  data-code={entry.code}
                  data-count={entry.count}
                >
                  <TableCell className="font-mono text-[11px] font-medium">
                    {entry.code}
                  </TableCell>
                  <TableCell className="text-[11px]">
                    {entry.message}
                  </TableCell>
                  <TableCell className="text-right text-[11px] tabular-nums">
                    {entry.count.toLocaleString("en-GB")}
                  </TableCell>
                  <TableCell className="text-right text-[11px] tabular-nums">
                    {formatPercent(entry.count, totalFailed)}
                  </TableCell>
                  <TableCell className="text-[10px] text-muted-foreground">
                    {channels || "—"}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
          <TableCaption>
            Response codes and messages are illustrative fixtures, not a
            confirmed production taxonomy. No failure-resolution action is
            available here.
          </TableCaption>
        </Table>
      </CardContent>
    </Card>
  );
}
