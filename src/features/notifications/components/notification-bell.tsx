"use client";

import {
  Bell,
  BellOff,
  FlaskConical,
  Info,
  LockKeyhole,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useNotifications } from "@/features/notifications/hooks/use-notifications";
import { formatNotificationTime } from "@/features/notifications/lib/format-time";
import type { NotificationCategory } from "@/features/notifications/types";
import { cn } from "@/lib/utils";

const CATEGORY_ICONS: Record<NotificationCategory, LucideIcon> = {
  system: Info,
  access: LockKeyhole,
  profile: UserRound,
  security: ShieldCheck,
};

export function NotificationBell() {
  const { items, loading, unreadCount, markRead, markAllRead } =
    useNotifications();

  const triggerLabel =
    unreadCount > 0
      ? `Notifications, ${unreadCount} unread`
      : "Notifications";

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={triggerLabel}
          title={triggerLabel}
          className="relative border border-border bg-card text-muted-foreground hover:text-foreground"
        >
          <Bell className="size-4" aria-hidden="true" />
          {unreadCount > 0 ? (
            <span
              aria-hidden="true"
              className="absolute top-1 right-1 size-1.5 rounded-full bg-primary ring-2 ring-card"
            />
          ) : null}
        </Button>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        collisionPadding={16}
        aria-labelledby="notifications-heading"
        className="w-[22rem] max-w-[calc(100vw-2rem)] overflow-hidden p-0"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-3.5">
          <div>
            <h2
              id="notifications-heading"
              className="text-[13px] font-semibold tracking-[-0.01em] text-foreground"
            >
              Notifications
            </h2>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {loading
                ? "Loading…"
                : unreadCount > 0
                  ? `${unreadCount} unread`
                  : "All caught up"}
            </p>
          </div>

          <button
            type="button"
            onClick={markAllRead}
            disabled={loading || unreadCount === 0}
            className="shrink-0 rounded-sm text-[11px] font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-none disabled:pointer-events-none disabled:text-muted-foreground disabled:no-underline disabled:opacity-60"
          >
            Mark all as read
          </button>
        </div>

        <div
          className="max-h-[min(22rem,60vh)] overflow-y-auto"
          aria-busy={loading}
        >
          {loading ? (
            <div
              className="flex items-center justify-center gap-2 px-4 py-10 text-[12px] text-muted-foreground"
              role="status"
            >
              <Spinner />
              Loading notifications…
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-10 text-center">
              <div className="flex size-9 items-center justify-center rounded-lg border border-border bg-muted text-muted-foreground">
                <BellOff className="size-4" aria-hidden="true" />
              </div>
              <p className="mt-3 text-[13px] font-medium text-foreground">
                No notifications
              </p>
              <p className="mt-1 text-[11px] leading-4 text-muted-foreground">
                You&apos;re all caught up.
              </p>
            </div>
          ) : (
            <ul>
              {items.map((item) => {
                const Icon = CATEGORY_ICONS[item.category];

                return (
                  <li key={item.id} className="border-b border-border last:border-b-0">
                    <button
                      type="button"
                      data-notification-id={item.id}
                      data-read={item.read}
                      onClick={() => {
                        if (!item.read) markRead(item.id);
                      }}
                      className={cn(
                        "flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors",
                        "hover:bg-secondary focus-visible:ring-[3px] focus-visible:ring-ring/20 focus-visible:ring-inset focus-visible:outline-none",
                        item.read ? "bg-transparent" : "bg-surface-sunken",
                      )}
                    >
                      <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground">
                        <Icon className="size-3.5" aria-hidden="true" />
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="flex items-start justify-between gap-2">
                          <span
                            className={cn(
                              "text-[12px] leading-4 font-medium",
                              item.read
                                ? "text-muted-foreground"
                                : "text-foreground",
                            )}
                          >
                            {item.title}
                          </span>
                          {!item.read ? (
                            <span
                              aria-hidden="true"
                              className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary"
                            />
                          ) : null}
                        </span>
                        <span className="mt-1 block text-[11px] leading-4 text-muted-foreground">
                          {item.description}
                        </span>
                        <span className="mt-1.5 block text-[10px] text-muted-foreground/80">
                          <time dateTime={item.timestamp}>
                            {formatNotificationTime(item.timestamp)}
                          </time>
                          <span className="sr-only">
                            {item.read ? " Read" : " Unread"}
                          </span>
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex items-start gap-2 border-t border-border bg-muted/50 px-4 py-2.5">
          <FlaskConical
            className="mt-0.5 size-3 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <p className="text-[10px] leading-4 text-muted-foreground">
            Prototype notifications — mock data, not connected to CBA services.
          </p>
        </div>

        <p className="sr-only" role="status" aria-live="polite">
          {loading
            ? "Loading notifications"
            : `${unreadCount} unread ${unreadCount === 1 ? "notification" : "notifications"}`}
        </p>
      </PopoverContent>
    </Popover>
  );
}
