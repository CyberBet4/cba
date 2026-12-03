"use client";

import { useState } from "react";

export interface PieSegment {
  id: string;
  label: string;
  value: number;
  color: string;
  tooltipLines?: string[];
}

interface ActiveSegment {
  id: string;
  x: number;
  y: number;
}

const SIZE = 220;
const CENTER = SIZE / 2;
const RADIUS = 88;

function pointOnCircle(angle: number) {
  const radians = ((angle - 90) * Math.PI) / 180;
  return {
    x: CENTER + RADIUS * Math.cos(radians),
    y: CENTER + RADIUS * Math.sin(radians),
  };
}

function arcPath(startAngle: number, endAngle: number) {
  const start = pointOnCircle(startAngle);
  const end = pointOnCircle(endAngle);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;

  return [
    `M ${CENTER} ${CENTER}`,
    `L ${start.x} ${start.y}`,
    `A ${RADIUS} ${RADIUS} 0 ${largeArc} 1 ${end.x} ${end.y}`,
    "Z",
  ].join(" ");
}

export function InteractivePieChart({
  segments,
  formatValue,
  testId = "interactive-pie-chart",
  ariaLabel,
}: {
  segments: PieSegment[];
  formatValue: (value: number) => string;
  testId?: string;
  ariaLabel: string;
}) {
  const [active, setActive] = useState<ActiveSegment | null>(null);
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);

  if (total === 0) {
    return (
      <div className="flex min-h-[180px] items-center justify-center rounded-lg border border-dashed border-border bg-surface-sunken px-4 text-center">
        <p className="text-[12px] text-muted-foreground">
          No status data for this period.
        </p>
      </div>
    );
  }

  const activeSegment = active
    ? segments.find((segment) => segment.id === active.id)
    : null;
  const rendered = segments.reduce<
    Array<{ segment: PieSegment; start: number; end: number }>
  >((accumulator, segment) => {
    if (segment.value === 0) return accumulator;
    const consumed = accumulator.reduce(
      (sum, entry) => sum + entry.segment.value,
      0,
    );
    const start = (consumed / total) * 360;
    const end = ((consumed + segment.value) / total) * 360;
    return [...accumulator, { segment, start, end }];
  }, []);

  return (
    <div className="relative mx-auto w-full max-w-[240px]" data-testid={testId}>
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        className="h-auto w-full"
        role="img"
        aria-label={ariaLabel}
      >
        {rendered.map(({ segment, start, end }) => (
          <path
            key={segment.id}
            d={arcPath(start, end)}
            fill={segment.color}
            stroke="var(--card)"
            strokeWidth="2"
            tabIndex={0}
            role="graphics-symbol"
            aria-label={`${segment.label}: ${formatValue(segment.value)}`}
            data-testid={`${testId}-segment-${segment.id}`}
            data-value={segment.value}
            onMouseEnter={() =>
              setActive({ id: segment.id, x: 0, y: 0 })
            }
            onMouseLeave={() => setActive(null)}
            onFocus={() => setActive({ id: segment.id, x: 0, y: 0 })}
            onBlur={() => setActive(null)}
          >
            <title>
              {segment.label}: {formatValue(segment.value)} (
              {((segment.value / total) * 100).toFixed(1)}%)
            </title>
          </path>
        ))}
      </svg>

      {activeSegment ? (
        <div
          className="pointer-events-none absolute top-1/2 left-1/2 z-20 -translate-x-1/2 -translate-y-1/2 rounded-md border border-border bg-card px-2.5 py-1.5 text-center text-[10px] shadow-md"
          role="tooltip"
        >
          <p className="font-medium text-foreground">{activeSegment.label}</p>
          <p className="mt-0.5 tabular-nums text-muted-foreground">
            <span className="font-medium text-foreground">
              {formatValue(activeSegment.value)}
            </span>{" "}
            · {((activeSegment.value / total) * 100).toFixed(1)}%
          </p>
          {activeSegment.tooltipLines?.map((line) => (
            <p key={line} className="mt-0.5 text-left text-muted-foreground">
              {line}
            </p>
          ))}
        </div>
      ) : null}
    </div>
  );
}
