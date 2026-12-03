"use client";

import { useSyncExternalStore } from "react";

import {
  getPendingTwoFactorSnapshot,
  type PendingTwoFactor,
} from "@/features/auth/lib/pending-two-factor";

const subscribe = () => () => {};
const getServerSnapshot = () => null;

/**
 * Reads the pending TOTP challenge after hydration. The challenge is written
 * by sign-in immediately before navigating to the verification view.
 */
export function usePendingTwoFactor(): PendingTwoFactor | null {
  return useSyncExternalStore(
    subscribe,
    getPendingTwoFactorSnapshot,
    getServerSnapshot,
  );
}
