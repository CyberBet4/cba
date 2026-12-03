"use client";

import { useSyncExternalStore } from "react";

import {
  getPrototypeSessionSnapshot,
  getServerPrototypeSessionSnapshot,
  subscribeToPrototypeSession,
} from "@/features/auth/lib/prototype-session";
import type { AuthSession } from "@/features/auth/types";

/** Subscribes to the prototype session so sign-out updates immediately. */
export function usePrototypeSession(): AuthSession | null {
  return useSyncExternalStore(
    subscribeToPrototypeSession,
    getPrototypeSessionSnapshot,
    getServerPrototypeSessionSnapshot,
  );
}
