"use client";

import { useMemo, useState } from "react";
import {
  CalendarRange,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  formatPeriodLabel,
} from "@/features/reporting/lib/period";
import {
  parseDateInput,
  toDateInputValue,
} from "@/features/reporting/lib/format";
import { cn } from "@/lib/utils";

type Preset = "today" | "last7" | "last30" | "last90";

const PRESETS: Array<{ id: Preset; label: string }> = [
  { id: "today", label: "Today" },
  { id: "last7", label: "Last 7 days" },
  { id: "last30", label: "Last 30 days" },
  { id: "last90", label: "Last 90 days" },
];

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function buildMonthDays(month: Date) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7;
  const gridStart = new Date(
    first.getFullYear(),
    first.getMonth(),
    1 - offset,
  );
  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(
      gridStart.getFullYear(),
      gridStart.getMonth(),
      gridStart.getDate() + index,
    );
    return {
      date,
      key: toDateInputValue(date),
      inMonth: date.getMonth() === month.getMonth(),
    };
  });
}

function presetRange(preset: Preset) {
  const today = new Date();
  const end = toDateInputValue(today);
  const start = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  );
  if (preset === "last7") start.setDate(today.getDate() - 6);
  if (preset === "last30") start.setDate(today.getDate() - 29);
  if (preset === "last90") start.setDate(today.getDate() - 89);
  return { dateFrom: toDateInputValue(start), dateTo: end };
}

