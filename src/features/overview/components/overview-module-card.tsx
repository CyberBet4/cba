import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { ModuleSummary } from "@/config/navigation";
import { cn } from "@/lib/utils";

export function OverviewModuleCard({ module }: { module: ModuleSummary }) {
  const Icon = module.icon;

  return (
    <Link
      href={module.href}
      className={cn(
        "group flex h-full flex-col rounded-xl border border-border bg-card p-5 shadow-xs",
        "transition-colors hover:border-border-strong hover:bg-surface-sunken/50",
        "focus-visible:ring-[3px] focus-visible:ring-ring/20 focus-visible:outline-none",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="inline-flex size-9 items-center justify-center rounded-lg border border-border bg-muted text-muted-foreground transition-colors group-hover:text-foreground">
          <Icon className="size-4" aria-hidden="true" />
        </span>
        <ArrowUpRight
          className="size-4 text-muted-foreground/50 transition-colors group-hover:text-foreground"
          aria-hidden="true"
        />
      </div>

      <div className="mt-4">
        <h3 className="text-[13px] font-semibold text-foreground">
          {module.label}
        </h3>
        <p className="mt-1.5 text-[12px] leading-5 text-muted-foreground">
          {module.description}
        </p>
      </div>

      <div className="mt-auto pt-5">
        {module.accessPending ? (
          <Badge variant="warning">Access pending QA</Badge>
        ) : (
          <span className="text-[11px] text-muted-foreground">
            Module shell
          </span>
        )}
      </div>
    </Link>
  );
}
