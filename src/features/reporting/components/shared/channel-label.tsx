import {
  Building2,
  CreditCard,
  Radio,
  Server,
  Smartphone,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { getChannelConfig } from "@/features/reporting/config/categories";
import type { TransactionChannelId } from "@/features/reporting/types";
import { cn } from "@/lib/utils";

const ICONS: Record<TransactionChannelId, LucideIcon> = {
  mobile: Smartphone,
  pos: CreditCard,
  api: Server,
  ussd: Radio,
  teller: Building2,
};

export function ChannelLabel({
  channel,
  short = false,
  className,
}: {
  channel: TransactionChannelId;
  short?: boolean;
  className?: string;
}) {
  const config = getChannelConfig(channel);
  const Icon = ICONS[channel];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap text-[11px] font-medium text-foreground",
        className,
      )}
    >
      <Icon className="size-3.5 text-muted-foreground" aria-hidden="true" />
      {short ? config.shortLabel : config.label}
    </span>
  );
}
