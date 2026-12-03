import { Building2, CreditCard, Server, Smartphone } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { getSourceConfig } from "@/features/transaction-reports/config/sources";
import type { TransactionSourceId } from "@/features/transaction-reports/types";
import { cn } from "@/lib/utils";

const SOURCE_ICONS: Record<TransactionSourceId, LucideIcon> = {
  baas: Server,
  "mobile-banking": Smartphone,
  pos: CreditCard,
  "physical-bank": Building2,
};

export function SourceLabel({
  sourceId,
  badge = true,
  short = false,
  className,
}: {
  sourceId: TransactionSourceId;
  badge?: boolean;
  short?: boolean;
  className?: string;
}) {
  const source = getSourceConfig(sourceId);
  const Icon = SOURCE_ICONS[sourceId];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap text-[11px] text-foreground",
        badge &&
          "rounded-full border border-border bg-muted/50 px-2 py-0.5 text-[10px] font-medium",
        className,
      )}
    >
      <Icon className="size-3 text-muted-foreground" aria-hidden="true" />
      {short ? source.shortLabel : source.label}
    </span>
  );
}
