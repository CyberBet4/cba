"use client";

import { usePathname } from "next/navigation";
import { Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react";

import { AccountMenu } from "@/components/shell/account-menu";
import { NotificationBell } from "@/features/notifications/components/notification-bell";
import { Breadcrumbs } from "@/components/shell/breadcrumbs";
import { Button } from "@/components/ui/button";
import { getRouteMeta } from "@/config/navigation";
import type { AuthUser } from "@/features/auth/types";

interface TopNavigationProps {
  user: AuthUser;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  onOpenMobileNavigation: () => void;
}

export function TopNavigation({
  user,
  collapsed,
  onToggleCollapsed,
  onOpenMobileNavigation,
}: TopNavigationProps) {
  const pathname = usePathname();
  const currentTitle = getRouteMeta(pathname)?.title ?? "CBA workspace";

  return (
    <header className="sticky top-0 z-30 w-full shrink-0 border-b border-border bg-card">
      <div className="mx-auto flex h-16 w-full max-w-[1400px] items-center gap-2 px-4 sm:px-6 lg:px-8">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onOpenMobileNavigation}
          aria-label="Open navigation"
          aria-controls="mobile-navigation"
          className="border border-border bg-card text-muted-foreground hover:text-foreground md:hidden"
        >
          <Menu className="size-4" aria-hidden="true" />
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onToggleCollapsed}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-controls="app-sidebar"
          aria-expanded={!collapsed}
          className="hidden border border-border bg-card text-muted-foreground hover:text-foreground md:inline-flex"
        >
          {collapsed ? (
            <PanelLeftOpen className="size-4" aria-hidden="true" />
          ) : (
            <PanelLeftClose className="size-4" aria-hidden="true" />
          )}
        </Button>

        <div className="hidden min-w-0 flex-1 md:block">
          <Breadcrumbs />
        </div>

        <span className="hidden min-w-0 flex-1 truncate text-[13px] font-medium text-foreground sm:block md:hidden">
          {currentTitle}
        </span>

        <div className="ml-auto flex shrink-0 items-center gap-2">
          <NotificationBell />
          <AccountMenu user={user} />
        </div>
      </div>
    </header>
  );
}
