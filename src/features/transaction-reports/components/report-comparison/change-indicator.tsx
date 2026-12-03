import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";

import { getChangeTone } from "@/features/transaction-reports/lib/comparison";
import { cn } from "@/lib/utils";

export function ChangeIndicator({
  change,
  kind,
  higherIsBetter,
  unavailableLabel = "No baseline",
  testId,
}: {
  change: number | null;
  kind: "percent" | "points";
  higherIsBetter: boolean;
  unavailableLabel?: string;
  testId?: string;
}) {
  const tone = getChangeTone(change, higherIsBetter);
  const Icon =
    change === null
      ? Minus
      : change > 0
        ? ArrowUpRight
        : change < 0
          ? ArrowDownRight
          : Minus;

  const label =
    change === null
      ? unavailableLabel
      : `${change > 0 ? "+" : ""}${change.toFixed(1)}${
          kind === "points" ? " pp" : "%"
        }`;

  return (
    <span
      data-testid={testId}
      data-change={change === null ? "unavailable" : change.toFixed(4)}
      data-tone={tone}
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-medium whitespace-nowrap",
        tone === "positive" &&
          "border-success-border bg-success-soft text-success",
        tone === "negative" &&
          "border-destructive-border bg-destructive-soft text-destructive",
        tone === "neutral" &&
          "border-border bg-muted text-muted-foreground",
        tone === "unavailable" &&
          "border-dashed border-border text-muted-foreground",
      )}
    >
      <Icon className="size-3" aria-hidden="true" />
      {label}
    </span>
  );
}
