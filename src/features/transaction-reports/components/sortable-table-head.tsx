import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";

import { TableHead } from "@/components/ui/table";
import { cn } from "@/lib/utils";

export type SortDirection = "asc" | "desc";

export function SortableTableHead<K extends string>({
  label,
  sortKey,
  currentSort,
  onSort,
  align = "left",
}: {
  label: string;
  sortKey: K;
  currentSort: { key: K; direction: SortDirection };
  onSort: (key: K) => void;
  align?: "left" | "right";
}) {
  const active = currentSort.key === sortKey;
  const Icon = !active
    ? ArrowUpDown
    : currentSort.direction === "asc"
      ? ArrowUp
      : ArrowDown;

  return (
    <TableHead
      aria-sort={
        active
          ? currentSort.direction === "asc"
            ? "ascending"
            : "descending"
          : "none"
      }
      className={cn(align === "right" && "text-right")}
    >
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-sm text-[10px] font-medium tracking-[0.08em] uppercase",
          "hover:text-foreground focus-visible:ring-[2px] focus-visible:ring-ring/20 focus-visible:outline-none",
          align === "right" && "flex-row-reverse",
        )}
      >
        {label}
        <Icon
          className={cn(
            "size-3",
            active ? "text-foreground" : "text-muted-foreground/50",
          )}
          aria-hidden="true"
        />
      </button>
    </TableHead>
  );
}
