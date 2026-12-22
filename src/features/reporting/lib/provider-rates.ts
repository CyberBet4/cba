export type ProviderRateKind = "success" | "failure";

export type ProviderRateTone = "good" | "warning" | "critical" | "neutral";

export interface ProviderRateEvaluation {
  tone: ProviderRateTone;
  label: "Good" | "Warning" | "Critical" | null;
  color: string;
}

export const PROVIDER_RATE_THRESHOLDS = {
  success: {
    goodMinPct: 80,
    warningMinPct: 50,
  },
  failure: {
    goodBelowPct: 20,
    criticalMinPct: 50,
  },
} as const;

export function evaluateProviderRate(
  value: number | null | undefined,
  kind: ProviderRateKind,
): ProviderRateEvaluation {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return { tone: "neutral", label: null, color: "var(--muted-foreground)" };
  }
  if (kind === "success") {
    if (value >= PROVIDER_RATE_THRESHOLDS.success.goodMinPct) {
      return { tone: "good", label: "Good", color: "var(--success)" };
    }
    if (value >= PROVIDER_RATE_THRESHOLDS.success.warningMinPct) {
      return { tone: "warning", label: "Warning", color: "var(--warning)" };
    }
    return { tone: "critical", label: "Critical", color: "var(--destructive)" };
  }
  if (value < PROVIDER_RATE_THRESHOLDS.failure.goodBelowPct) {
    return { tone: "good", label: "Good", color: "var(--success)" };
  }
  if (value < PROVIDER_RATE_THRESHOLDS.failure.criticalMinPct) {
    return { tone: "warning", label: "Warning", color: "var(--warning)" };
  }
  return { tone: "critical", label: "Critical", color: "var(--destructive)" };
}

export function rateTextClass(tone: ProviderRateTone) {
  if (tone === "good") return "text-success";
  if (tone === "warning") return "text-warning";
  if (tone === "critical") return "text-destructive";
  return "text-muted-foreground";
}

export function rateBadgeClass(tone: ProviderRateTone) {
  if (tone === "good")
    return "border-success-border bg-success-soft text-success";
  if (tone === "warning")
    return "border-warning-border bg-warning-soft text-warning";
  if (tone === "critical")
    return "border-destructive-border bg-destructive-soft text-destructive";
  return "border-border bg-muted/40 text-muted-foreground";
}

export function rateTooltipTone(
  tone: ProviderRateTone,
): "success" | "warning" | "destructive" | undefined {
  if (tone === "good") return "success";
  if (tone === "warning") return "warning";
  if (tone === "critical") return "destructive";
  return undefined;
}

export function rateSeverityLabel(tone: ProviderRateTone) {
  if (tone === "good") return "Healthy";
  if (tone === "warning") return "Warning";
  if (tone === "critical") return "Critical";
  return "No Data";
}
