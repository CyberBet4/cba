import { cn } from "@/lib/utils";

export type SuccessRateTone = "red" | "yellow" | "green";

export function getSuccessRateTone(rate: number): SuccessRateTone {
  if (rate < 50) return "red";
  if (rate < 70) return "yellow";
  return "green";
}

const TONE_CLASS: Record<SuccessRateTone, string> = {
  red: "bg-destructive",
  yellow: "bg-primary",
  green: "bg-success",
};

export function SuccessRateBar({
  rate,
  testId,
  className,
}: {
  rate: number;
  testId?: string;
  className?: string;
}) {
  const clamped = Math.min(100, Math.max(0, rate));
  const tone = getSuccessRateTone(clamped);

  return (
    <span
      className={cn(
        "inline-flex h-1.5 overflow-hidden rounded-full bg-muted",
        className,
      )}
      title={`Success rate: ${clamped.toFixed(1)}%`}
      aria-hidden="true"
      data-testid={testId}
      data-value={clamped.toFixed(2)}
      data-tone={tone}
    >
      <span
        className={cn("h-full rounded-full", TONE_CLASS[tone])}
        style={{ width: `${clamped}%` }}
      />
    </span>
  );
}
