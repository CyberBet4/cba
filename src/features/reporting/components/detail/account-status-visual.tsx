import { InteractivePieChart } from "@/components/charts/interactive-pie-chart";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatPercent } from "@/features/reporting/lib/format";
import { cn } from "@/lib/utils";

const STATUS_ROWS = [
  {
    id: "active",
    label: "Active",
    dot: "bg-success",
    color: "var(--success)",
  },
  {
    id: "inactive",
    label: "Inactive",
    dot: "bg-destructive",
    color: "var(--destructive)",
  },
] as const;

export function AccountStatusVisual({
  active,
  inactive,
  title = "Active vs inactive",
  description = "Status split for the accounts in this report.",
  testId = "account-status-visual",
}: {
  active: number;
  inactive: number;
  title?: string;
  description?: string;
  testId?: string;
}) {
  const total = active + inactive;
  const values = { active, inactive };

  return (
    <Card data-testid={testId}>
      <CardHeader className="pb-3">
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {total === 0 ? (
          <p className="py-8 text-center text-[12px] text-muted-foreground">
            No accounts in this period.
          </p>
        ) : (
          <div className="flex flex-col items-center gap-4 sm:flex-row xl:flex-col 2xl:flex-row">
            <div className="w-full max-w-[172px] shrink-0">
              <InteractivePieChart
                segments={STATUS_ROWS.map((row) => ({
                  id: row.id,
                  label: row.label,
                  value: values[row.id],
                  color: row.color,
                }))}
                formatValue={(value) =>
                  `${value.toLocaleString("en-GB")} accounts`
                }
                testId={`${testId}-pie`}
                ariaLabel={`${active.toLocaleString("en-GB")} active and ${inactive.toLocaleString("en-GB")} inactive accounts out of ${total.toLocaleString("en-GB")}.`}
              />
            </div>
            <ul className="w-full space-y-2.5" aria-label="Account status">
              {STATUS_ROWS.map((row) => (
                <li
                  key={row.id}
                  className="flex items-center justify-between gap-3 px-1 text-[11px]"
                  data-testid={`${testId}-${row.id}`}
                >
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <span
                      aria-hidden="true"
                      className={cn("size-1.5 rounded-full", row.dot)}
                    />
                    {row.label}
                  </span>
                  <span className="flex items-center gap-2 tabular-nums text-foreground">
                    <span className="font-medium">
                      {values[row.id].toLocaleString("en-GB")}
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      {formatPercent(values[row.id], total)}
                    </span>
                  </span>
                </li>
              ))}
              <li className="mt-1 flex items-center justify-between border-t border-border px-1 pt-2.5 text-[10px] text-muted-foreground">
                <span>Total</span>
                <span className="font-medium tabular-nums text-foreground">
                  {total.toLocaleString("en-GB")}
                </span>
              </li>
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
