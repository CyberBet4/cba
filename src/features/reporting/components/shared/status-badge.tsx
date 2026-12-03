import { cn } from "@/lib/utils";
import type { TransactionStatus } from "@/features/reporting/types";

const STYLES: Record<TransactionStatus, string> = {
  successful: "border-success-border bg-success-soft text-success",
  pending: "border-warning-border bg-warning-soft text-warning",
  failed: "border-destructive-border bg-destructive-soft text-destructive",
};

const LABELS: Record<TransactionStatus, string> = {
  successful: "Successful",
  pending: "Pending",
  failed: "Failed",
};

export function ReportingStatusBadge({
  status,
}: {
  status: TransactionStatus;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium whitespace-nowrap",
        STYLES[status],
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "size-1.5 rounded-full",
          status === "successful"
            ? "bg-success"
            : status === "pending"
              ? "bg-warning"
              : "bg-destructive",
        )}
      />
      {LABELS[status]}
    </span>
  );
}
