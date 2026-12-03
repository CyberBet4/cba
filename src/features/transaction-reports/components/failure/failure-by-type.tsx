import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { formatCurrencyTotals } from "@/features/transaction-reports/lib/format";
import type { TransactionTypeMetrics } from "@/features/transaction-reports/lib/analytics";

export function FailureByType({
  metrics,
  onSelectType,
}: {
  metrics: TransactionTypeMetrics[];
  onSelectType?: (typeId: string) => void;
}) {
  if (metrics.length === 0) return null;

  return (
    <Card data-testid="failure-by-type" data-available="true">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle>Failures by transaction type</CardTitle>
          <Badge variant="outline">Supported types</Badge>
        </div>
        <CardDescription>
          Failures across the transaction types present for this source.
          Failure rate uses finalised transactions only.
        </CardDescription>
      </CardHeader>

      <CardContent className="px-0 pb-0">
        <Table className="min-w-[780px]">
          <TableHeader>
            <TableRow>
              <TableHead>Transaction type</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead className="text-right">Failed</TableHead>
              <TableHead className="text-right">Failure rate</TableHead>
              <TableHead className="text-right">Failed value</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {metrics.map((metric) => {
              const rate = metric.failureRate;

              return (
                <TableRow
                  key={metric.id}
                  data-testid={`failure-type-${metric.id}`}
                  data-service={metric.id}
                  data-failed={metric.failed}
                  data-rate={rate?.toFixed(4) ?? ""}
                  data-failed-minor={metric.failedTotals.NGN ?? 0}
                >
                  <TableCell className="text-[11px] font-medium">
                    {metric.label}
                  </TableCell>
                  <TableCell className="text-right text-[11px] tabular-nums">
                    {metric.count.toLocaleString("en-GB")}
                  </TableCell>
                  <TableCell className="text-right">
                    {onSelectType ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => onSelectType(metric.id)}
                        disabled={metric.failed === 0}
                        data-testid={`failure-service-${metric.id}`}
                        aria-label={`View failed ${metric.label} transactions`}
                        className="text-destructive hover:text-destructive"
                      >
                        {metric.failed.toLocaleString("en-GB")}
                      </Button>
                    ) : (
                      <span className="text-[11px] tabular-nums text-destructive">
                        {metric.failed.toLocaleString("en-GB")}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-right text-[11px] tabular-nums">
                    {rate === null ? "—" : `${rate.toFixed(1)}%`}
                  </TableCell>
                  <TableCell className="text-right text-[10px] tabular-nums">
                    {metric.failed === 0
                      ? "—"
                      : formatCurrencyTotals(metric.failedTotals)}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
          <TableCaption>
            Failure rate = failed ÷ finalised transactions (successful + failed);
            pending is excluded. Only transaction types present in the filtered
            data are shown.
          </TableCaption>
        </Table>
      </CardContent>
    </Card>
  );
}
