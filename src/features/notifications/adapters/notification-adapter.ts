import type { NotificationItem } from "@/features/notifications/types";

/**
 * Boundary between the notification UI and transport. A real adapter connects
 * to the confirmed CBA notification service without changing the panel.
 */
export interface NotificationAdapter {
  list(): Promise<NotificationItem[]>;
  markRead(id: string): Promise<void>;
  markAllRead(): Promise<void>;
}
