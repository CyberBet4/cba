import type { NotificationAdapter } from "@/features/notifications/adapters/notification-adapter";
import type { NotificationItem } from "@/features/notifications/types";

/**
 * ---------------------------------------------------------------------------
 * PROTOTYPE NOTIFICATIONS — NOT CONNECTED TO CBA SERVICES
 * ---------------------------------------------------------------------------
 * These are meta/prototype messages only. No banking event, customer activity,
 * delivery channel, preference or notification endpoint is simulated.
 * ---------------------------------------------------------------------------
 */

const READ_IDS_KEY = "cba.prototype.notifications.read.v1";

const MOCK_NOTIFICATIONS: Array<Omit<NotificationItem, "read">> = [
  {
    id: "shell-ready",
    title: "CBA workspace ready",
    description:
      "The initial application shell is available for review. Module content is still pending QA.",
    timestamp: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
    category: "system",
  },
  {
    id: "profile-values",
    title: "Staff profile uses prototype data",
    description:
      "Profile completion and ticket counts are placeholders until their calculations are confirmed.",
    timestamp: new Date(Date.now() - 95 * 60 * 1000).toISOString(),
    category: "profile",
  },
  {
    id: "module-access",
    title: "Module access pending QA",
    description:
      "Customer Management and Transaction Reports access will be confirmed during the QA walkthrough.",
    timestamp: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
    category: "access",
  },
  {
    id: "authenticator-simulated",
    title: "Authenticator verification is simulated",
    description:
      "This prototype does not connect to Google Authenticator or the CBA backend.",
    timestamp: new Date(Date.now() - 30 * 60 * 60 * 1000).toISOString(),
    category: "security",
  },
];

const DEFAULT_READ_IDS = new Set(["module-access", "authenticator-simulated"]);

function readStoredIds(): Set<string> {
  if (typeof window === "undefined") return new Set(DEFAULT_READ_IDS);

  try {
    const raw = window.localStorage.getItem(READ_IDS_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    const stored = Array.isArray(parsed)
      ? parsed.filter((value): value is string => typeof value === "string")
      : [];
    return new Set([...DEFAULT_READ_IDS, ...stored]);
  } catch {
    return new Set(DEFAULT_READ_IDS);
  }
}

function writeStoredIds(ids: Set<string>) {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(READ_IDS_KEY, JSON.stringify([...ids]));
  } catch {
    // Prototype persistence is best-effort only.
  }
}

const mockNotificationAdapter: NotificationAdapter = {
  async list() {
    const readIds = readStoredIds();
    return MOCK_NOTIFICATIONS.map((notification) => ({
      ...notification,
      read: readIds.has(notification.id),
    }));
  },

  async markRead(id) {
    const ids = readStoredIds();
    ids.add(id);
    writeStoredIds(ids);
  },

  async markAllRead() {
    const ids = readStoredIds();
    for (const notification of MOCK_NOTIFICATIONS) {
      ids.add(notification.id);
    }
    writeStoredIds(ids);
  },
};

export { mockNotificationAdapter };
