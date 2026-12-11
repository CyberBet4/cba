import { ArrowRight } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  isValidTier,
  tierLabel,
} from "@/features/customer-management/lib/tier-requests";
import { cn } from "@/lib/utils";

/**
 * Compact "Current tier → Requested tier" display over the platform's fixed
 * Tier 1–Tier 5 range. The current tier is read independently from the request
 * and falls back to an explicit unavailable state rather than assuming a level.
 * Values outside the supported range are never rendered as a tier.
 */
export function TierJourney({
  currentTier,
  requestedTier,
  size = "default",
}: {
  currentTier?: number;
  requestedTier: number;
  size?: "default" | "large";
}) {
  const hasCurrentTier = isValidTier(currentTier);
  const hasRequestedTier = isValidTier(requestedTier);

  return (
    <div
      className={cn(
        "flex items-center gap-1.5 whitespace-nowrap",
        size === "large" && "gap-2",
      )}
      data-testid="tier-journey"
    >
      {hasCurrentTier ? (
        <span
          className={cn(
            "text-muted-foreground",
            size === "large" ? "text-[12px]" : "text-[11px]",
          )}
          data-testid="tier-journey-current"
        >
          {tierLabel(currentTier)}
        </span>
      ) : (
        <span
          className={cn(
            "text-muted-foreground italic",
            size === "large" ? "text-[12px]" : "text-[10px]",
          )}
          title="Current tier is not recorded for this request"
          data-testid="tier-journey-current"
        >
          Unavailable
        </span>
      )}
      <ArrowRight
        className={cn(
          "shrink-0 text-muted-foreground",
          size === "large" ? "size-3.5" : "size-3",
        )}
        aria-hidden="true"
      />
      {hasRequestedTier ? (
        <Badge
          variant="secondary"
          className={size === "large" ? "text-[11px]" : undefined}
          data-testid="tier-journey-requested"
        >
          {tierLabel(requestedTier)}
        </Badge>
      ) : (
        <Badge
          variant="muted"
          data-testid="tier-journey-requested"
          title="Requested tier is outside the supported Tier 1–Tier 5 range"
        >
          Unavailable
        </Badge>
      )}
    </div>
  );
}
