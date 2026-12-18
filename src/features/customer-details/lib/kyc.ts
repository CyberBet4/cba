import type {
  KycResetRecord,
  VerificationType,
} from "@/features/customer-details/types";

export const KYC_RESET_WINDOW_HOURS = 24;
export const KYC_MAX_NORMAL_RESETS = 2;
export const VIEW_VERIFICATION_MANAGEMENT_PERMISSION =
  "View Verification Management";
export const PERFORM_ADMINISTRATIVE_RESET_PERMISSION =
  "Perform Administrative Reset";
export const RESET_VERIFICATION_LIMIT_PERMISSION = "Reset Verification Limit";
export const UPDATE_VERIFICATION_INFORMATION_PERMISSION =
  "Update Verification Information";
export const PERFORM_VERIFICATION_LOOKUP_PERMISSION =
  "Perform Verification Lookup";

export const ADMINISTRATOR_ACCOUNTS: Record<string, string> = {
  "Demo Operator": "ADM-1001",
  "Triumph Anazia": "ADM-1002",
  "Amina Bello": "SYS-0001",
  "System Administrator": "ADM-2000",
};

/** Administrators a System Administrator can reset a BVN on behalf of. */
export const BENEFICIARY_ADMINISTRATORS = [
  "Demo Operator",
  "Triumph Anazia",
  "Amina Bello",
] as const;

/** Mock role → permission map for the prototype. */
export const MOCK_ROLE_PERMISSIONS: Record<string, string[]> = {
  "Banking Operations": [
    RESET_VERIFICATION_LIMIT_PERMISSION,
    UPDATE_VERIFICATION_INFORMATION_PERMISSION,
    PERFORM_VERIFICATION_LOOKUP_PERMISSION,
    "Subscribe Customer",
    "Manage Savings Controls",
  ],
  "System Administrator": [
    VIEW_VERIFICATION_MANAGEMENT_PERMISSION,
    PERFORM_ADMINISTRATIVE_RESET_PERMISSION,
    UPDATE_VERIFICATION_INFORMATION_PERMISSION,
    PERFORM_VERIFICATION_LOOKUP_PERMISSION,
    "Subscribe Customer",
    "Manage Savings Controls",
  ],
  "Compliance Officer": ["View Customer Details", "View KYC"],
  "Support Officer": ["View Customer Details"],
};

export function administratorAccountId(name: string) {
  return ADMINISTRATOR_ACCOUNTS[name] ?? "ADM-2000";
}

export function hasPermission(role: string | undefined, permission: string) {
  const effectiveRole = role?.trim() || "Banking Operations";
  return MOCK_ROLE_PERMISSIONS[effectiveRole]?.includes(permission) ?? false;
}

export function hasResetVerificationLimitPermission(role?: string) {
  return hasPermission(role, RESET_VERIFICATION_LIMIT_PERMISSION);
}

export function hasViewVerificationManagementPermission(role?: string) {
  return hasPermission(role, VIEW_VERIFICATION_MANAGEMENT_PERMISSION);
}

export function hasPerformAdministrativeResetPermission(role?: string) {
  return hasPermission(role, PERFORM_ADMINISTRATIVE_RESET_PERMISSION);
}

export function hasUpdateVerificationInformationPermission(role?: string) {
  return hasPermission(role, UPDATE_VERIFICATION_INFORMATION_PERMISSION);
}

export function hasPerformVerificationLookupPermission(role?: string) {
  return hasPermission(role, PERFORM_VERIFICATION_LOOKUP_PERMISSION);
}

export interface KycPolicySnapshot {
  windowHours: number;
  maxNormalResets: number;
  totalSuccessfulResets: number;
  administrativeResetsTotal: number;
  administrativeResetsLast24h: number;
  resetsLast24h: number;
  normalResetsLast24h: number;
  normalResetsRemaining: number;
  normalLimitReached: boolean;
  nextNormalAllowanceAt?: string;
  lastReset?: KycResetRecord;
  canNormalReset: boolean;
  canReset: boolean;
}

/**
 * Rolling-window policy calculation for a BVN/NIN identifier. All reset
 * records for the underlying identifier are shared across customer records.
 * Administrative resets are counted separately and do not consume the normal
 * 2-per-rolling-24h allowance.
 */
export function getKycPolicySnapshot({
  resets,
  now = new Date(),
}: {
  resets: KycResetRecord[];
  now?: Date;
}): KycPolicySnapshot {
  const cutoff = now.getTime() - KYC_RESET_WINDOW_HOURS * 3_600_000;
  const sortedResets = [...resets].sort(
    (left, right) =>
      new Date(right.resetAt).getTime() - new Date(left.resetAt).getTime(),
  );
  const resetsInWindow = sortedResets.filter(
    (record) => new Date(record.resetAt).getTime() > cutoff,
  );
  const administrativeResets = sortedResets.filter(
    (record) => record.resetType === "administrative",
  );
  const administrativeResetsLast24h = resetsInWindow.filter(
    (record) => record.resetType === "administrative",
  ).length;
  const normalInWindow = resetsInWindow
    .filter((record) => record.resetType === "normal")
    .sort(
      (left, right) =>
        new Date(left.resetAt).getTime() - new Date(right.resetAt).getTime(),
    );
  const nextNormalAllowanceAt =
    normalInWindow.length >= KYC_MAX_NORMAL_RESETS
      ? new Date(
          new Date(normalInWindow[0].resetAt).getTime() +
            KYC_RESET_WINDOW_HOURS * 3_600_000,
        ).toISOString()
      : undefined;
  const normalResetsRemaining = Math.max(
    0,
    KYC_MAX_NORMAL_RESETS - normalInWindow.length,
  );
  const canNormalReset = normalInWindow.length < KYC_MAX_NORMAL_RESETS;

  return {
    windowHours: KYC_RESET_WINDOW_HOURS,
    maxNormalResets: KYC_MAX_NORMAL_RESETS,
    totalSuccessfulResets: resets.length,
    administrativeResetsTotal: administrativeResets.length,
    administrativeResetsLast24h,
    resetsLast24h: resetsInWindow.length,
    normalResetsLast24h: normalInWindow.length,
    normalResetsRemaining,
    normalLimitReached: !canNormalReset,
    nextNormalAllowanceAt,
    lastReset: sortedResets[0],
    canNormalReset,
    canReset: canNormalReset,
  };
}

export function countAdministrativeResetsLast24Hours(
  resets: KycResetRecord[],
  now = new Date(),
) {
  const cutoff = now.getTime() - KYC_RESET_WINDOW_HOURS * 3_600_000;
  return resets.filter(
    (record) =>
      record.resetType === "administrative" &&
      new Date(record.resetAt).getTime() > cutoff,
  ).length;
}

export function resetLimitReachedMessage(type: VerificationType) {
  return `This ${type} has reached its maximum of ${KYC_MAX_NORMAL_RESETS} resets within ${KYC_RESET_WINDOW_HOURS} hours. Contact a System Administrator.`;
}

export function kycVerificationStatusLabel(status: string) {
  if (status === "verified") return "Verified";
  if (status === "pending") return "Pending";
  if (status === "failed") return "Failed";
  return "Unverified";
}

export function kycVerificationStatusTone(
  status: string,
): "success" | "warning" | "destructive" | "muted" {
  if (status === "verified") return "success";
  if (status === "pending") return "warning";
  if (status === "failed") return "destructive";
  return "muted";
}
