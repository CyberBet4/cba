import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { InteractiveBarChart } from "@/components/charts/interactive-bar-chart";
import { TRANSACTION_SOURCES } from "@/features/transaction-reports/config/sources";
import type { DailySourceActivity } from "@/features/transaction-reports/lib/analytics";
import type { TransactionSourceId } from "@/features/transaction-reports/types";

const SOURCE_COLORS: Record<TransactionSourceId, string> = {
  baas: "var(--primary)",
  "mobile-banking": "var(--foreground)",
  pos: "var(--warning)",
  "physical-bank": "var(--muted-foreground)",
};

export function TransactionTrendsBarChart({
  data,
}: {
  data: DailySourceActivity[];
}) {
  const totalsBySource = TRANSACTION_SOURCES.map((source) => ({
    ...source,
    total: data.reduce((sum, item) => sum + item.bySource[source.id], 0),
  }));

  return (
    <Card data-testid="transaction-trends-bar-chart">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle>Transaction trends</CardTitle>
            <CardDescription>
              Daily transaction volume by channel. Bars are grouped side by side
              for each date interval.
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5">
            {totalsBySource.map((source) => (
              <span
                key={source.id}
                className="inline-flex items-center gap-1.5 text-[10px] text-muted-foreground"
              >
                <span
                  aria-hidden="true"
                  className="size-2 rounded-[2px]"
                  style={{ backgroundColor: SOURCE_COLORS[source.id] }}
                />
                <span className="font-medium text-foreground">
                  {source.label}
                </span>
                <span className="tabular-nums">
                  {source.total.toLocaleString("en-GB")}
                </span>
              </span>
            ))}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="rounded-lg border border-border bg-surface-sunken/50 px-2 py-3 sm:px-4">
          <InteractiveBarChart
            groups={data.map((item) => ({
              key: item.date,
              label: item.label,
              values: TRANSACTION_SOURCES.map((source) => ({
                seriesId: source.id,
                value: item.bySource[source.id],
              })),
            }))}
            series={TRANSACTION_SOURCES.map((source) => ({
              id: source.id,
              label: source.label,
              color: SOURCE_COLORS[source.id],
            }))}
            formatValue={(value) =>
              `${value.toLocaleString("en-GB")} transactions`
            }
            ariaLabel={`Daily grouped transaction volume by channel from ${
              data[0]?.label ?? ""
            } to ${data[data.length - 1]?.label ?? ""}.`}
            height={300}
            testId="transaction-trends-bars"
          />
        </div>

        <div className="sr-only">
          <table>
            <caption>Daily transaction volume by channel</caption>
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Total</th>
                {TRANSACTION_SOURCES.map((source) => (
                  <th key={source.id} scope="col">
                    {source.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((item) => (
                <tr key={item.date}>
                  <th scope="row">{item.label}</th>
                  <td>{item.total}</td>
                  {TRANSACTION_SOURCES.map((source) => (
                    <td key={source.id}>{item.bySource[source.id]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
