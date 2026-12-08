"use client";

import { useState } from "react";
import { CalendarRange } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  getDefaultReportingRange,
  toDateInputValue,
} from "@/features/reporting/lib/format";
import { validateRange } from "@/features/reporting/lib/period";

export type ReportingDatePreset =
  | "today"
  | "yesterday"
  | "last7"
  | "last30"
  | "last90"
  | "this-month"
  | "custom";

type Preset = ReportingDatePreset;

const PRESETS: Array<{ id: Preset; label: string }> = [
  { id: "today", label: "Today" },
  { id: "yesterday", label: "Yesterday" },
  { id: "last7", label: "Last 7 days" },
  { id: "last30", label: "Last 30 days" },
  { id: "last90", label: "Last 90 days" },
  { id: "this-month", label: "This month" },
  { id: "custom", label: "Custom range" },
];

function presetRange(preset: Preset) {
  const today = new Date();
  const end = toDateInputValue(today);
  const start = new Date(today);

  if (preset === "today") return { dateFrom: end, dateTo: end };
  if (preset === "yesterday") {
    const yesterday = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - 1,
    );
    const key = toDateInputValue(yesterday);
    return { dateFrom: key, dateTo: key };
  }
  if (preset === "last7") {
    start.setDate(today.getDate() - 6);
    return { dateFrom: toDateInputValue(start), dateTo: end };
  }
  if (preset === "last90") {
    start.setDate(today.getDate() - 89);
    return { dateFrom: toDateInputValue(start), dateTo: end };
  }
  if (preset === "this-month") {
    return {
      dateFrom: toDateInputValue(
        new Date(today.getFullYear(), today.getMonth(), 1),
      ),
      dateTo: end,
    };
  }
  start.setDate(today.getDate() - 29);
  return { dateFrom: toDateInputValue(start), dateTo: end };
}

export function ReportingDateFilter({
  dateFrom,
  dateTo,
  onApply,
  loading = false,
  compact = false,
  presets,
}: {
  dateFrom: string;
  dateTo: string;
  onApply: (range: { dateFrom: string; dateTo: string }) => void;
  loading?: boolean;
  compact?: boolean;
  presets?: ReportingDatePreset[];
}) {
  const [preset, setPreset] = useState<Preset>("last30");
  const [draft, setDraft] = useState({ dateFrom, dateTo });
  const [error, setError] = useState<string | null>(null);
  const visiblePresets = presets
    ? PRESETS.filter((option) => presets.includes(option.id))
    : PRESETS;

  function changePreset(value: Preset) {
    setPreset(value);
    setError(null);
    if (value !== "custom") {
      setDraft(presetRange(value));
    }
  }

  function apply() {
    const validationError = validateRange(draft.dateFrom, draft.dateTo);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    onApply(draft);
  }

  function reset() {
    const defaults = getDefaultReportingRange();
    setPreset("last30");
    setDraft(defaults);
    setError(null);
    onApply(defaults);
  }

  return (
    <Card data-testid="reporting-date-filter">
      <CardHeader className={compact ? "pb-2" : "pb-3"}>
        <div className="flex items-center gap-2">
          <CalendarRange
            className="size-4 text-muted-foreground"
            aria-hidden="true"
          />
          <CardTitle>Reporting period</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            apply();
          }}
          aria-busy={loading}
        >
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="reporting-preset">Date range</Label>
              <Select
                id="reporting-preset"
                value={preset}
                onChange={(event) =>
                  changePreset(event.target.value as Preset)
                }
                disabled={loading}
              >
                {visiblePresets.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="reporting-from">From date</Label>
              <Input
                id="reporting-from"
                type="date"
                value={draft.dateFrom}
                onChange={(event) => {
                  setPreset("custom");
                  setDraft((current) => ({
                    ...current,
                    dateFrom: event.target.value,
                  }));
                  setError(null);
                }}
                disabled={loading}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="reporting-to">To date</Label>
              <Input
                id="reporting-to"
                type="date"
                value={draft.dateTo}
                onChange={(event) => {
                  setPreset("custom");
                  setDraft((current) => ({
                    ...current,
                    dateTo: event.target.value,
                  }));
                  setError(null);
                }}
                disabled={loading}
              />
            </div>
            <div className="flex items-end gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={reset}
                disabled={loading}
                className="flex-1"
              >
                Reset
              </Button>
              <Button type="submit" disabled={loading} className="flex-1">
                Apply
              </Button>
            </div>
          </div>

          {error ? (
            <p className="mt-3 text-[11px] font-medium text-destructive" role="alert">
              {error}
            </p>
          ) : null}

          <p className="mt-3 text-[10px] leading-4 text-muted-foreground">
            Activity metrics use the selected period. Current inventory metrics
            are labelled separately and are not treated as period activity.
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
