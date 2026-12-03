"use client";

import { useEffect, useState } from "react";

import { notificationAdapter } from "@/features/notifications/adapters";
import type { NotificationItem } from "@/features/notifications/types";

export function useNotifications() {
  const [items, setItems] = useState<NotificationItem[] | null>(null);

  useEffect(() => {
    let active = true;

    notificationAdapter
      .list()
      .then((next) => {
        if (active) setItems(next);
      })
      .catch(() => {
        if (active) setItems([]);
      });

    return () => {
      active = false;
    };
  }, []);

  const unreadCount = items?.filter((item) => !item.read).length ?? 0;

  function markRead(id: string) {
    setItems((current) =>
      current
        ? current.map((item) =>
            item.id === id ? { ...item, read: true } : item,
          )
        : current,
    );
    void notificationAdapter.markRead(id);
  }

  function markAllRead() {
    setItems((current) =>
      current ? current.map((item) => ({ ...item, read: true })) : current,
    );
    void notificationAdapter.markAllRead();
  }

  return {
    items: items ?? [],
    loading: items === null,
    unreadCount,
    markRead,
    markAllRead,
  };
}
