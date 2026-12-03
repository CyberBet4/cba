import type { ComparisonMetric } from "@/features/reporting/components/shared/comparison-section";
import {
  formatCurrency,
  formatCurrencyTotals,
  type CurrencyTotals,
} from "@/features/reporting/lib/format";
import {
  comparableCurrencyTotals,
  percentageChange,
  percentagePointChange,
} from "@/features/reporting/lib/period";

function signed(value: number) {
  return `${value > 0 ? "+" : ""}${value.toLocaleString("en-GB")}`;
}

export function currencyComparison({
  id,
  label,
  current,
  previous,
}: {
  id: string;
  label: string;
  current: CurrencyTotals;
  previous: CurrencyTotals;
}): ComparisonMetric {
  const comparable = comparableCurrencyTotals(current, previous);
  const change = comparable
    ? percentageChange(comparable.currentMinor, comparable.previousMinor)
    : null;
  const difference = comparable
    ? `${comparable.currentMinor - comparable.previousMinor > 0 ? "+" : ""}${formatCurrency(
        comparable.currentMinor - comparable.previousMinor,
        comparable.currency,
      )}`
    : "Unavailable";

  return {
    id,
    label,
    currentValue: formatCurrencyTotals(current),
    previousValue: formatCurrencyTotals(previous),
    difference,
    change,
    kind: "percent",
    unavailableLabel: comparable ? "No baseline" : "Mixed currency",
    dataCurrent: comparable?.currentMinor ?? "",
    dataPrevious: comparable?.previousMinor ?? "",
  };
}

export function countComparison({
  id,
  label,
  current,
  previous,
  higherIsBetter = true,
}: {
  id: string;
  label: string;
  current: number;
  previous: number;
  higherIsBetter?: boolean;
}): ComparisonMetric {
  const change = percentageChange(current, previous);

  return {
    id,
    label,
    currentValue: current.toLocaleString("en-GB"),
    previousValue: previous.toLocaleString("en-GB"),
    difference: signed(current - previous),
    change,
    kind: "percent",
    higherIsBetter,
    unavailableLabel: "No baseline",
    dataCurrent: current,
    dataPrevious: previous,
  };
}

export function rateComparison({
  id,
  label,
  currentRate,
  previousRate,
  higherIsBetter = true,
}: {
  id: string;
  label: string;
  currentRate: number | null;
  previousRate: number | null;
  higherIsBetter?: boolean;
}): ComparisonMetric {
  const change = percentagePointChange(currentRate, previousRate);

  return {
    id,
    label,
    currentValue:
      currentRate === null ? "—" : `${currentRate.toFixed(1)}%`,
    previousValue:
      previousRate === null ? "—" : `${previousRate.toFixed(1)}%`,
    difference:
      change === null ? "—" : `${change > 0 ? "+" : ""}${change.toFixed(1)} pp`,
    change,
    kind: "points",
    higherIsBetter,
    unavailable: currentRate === null,
    unavailableLabel:
      previousRate === null ? "No previous data" : "No baseline",
    dataCurrent: currentRate?.toFixed(2) ?? "",
    dataPrevious: previousRate?.toFixed(2) ?? "",
  };
}
