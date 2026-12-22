import {
  evaluateProviderRate,
  rateBadgeClass,
  rateSeverityLabel,
  rateTextClass,
  type ProviderRateKind,
} from "@/features/reporting/lib/provider-rates";
import { formatProviderPercent } from "@/features/reporting/lib/provider-performance";
import { cn } from "@/lib/utils";

export function RateValue({
  value,
  kind,
  variant = "badge",
  testId,
  className,
}: {
  value: number | null | undefined;
  kind: ProviderRateKind;
  variant?: "badge" | "text";
  testId?: string;
  className?: string;
}) {
  const evaluation = evaluateProviderRate(value, kind);
  const formatted = formatProviderPercent(value ?? null);
  const commonProps = {
    "data-testid": testId,
    "data-rate-kind": kind,
    "data-rate-tone": evaluation.tone,
    "data-value":
      value === null || value === undefined || !Number.isFinite(value)
        ? ""
        : value.toFixed(4),
    title: evaluation.label ? `${evaluation.label}` : undefined,
  };

  if (variant === "text") {
    return (
      <span
        {...commonProps}
        className={cn(
          "font-semibold tabular-nums",
          rateTextClass(evaluation.tone),
          className,
        )}
      >
        {formatted}
      </span>
    );
  }

  return (
    <span
      {...commonProps}
      className={cn(
        "inline-flex items-center rounded-md border px-1.5 py-0.5 text-[11px] leading-4 font-medium whitespace-nowrap tabular-nums",
        rateBadgeClass(evaluation.tone),
        className,
      )}
    >
      {formatted}
    </span>
  );
}

export function RateSeverityBadge({
  value,
  kind = "success",
  testId,
}: {
  value: number | null | undefined;
  kind?: ProviderRateKind;
  testId?: string;
}) {
  const evaluation = evaluateProviderRate(value, kind);
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center gap-1 rounded-md border px-1.5 py-0.5 text-[9px] leading-4 font-medium whitespace-nowrap",
        rateBadgeClass(evaluation.tone),
      )}
      data-testid={testId}
      data-rate-kind={kind}
      data-rate-tone={evaluation.tone}
      data-rate-severity={rateSeverityLabel(evaluation.tone)}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {rateSeverityLabel(evaluation.tone)}
    </span>
  );
}
