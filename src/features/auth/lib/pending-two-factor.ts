import type { TwoFactorChallenge } from "@/features/auth/types";

/**
 * First-factor success is held in session storage until the TOTP challenge is
 * completed. This is prototype state only and never represents a session.
 */

const PENDING_KEY = "cba.prototype.two-factor.v1";

export interface PendingTwoFactor {
  challenge: TwoFactorChallenge;
  remember: boolean;
}

function isPendingTwoFactor(value: unknown): value is PendingTwoFactor {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<PendingTwoFactor>;

  return (
    typeof candidate.remember === "boolean" &&
    typeof candidate.challenge?.id === "string" &&
    typeof candidate.challenge?.expiresAt === "string" &&
    typeof candidate.challenge?.maskedEmail === "string"
  );
}

function parsePending(raw: string): PendingTwoFactor | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isPendingTwoFactor(parsed)) return null;
    if (new Date(parsed.challenge.expiresAt).getTime() <= Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

let cachedRaw: string | null | undefined;
let cachedPending: PendingTwoFactor | null = null;

/**
 * Stable snapshot for useSyncExternalStore. React requires getSnapshot to
 * return the same reference until the underlying storage changes.
 */
export function getPendingTwoFactorSnapshot(): PendingTwoFactor | null {
  if (typeof window === "undefined") return null;

  let raw: string | null = null;
  try {
    raw = window.sessionStorage.getItem(PENDING_KEY);
  } catch {
    return null;
  }

  if (raw === cachedRaw) {
    if (
      cachedPending &&
      new Date(cachedPending.challenge.expiresAt).getTime() <= Date.now()
    ) {
      return null;
    }
    return cachedPending;
  }

  cachedRaw = raw;
  cachedPending = raw ? parsePending(raw) : null;

  if (raw && !cachedPending) {
    try {
      window.sessionStorage.removeItem(PENDING_KEY);
    } catch {
      // Nothing else to clean up.
    }
  }

  return cachedPending;
}

export function savePendingTwoFactor(pending: PendingTwoFactor) {
  if (typeof window === "undefined") return;

  try {
    window.sessionStorage.setItem(PENDING_KEY, JSON.stringify(pending));
  } catch {
    // Navigation still proceeds; verification will redirect back if missing.
  }
}

export function readPendingTwoFactor(): PendingTwoFactor | null {
  return getPendingTwoFactorSnapshot();
}

export function clearPendingTwoFactor() {
  if (typeof window === "undefined") return;

  try {
    window.sessionStorage.removeItem(PENDING_KEY);
  } catch {
    // Nothing else to clear.
  }
}
