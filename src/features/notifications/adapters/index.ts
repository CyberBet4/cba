import type { NotificationAdapter } from "@/features/notifications/adapters/notification-adapter";

/**
 * INTEGRATION POINT
 * -----------------
 * Replace this binding with the real CBA notification service adapter after the
 * API contract is confirmed. The bell and panel depend only on the interface.
 */
import { mockNotificationAdapter } from "@/features/notifications/adapters/mock-notification-adapter";

export const notificationAdapter: NotificationAdapter = mockNotificationAdapter;
