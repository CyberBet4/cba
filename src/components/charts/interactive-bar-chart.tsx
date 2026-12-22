"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";

export interface BarSeries {
  id: string;
  label: string;
  color: string;
}

export interface BarTooltipItem {
  text: string;
  tone?: "success" | "warning" | "destructive";
}

export interface BarGroup {
  key: string;
  label: string;
  values: Array<{
    seriesId: string;
    value: number;
    tooltipLines?: string[];
    tooltipItems?: BarTooltipItem[];
    /** Optional per-bar override for the series colour. */
    color?: string;
  }>;
  tooltipLines?: string[];
}

interface ActiveBar {
  groupKey: string;
  seriesId: string;
  x: number;
  y: number;
}

export function InteractiveBarChart({
  groups,
  series,
  formatValue,
  formatAxis,
  ariaLabel,
  height = 280,
  testId,
  emptyMessage = "No data in this period.",
  onGroupSelect,
  onGroupLabelClick,
  selectedGroupKey,
}: {
  groups: BarGroup[];
  series: BarSeries[];
  formatValue: (value: number) => string;
  formatAxis?: (value: number) => string;
  ariaLabel: string;
  height?: number;
  testId: string;
  emptyMessage?: string;
  onGroupSelect?: (groupKey: string) => void;
  onGroupLabelClick?: (groupKey: string) => void;
  selectedGroupKey?: string;
}) {
  const [active, setActive] = useState<ActiveBar | null>(null);

  const WIDTH = 1000;
  const PADDING = { top: 20, right: 10, bottom: 38, left: 52 };
  const plotWidth = WIDTH - PADDING.left - PADDING.right;
  const plotHeight = height - PADDING.top - PADDING.bottom;
  const baseY = PADDING.top + plotHeight;
  const maxValue = Math.max(
    ...groups.flatMap((group) => group.values.map((value) => value.value)),
    1,
  );
  const groupWidth = groups.length === 0 ? plotWidth : plotWidth / groups.length;
  const groupPadding = Math.max(2, groupWidth * 0.12);
  const barGap = series.length > 1 ? Math.max(0.5, groupWidth * 0.018) : 0;
  const barWidth = Math.max(
    1.2,
    (groupWidth - groupPadding * 2 - barGap * (series.length - 1)) /
      series.length,
  );
  const labelStep = Math.max(1, Math.ceil(groups.length / 10));

  if (groups.length === 0 || groups.every((g) => g.values.every((v) => v.value === 0))) {
    return (
      <div className="flex min-h-[220px] items-center justify-center rounded-lg border border-dashed border-border bg-surface-sunken px-4 text-center">
        <p className="text-[12px] text-muted-foreground">{emptyMessage}</p>
      </div>
    );
  }

  const activeGroup = active
    ? groups.find((group) => group.key === active.groupKey)
    : null;
  const activeSeries = active
    ? series.find((entry) => entry.id === active.seriesId)
    : null;
  const activeValueEntry = activeGroup?.values.find(
    (value) => value.seriesId === active?.seriesId,
  );
  const activeValue = activeValueEntry?.value;

  return (
    <div className="relative" data-testid={`${testId}-plot`}>
      <svg
        viewBox={`0 0 ${WIDTH} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-label={ariaLabel}
        data-testid={testId}
      >
        {[0, 0.5, 1].map((tick) => {
          const y = PADDING.top + (1 - tick) * plotHeight;
          return (
            <g key={tick}>
              <line
                x1={PADDING.left}
                x2={WIDTH - PADDING.right}
                y1={y}
                y2={y}
                stroke="var(--border)"
                strokeDasharray={tick === 0 ? "0" : "3 4"}
                strokeWidth="1"
              />
              <text
                x={PADDING.left - 8}
                y={y + 3}
                textAnchor="end"
                fontSize="9"
                fill="var(--muted-foreground)"
              >
                {(formatAxis ??
                  ((value: number) =>
                    Number.isInteger(value)
                      ? value.toLocaleString("en-GB")
                      : value.toFixed(1)))(
                  maxValue * tick,
                )}
              </text>
            </g>
          );
        })}

        {groups.map((group, groupIndex) => {
          const groupX = PADDING.left + groupIndex * groupWidth;
          const contentWidth =
            barWidth * series.length + barGap * (series.length - 1);
          const startX =
            groupX + Math.max(1, (groupWidth - contentWidth) / 2);

          return (
            <g
              key={group.key}
              data-testid={`${testId}-group-${group.key}`}
            >
              {series.map((entry, seriesIndex) => {
                const valueEntry = group.values.find(
                  (item) => item.seriesId === entry.id,
                );
                const value = valueEntry?.value ?? 0;
                const barHeight = (value / maxValue) * plotHeight;
                const x = startX + seriesIndex * (barWidth + barGap);
                const y = baseY - barHeight;

                return (
                  <rect
                    key={entry.id}
                    x={x}
                    y={y}
                    width={barWidth}
                    height={Math.max(0.8, barHeight)}
                    rx="1"
                    fill={valueEntry?.color ?? entry.color}
                    tabIndex={0}
                    role="graphics-symbol"
                    aria-label={`${group.label} · ${entry.label}: ${formatValue(value)}`}
                    data-testid={`${testId}-bar-${group.key}-${entry.id}`}
                    data-series={entry.id}
                    data-value={value}
                    data-selected={
                      selectedGroupKey === group.key ? "true" : undefined
                    }
                    opacity={
                      selectedGroupKey && selectedGroupKey !== group.key
                        ? 0.55
                        : 1
                    }
                    className={onGroupSelect ? "cursor-pointer" : undefined}
                    onClick={
                      onGroupSelect ? () => onGroupSelect(group.key) : undefined
                    }
                    onMouseEnter={() =>
                      setActive({
                        groupKey: group.key,
                        seriesId: entry.id,
                        x: x + barWidth / 2,
                        y,
                      })
                    }
                    onMouseLeave={() => setActive(null)}
                    onFocus={() =>
                      setActive({
                        groupKey: group.key,
                        seriesId: entry.id,
                        x: x + barWidth / 2,
                        y,
                      })
                    }
                    onBlur={() => setActive(null)}
                  >
                    <title>
                      {group.label} · {entry.label}: {formatValue(value)}
                    </title>
                  </rect>
                );
              })}
            </g>
          );
        })}

        {groups.map((group, index) =>
          index % labelStep === 0 || index === groups.length - 1 ? (
            <text
              key={`label-${group.key}`}
              x={
                PADDING.left +
                index * groupWidth +
                groupWidth / 2
              }
              y={height - 12}
              textAnchor={
                index === 0
                  ? "start"
                  : index === groups.length - 1
                    ? "end"
                    : "middle"
              }
              fontSize="9"
              fill={
                onGroupLabelClick
                  ? "var(--foreground)"
                  : "var(--muted-foreground)"
              }
              role={onGroupLabelClick ? "button" : undefined}
              tabIndex={onGroupLabelClick ? 0 : undefined}
              aria-label={
                onGroupLabelClick
                  ? `View provider details for ${group.label}`
                  : undefined
              }
              className={onGroupLabelClick ? "cursor-pointer" : undefined}
              data-testid={`${testId}-label-${group.key}`}
              onClick={
                onGroupLabelClick
                  ? () => onGroupLabelClick(group.key)
                  : undefined
              }
              onKeyDown={
                onGroupLabelClick
                  ? (event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        onGroupLabelClick(group.key);
                      }
                    }
                  : undefined
              }
            >
              {group.label}
            </text>
          ) : null,
        )}
      </svg>

      {active && activeGroup && activeSeries && activeValue !== undefined ? (
        <div
          className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full rounded-md border border-border bg-card px-2.5 py-1.5 text-[10px] shadow-md"
          style={{
            left: `${(active.x / WIDTH) * 100}%`,
            top: `${(active.y / height) * 100}%`,
          }}
          role="tooltip"
        >
          <p className="font-medium text-foreground">{activeGroup.label}</p>
          <p className="mt-0.5 text-muted-foreground">
            {activeSeries.label}:{" "}
            <span
              className="font-medium tabular-nums"
              style={{ color: activeValueEntry?.color ?? "var(--foreground)" }}
            >
              {formatValue(activeValue)}
            </span>
          </p>
          {activeValueEntry?.tooltipItems
            ? activeValueEntry.tooltipItems.map((item) => (
                <p
                  key={item.text}
                  className={cn(
                    "mt-0.5 text-muted-foreground",
                    item.tone === "success" && "text-success",
                    item.tone === "warning" && "text-warning",
                    item.tone === "destructive" && "text-destructive",
                  )}
                >
                  {item.text}
                </p>
              ))
            : (activeValueEntry?.tooltipLines ?? activeGroup.tooltipLines)?.map(
                (line) => (
                  <p key={line} className="mt-0.5 text-muted-foreground">
                    {line}
                  </p>
                ),
              )}
        </div>
      ) : null}
    </div>
  );
}
