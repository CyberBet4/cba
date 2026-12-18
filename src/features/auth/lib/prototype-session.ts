import type { AuthSession, AuthUser } from "@/features/auth/types";

/**
 * Browser storage for the prototype session. This is presentation state only:
 * it provides no authorization and can be edited by the user. The real CBA
 * integration must use secure, server-issued session cookies.
 */

const SESSION_KEY = "cba.prototype.session.v1";
const SESSION_CHANGE_EVENT = "cba:prototype-session-change";

function isAuthSession(value: unknown): value is AuthSession {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<AuthSession>;
  return (
    typeof candidate.token === "string" &&
    typeof candidate.expiresAt === "string" &&
    typeof candidate.user?.email === "string" &&
    typeof candidate.user?.displayName === "string"
  );
}

function parseSession(raw: string): AuthSession | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isAuthSession(parsed)) return null;
    if (isExpired(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function isExpired(session: AuthSession | null): boolean {
  return (
    session !== null &&
    new Date(session.expiresAt).getTime() <= Date.now()
  );
}

let cachedRaw: string | null | undefined;
let cachedSession: AuthSession | null = null;

/**
 * Stable snapshot for useSyncExternalStore. Returns the same object until the
 * underlying storage value changes.
 */
export function getPrototypeSessionSnapshot(): AuthSession | null {
  if (typeof window === "undefined") return null;

  let raw: string | null = null;
  try {
    raw =
      window.sessionStorage.getItem(SESSION_KEY) ??
      window.localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }

  if (raw === cachedRaw) {
    return isExpired(cachedSession) ? null : cachedSession;
  }

  cachedRaw = raw;
  cachedSession = raw ? parseSession(raw) : null;
  return cachedSession;
}

export function getServerPrototypeSessionSnapshot(): AuthSession | null {
  return null;
}

export function subscribeToPrototypeSession(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(SESSION_CHANGE_EVENT, onStoreChange);

  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(SESSION_CHANGE_EVENT, onStoreChange);
  };
}

function notifySessionChange() {
  window.dispatchEvent(new Event(SESSION_CHANGE_EVENT));
}

export function savePrototypeSession(session: AuthSession, remember: boolean) {
  if (typeof window === "undefined") return;

  const primary = remember ? window.localStorage : window.sessionStorage;
  const secondary = remember ? window.sessionStorage : window.localStorage;

  try {
    primary.setItem(SESSION_KEY, JSON.stringify(session));
    secondary.removeItem(SESSION_KEY);
    notifySessionChange();
  } catch {
    // Storage can be unavailable (private mode, quota). The auth flow still
    // completes; the application shell guard will redirect in that case.
  }
}

export function readPrototypeSession(): AuthSession | null {
  return getPrototypeSessionSnapshot();
}

export interface PrototypeRolePreset {
  id: string;
  label: string;
  user: AuthUser;
}

/**
 * Prototype-only role presets for demonstrating role-based permissions. These
 * are presentation fixtures, not an authentication or authorization system.
 */
export const PROTOTYPE_ROLE_PRESETS: PrototypeRolePreset[] = [
  {
    id: "banking-operations",
    label: "Demo Operator",
    user: {
      id: "usr_mock_operations_01",
      email: "operations@payrep.ng",
      displayName: "Demo Operator",
      role: "Banking Operations",
    },
  },
  {
    id: "system-administrator",
    label: "System Administrator",
    user: {
      id: "usr_mock_system_admin_01",
      email: "system.admin@payrep.ng",
      displayName: "System Administrator",
      role: "System Administrator",
    },
  },
];

export function switchPrototypeRole(presetId: string) {
  if (typeof window === "undefined") return;
  const session = getPrototypeSessionSnapshot();
  if (!session) return;
  const preset = PROTOTYPE_ROLE_PRESETS.find((entry) => entry.id === presetId);
  if (!preset) return;
  const updated: AuthSession = {
    ...session,
    user: { ...preset.user },
  };
  savePrototypeSession(updated, false);
}

export function clearPrototypeSession() {
  if (typeof window === "undefined") return;

  try {
    window.sessionStorage.removeItem(SESSION_KEY);
    window.localStorage.removeItem(SESSION_KEY);
    notifySessionChange();
  } catch {
    // Nothing else to clean up.
  }
}
