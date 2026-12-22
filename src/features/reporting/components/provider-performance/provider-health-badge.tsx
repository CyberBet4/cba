import { Badge } from "@/components/ui/badge";
import {
  PROVIDER_HEALTH_LABELS,
} from "@/features/reporting/config/providers";
import type { ProviderHealthStatus } from "@/features/reporting/types";

export function ProviderHealthBadge({
  status,
}: {
  status: ProviderHealthStatus;
}) {
  const variant =
    status === "healthy"
      ? "success"
      : status === "degraded"
        ? "warning"
        : status === "unavailable"
          ? "destructive"
          : "muted";
  return (
    <Badge variant={variant} data-health-status={status}>
      {PROVIDER_HEALTH_LABELS[status]}
    </Badge>
  );
}
