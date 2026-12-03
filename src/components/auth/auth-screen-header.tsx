import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

interface AuthScreenHeaderProps {
  badge?: string;
  badgeIcon?: LucideIcon;
  title: string;
  description: React.ReactNode;
}

/**
 * Shared heading block for every authentication screen. Keeps badge, title,
 * and supporting copy in exactly the same rhythm as the approved sign-in view.
 */
export function AuthScreenHeader({
  badge,
  badgeIcon: BadgeIcon,
  title,
  description,
}: AuthScreenHeaderProps) {
  return (
    <header className="mb-7">
      {badge ? (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/60 px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
          {BadgeIcon ? (
            <BadgeIcon className="size-3" aria-hidden="true" />
          ) : null}
          {badge}
        </span>
      ) : null}
      <h1
        className={cn(
          "text-[1.4rem] leading-tight font-semibold tracking-[-0.02em] text-foreground",
          badge && "mt-4",
        )}
      >
        {title}
      </h1>
      <p className="mt-1.5 text-[13px] leading-5 text-muted-foreground">
        {description}
      </p>
    </header>
  );
}
