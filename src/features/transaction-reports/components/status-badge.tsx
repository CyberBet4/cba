import { Badge } from "@/components/ui/badge";
import type { TransactionStatus } from "@/features/transaction-reports/types";
import { cn } from "@/lib/utils";

const STATUS_LABELS: Record<TransactionStatus, string> = {
  successful: "Successful",
  pending: "Pending",
  failed: "Failed",
};

const STATUS_VARIANTS: Record<
  TransactionStatus,
  "success" | "warning" | "destructive"
> = {
  successful: "success",
  pending: "warning",
  failed: "destructive",
};

export function StatusBadge({
  status,
  className,
}: {
  status: TransactionStatus;
  className?: string;
}) {
  return (
    <Badge variant={STATUS_VARIANTS[status]} className={cn("gap-1.5", className)}>
      <span
        aria-hidden="true"
        className={cn(
          "size-1.5 rounded-full",
          status === "successful" && "bg-success",
          status === "pending" && "bg-warning",
          status === "failed" && "bg-destructive",
        )}
      />
      {STATUS_LABELS[status]}
    </Badge>
  );
}