export function DashboardDateRangePicker({
  dateFrom,
  dateTo,
  onApply,
  disabled = false,
  open,
  onOpenChange,
  testIdPrefix = "dashboard",
  align = "end",
}: {
  dateFrom: string;
  dateTo: string;
  onApply: (range: { dateFrom: string; dateTo: string }) => void;
  disabled?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  testIdPrefix?: string;
  align?: "start" | "center" | "end";
}) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const isOpen = open ?? uncontrolledOpen;
  const [draftFrom, setDraftFrom] = useState(dateFrom);
  const [draftTo, setDraftTo] = useState(dateTo);
  const [month, setMonth] = useState(() =>
    startOfMonth(parseDateInput(dateFrom) ?? new Date()),
  );

  function setOpen(next: boolean) {
    if (open === undefined) setUncontrolledOpen(next);
    onOpenChange?.(next);
  }

  const [wasOpen, setWasOpen] = useState(isOpen);
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);
    if (isOpen) {
      setDraftFrom(dateFrom);
      setDraftTo(dateTo);
      setMonth(startOfMonth(parseDateInput(dateFrom) ?? new Date()));
    }
  }

  const start = parseDateInput(draftFrom);
  const end = parseDateInput(draftTo);
  const invalidRange =
    Boolean(start && end) && start!.getTime() > end!.getTime();

  const calendars = useMemo(
    () => [
      month,
      new Date(month.getFullYear(), month.getMonth() + 1, 1),
    ],
    [month],
  );
  const calendarDays = useMemo(
    () => calendars.map((calendar) => buildMonthDays(calendar)),
    [calendars],
  );

  function selectDay(date: Date) {
    const key = toDateInputValue(date);
    const startDate = parseDateInput(draftFrom);
    const endDate = parseDateInput(draftTo);
    const completeRange =
      startDate &&
      endDate &&
      startDate.getTime() !== endDate.getTime();

    if (!startDate || completeRange) {
      setDraftFrom(key);
      setDraftTo(key);
      return;
    }

    if (date.getTime() < startDate.getTime()) {
      setDraftFrom(key);
      setDraftTo(draftFrom);
    } else {
      setDraftTo(key);
    }
  }

  function apply() {
    if (!draftFrom || !draftTo || invalidRange) return;
    onApply({ dateFrom: draftFrom, dateTo: draftTo });
    setOpen(false);
  }

  function selectPreset(preset: Preset) {
    const next = presetRange(preset);
    setDraftFrom(next.dateFrom);
    setDraftTo(next.dateTo);
    const startDate = parseDateInput(next.dateFrom);
    if (startDate) setMonth(startOfMonth(startDate));
  }

  const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const baseTestId =
    testIdPrefix === "dashboard" ? "dashboard-date-range" : testIdPrefix;
  const calendarTestIdPrefix =
    testIdPrefix === "dashboard"
      ? "dashboard-calendar"
      : `${testIdPrefix}-calendar`;

  return (
    <Popover open={isOpen} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled}
          data-testid={`${baseTestId}-button`}
          aria-label={`Reporting period ${formatPeriodLabel(dateFrom, dateTo)}`}
        >
          <CalendarRange className="size-3.5" aria-hidden="true" />
          <span className="tabular-nums">
            {formatPeriodLabel(dateFrom, dateTo)}
          </span>
          <ChevronDown
            className="size-3.5 text-muted-foreground"
            aria-hidden="true"
          />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align={align}
        className="max-h-[calc(100vh-2rem)] w-[min(42rem,calc(100vw-2rem))] overflow-y-auto p-0"
        data-testid={`${baseTestId}-popover`}
      >
        <div className="border-b border-border px-4 py-3">
          <p className="text-[10px] font-medium tracking-[0.08em] text-muted-foreground uppercase">
            Reporting period
          </p>
          <p className="mt-1 text-[13px] font-semibold tabular-nums text-foreground">
            {formatPeriodLabel(draftFrom, draftTo)}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-1 sm:grid-cols-4">
            {PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => selectPreset(preset.id)}
                className="w-full rounded-md border border-border px-2 py-1.5 text-[10px] font-medium whitespace-nowrap text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Previous month"
              onClick={() =>
                setMonth(
                  (current) =>
                    new Date(
                      current.getFullYear(),
                      current.getMonth() - 1,
                      1,
                    ),
                )
              }
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
            </Button>
            <p className="text-[11px] font-medium text-muted-foreground">
              Select a start and end date
            </p>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Next month"
              onClick={() =>
                setMonth(
                  (current) =>
                    new Date(
                      current.getFullYear(),
                      current.getMonth() + 1,
                      1,
                    ),
                )
              }
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </Button>
          </div>

          <div className="mt-3 grid gap-5 sm:grid-cols-2">
            {calendars.map((calendar, calendarIndex) => {
              const calendarKey = `${calendar.getFullYear()}-${
                calendar.getMonth() + 1
              }`;
              return (
                <div key={calendarKey}>
                  <p className="text-center text-[12px] font-semibold text-foreground">
                    {new Intl.DateTimeFormat("en-GB", {
                      month: "long",
                      year: "numeric",
                    }).format(calendar)}
                  </p>
                  <div className="mt-2 grid grid-cols-7 gap-0.5 text-center">
                    {dayNames.map((day) => (
                      <span
                        key={`${calendarKey}-${day}`}
                        className="py-1 text-[9px] font-medium text-muted-foreground"
                      >
                        {day}
                      </span>
                    ))}
                    {calendarDays[calendarIndex].map((day) => {
                      const selectedStart = start
                        ? day.key === toDateInputValue(start)
                        : false;
                      const selectedEnd = end
                        ? day.key === toDateInputValue(end)
                        : false;
                      const inRange =
                        start && end && day.date >= start && day.date <= end;
                      return (
                        <button
                          key={`${calendarKey}-${day.key}`}
                          type="button"
                          onClick={() => selectDay(day.date)}
                          data-testid={`${calendarTestIdPrefix}-${calendarKey}-day-${day.key}`}
                          data-date={day.key}
                          data-range-start={selectedStart ? "true" : undefined}
                          data-range-end={selectedEnd ? "true" : undefined}
                          data-in-range={inRange ? "true" : "false"}
                          aria-label={day.key}
                          aria-pressed={selectedStart || selectedEnd}
                          className={cn(
                            "flex size-7 items-center justify-center rounded-md text-[10px] tabular-nums transition-colors",
                            !day.inMonth && "text-muted-foreground/40",
                            day.inMonth &&
                              !inRange &&
                              "text-foreground hover:bg-muted",
                            inRange &&
                              "bg-primary/15 text-foreground hover:bg-primary/25",
                            (selectedStart || selectedEnd) &&
                              "bg-primary text-primary-foreground hover:bg-primary",
                          )}
                        >
                          {day.date.getDate()}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-border px-4 py-3">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setOpen(false)}
            data-testid={`${baseTestId}-cancel`}
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={apply}
            disabled={!draftFrom || !draftTo || invalidRange}
            data-testid={`${baseTestId}-apply`}
          >
            Apply period
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
