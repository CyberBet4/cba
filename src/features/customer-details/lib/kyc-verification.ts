import type {
  KycLookupRecord,
  KycVerificationRecord,
  VerificationType,
} from "@/features/customer-details/types";

export interface VerificationLookupSimulation {
  outcome: "success" | "failure";
  failureReason?: string;
}

export const VERIFICATION_LOOKUP_FAILURE = {
  notFound: "Identifier not found.",
  mismatch: "Details do not match.",
  providerUnavailable: "Verification provider unavailable.",
  limitReached: "Verification attempt limit reached.",
} as const;

/**
 * Prototype-only deterministic verification simulation. No BVN/NIN provider or
 * production service is contacted.
 *
 * Testable scenarios (based on the final 3 digits of a valid 11-digit input):
 * - 999 → Identifier not found
 * - 888 → Details do not match
 * - 000 → Verification provider unavailable
 * - anything else → successful verification
 */
export function deterministicVerificationOutcome(
  identifier: string,
): VerificationLookupSimulation {
  const suffix = identifier.slice(-3);
  if (suffix === "999") {
    return {
      outcome: "failure",
      failureReason: VERIFICATION_LOOKUP_FAILURE.notFound,
    };
  }
  if (suffix === "888") {
    return {
      outcome: "failure",
      failureReason: VERIFICATION_LOOKUP_FAILURE.mismatch,
    };
  }
  if (suffix === "000") {
    return {
      outcome: "failure",
      failureReason: VERIFICATION_LOOKUP_FAILURE.providerUnavailable,
    };
  }
  return { outcome: "success" };
}

export function normalizeVerificationInput(raw: string) {
  return raw.replace(/[\s-]/g, "").trim();
}

export function validateVerificationIdentifier(
  type: VerificationType,
  raw: string,
): { normalized?: string; error?: string } {
  const normalized = normalizeVerificationInput(raw);
  if (!/^\d{11}$/.test(normalized)) {
    return { error: `Enter a valid 11-digit ${type} number.` };
  }
  return { normalized };
}

export function maskVerificationIdentifier(identifier: string) {
  if (identifier.length <= 6) return identifier;
  return `${identifier.slice(0, 3)}••••••${identifier.slice(-3)}`;
}

/** Deterministic internal key for the underlying identifier's reset policy. */
export function identifierKeyFor(
  type: VerificationType,
  identifier: string,
) {
  return `${type.toLowerCase()}_id_${identifier}`;
}

export async function simulateVerificationLookup({
  type,
  identifier,
  delayMs = 650,
}: {
  type: VerificationType;
  identifier: string;
  delayMs?: number;
}): Promise<VerificationLookupSimulation & { type: VerificationType; requestedAt: string }> {
  void type;
  const requestedAt = new Date().toISOString();
  await new Promise<void>((resolve) => {
    window.setTimeout(resolve, delayMs);
  });
  return {
    type,
    requestedAt,
    ...deterministicVerificationOutcome(identifier),
  };
}


export interface KycLookupResult {
  outcome: "success" | "failure" | "blocked";
  failureReason?: string;
  verification: KycVerificationRecord;
  lookupRecord?: KycLookupRecord;
  lookupAt?: string;
  attemptsRemaining: number;
  identifierChanged: boolean;
  /** True when an existing identifier record was left unchanged after a failure. */
  existingIdentifierPreserved: boolean;
}
