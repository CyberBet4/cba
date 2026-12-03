/**
 * Notification domain types. These are transport-agnostic so the mock adapter
 * can be replaced by the real CBA notification service later.
 */

export type NotificationCategory = "system" | "access" | "profile" | "security";

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  read: boolean;
  category: NotificationCategory;
}
