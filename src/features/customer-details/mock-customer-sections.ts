import type {
  ActivityLogEntry,
  AddressRecord,
  Customer,
  CustomerManagementData,
  KycExceptionApproval,
  KycLookupRecord,
  KycResetRecord,
  KycVerificationRecord,
  NotificationChannel,
  NotificationPreference,
} from "@/features/customer-details/types";
import { CUSTOMERS } from "@/features/customer-details/mock-data";
import {
  administratorAccountId,
  getKycPolicySnapshot,
  resetLimitReachedMessage,
} from "@/features/customer-details/lib/kyc";

/**
 * ILLUSTRATIVE KYC + CUSTOMER MANAGEMENT MOCK DATA
 * ------------------------------------------------
 * Reset policy state is shared by underlying BVN identifier and persisted in
 * sessionStorage for the prototype so two customer records referencing the
 * same BVN observe the same reset history/count. No backend exists.
 */

const REGISTRY_STORAGE_KEY = "cba.prototype.kyc.registry.v1";

export const SHARED_BVN_IDENTIFIER_KEY = "bvn_shared_222901";
export const SHARED_BVN_MASKED = "222••••••901";
const NIN_1001_KEY = "nin_1001_556217";

interface KycRegistry {
  resets: KycResetRecord[];
  exceptions: KycExceptionApproval[];
}

let memoryRegistry: KycRegistry | null = null;

function hoursAgoIso(hours: number, base = Date.now()) {
  return new Date(base - hours * 3_600_000).toISOString();
}

function createSeedRegistry(): KycRegistry {
  const now = Date.now();
  const resets: KycResetRecord[] = [
    {
      id: "kyc_rst_seed_1",
      reference: "RST-BVN-2026-0018",
      verificationType: "BVN",
      identifierKey: SHARED_BVN_IDENTIFIER_KEY,
      previousAttempts: 3,
      newAttempts: 0,
      reason:
        "Customer could not complete BVN verification after repeated network timeouts.",
      resetBy: "Triumph Anazia",
      resetByAccountId: "ADM-1002",
      resetAt: hoursAgoIso(72, now),
      resetType: "normal",
    },
    {
      id: "kyc_rst_seed_2",
      reference: "RST-NIN-2026-0021",
      verificationType: "NIN",
      identifierKey: NIN_1001_KEY,
      previousAttempts: 2,
      newAttempts: 0,
      reason: "Customer could not finish NIN lookup before the service deadline.",
      resetBy: "Demo Operator",
      resetByAccountId: "ADM-1001",
      resetAt: hoursAgoIso(5, now),
      resetType: "normal",
    },
    {
      id: "kyc_rst_seed_3",
      reference: "RST-NIN-2026-0022",
      verificationType: "NIN",
      identifierKey: NIN_1001_KEY,
      previousAttempts: 3,
      newAttempts: 0,
      reason: "Repeated NIN lookup failures during identity provider downtime.",
      resetBy: "Triumph Anazia",
      resetByAccountId: "ADM-1002",
      resetAt: hoursAgoIso(1, now),
      resetType: "normal",
    },
  ];
  const exceptions: KycExceptionApproval[] = [
    {
      reference: "EXC-BVN-2026-041",
      verificationType: "BVN",
      identifierKey: SHARED_BVN_IDENTIFIER_KEY,
      approvedBy: "Amina Bello",
      approvedByAccountId: "SYS-0001",
      approvedAt: hoursAgoIso(26, now),
      note: "System Administrator approval for one additional BVN reset after branch visit.",
      status: "approved",
    },
  ];
  return { resets, exceptions };
}

function persistRegistry(registry: KycRegistry) {
  memoryRegistry = registry;
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      REGISTRY_STORAGE_KEY,
      JSON.stringify(registry),
    );
  } catch {
    // Session storage is best-effort for the prototype.
  }
}

function loadRegistry(): KycRegistry {
  if (memoryRegistry) return memoryRegistry;
  if (typeof window !== "undefined") {
    try {
      const raw = window.sessionStorage.getItem(REGISTRY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as KycRegistry;
        if (
          parsed &&
          Array.isArray(parsed.resets) &&
          Array.isArray(parsed.exceptions)
        ) {
          memoryRegistry = parsed;
          return parsed;
        }
      }
    } catch {
      // Fall through to fresh seed data.
    }
  }
  const seed = createSeedRegistry();
  persistRegistry(seed);
  return seed;
}

export function getKycResets(identifierKey: string) {
  if (!identifierKey) return [];
  return loadRegistry().resets.filter(
    (record) => record.identifierKey === identifierKey,
  );
}

export function getKycExceptionApprovals(identifierKey: string) {
  if (!identifierKey) return [];
  return loadRegistry().exceptions.filter(
    (exception) => exception.identifierKey === identifierKey,
  );
}

export function appendKycReset(record: KycResetRecord) {
  const registry = loadRegistry();
  registry.resets.push(record);
  persistRegistry(registry);
}

export function consumeKycException({
  identifierKey,
  reference,
  resetReference,
  consumedBy,
  consumedAt,
}: {
  identifierKey: string;
  reference: string;
  resetReference: string;
  consumedBy: string;
  consumedAt: string;
}) {
  const registry = loadRegistry();
  registry.exceptions = registry.exceptions.map((exception) =>
    exception.identifierKey === identifierKey &&
    exception.reference === reference &&
    exception.status === "approved"
      ? {
          ...exception,
          status: "consumed",
          consumedAt,
          consumedBy,
          consumedByResetReference: resetReference,
        }
      : exception,
  );
  persistRegistry(registry);
}

function lookup(
  id: string,
  verificationType: "BVN" | "NIN",
  administratorName: string,
  lookupAt: string,
  attemptNumber: number,
  outcome: "successful" | "failed",
): KycLookupRecord {
  return {
    id,
    verificationType,
    administratorName,
    administratorAccountId: administratorAccountId(administratorName),
    lookupAt,
    attemptNumber,
    outcome,
  };
}

export function createKycVerifications(customer: Customer): KycVerificationRecord[] {
  if (customer.id === "cus_1001") {
    return [
      {
        type: "BVN",
        maskedIdentifier: SHARED_BVN_MASKED,
        identifier: "22200000901",
        identifierKey: SHARED_BVN_IDENTIFIER_KEY,
        status: "verified",
        attemptsUsed: 2,
        maxAttempts: 3,
        lookupHistory: [
          lookup(
            "kyc_lkp_1001_bvn_1",
            "BVN",
            "Triumph Anazia",
            "2026-12-15T09:12:00+01:00",
            1,
            "successful",
          ),
          lookup(
            "kyc_lkp_1001_bvn_2",
            "BVN",
            "Demo Operator",
            "2026-12-17T11:40:00+01:00",
            2,
            "failed",
          ),
        ],
      },
      {
        type: "NIN",
        maskedIdentifier: "556••••••217",
        identifier: "55600000217",
        identifierKey: NIN_1001_KEY,
        status: "verified",
        attemptsUsed: 3,
        maxAttempts: 3,
        lookupHistory: [
          lookup(
            "kyc_lkp_1001_nin_1",
            "NIN",
            "Demo Operator",
            "2026-12-10T10:05:00+01:00",
            1,
            "successful",
          ),
          lookup(
            "kyc_lkp_1001_nin_2",
            "NIN",
            "Triumph Anazia",
            "2026-12-14T15:22:00+01:00",
            2,
            "successful",
          ),
          lookup(
            "kyc_lkp_1001_nin_3",
            "NIN",
            "Demo Operator",
            "2026-12-18T08:15:00+01:00",
            3,
            "failed",
          ),
        ],
      },
    ];
  }

  if (customer.id === "cus_1002") {
    return [
      {
        type: "BVN",
        maskedIdentifier: SHARED_BVN_MASKED,
        identifier: "22200000901",
        identifierKey: SHARED_BVN_IDENTIFIER_KEY,
        status: "verified",
        attemptsUsed: 1,
        maxAttempts: 3,
        lookupHistory: [
          lookup(
            "kyc_lkp_1002_bvn_1",
            "BVN",
            "Demo Operator",
            "2026-12-16T09:30:00+01:00",
            1,
            "successful",
          ),
        ],
      },
      {
        type: "NIN",
        maskedIdentifier: "789••••••102",
        identifier: "78900000102",
        identifierKey: "nin_1002_789102",
        status: "unverified",
        attemptsUsed: 0,
        maxAttempts: 3,
        lookupHistory: [],
      },
    ];
  }

  const last3 = customer.accountNumber.slice(-3);
  const customerDigits = customer.id.replace(/\D/g, "");
  if (customer.id === "cus_1004") {
    return [
      {
        type: "BVN",
        maskedIdentifier: "",
        identifierKey: "",
        identifierMissing: true,
        status: "unverified",
        attemptsUsed: 0,
        maxAttempts: 3,
        lookupHistory: [],
      },
      {
        type: "NIN",
        maskedIdentifier: "",
        identifierKey: "",
        identifierMissing: true,
        status: "unverified",
        attemptsUsed: 0,
        maxAttempts: 3,
        lookupHistory: [],
      },
    ];
  }
  const middle = customerDigits.padStart(5, "0").slice(-5);
  const bvnIdentifier = `222${middle}${last3}`;
  const ninIdentifier = `556${middle}${last3}`;
  const bvnAttempts = customer.id === "cus_1010" ? 0 : 1;
  return [
    {
      type: "BVN",
      maskedIdentifier: `222••••••${last3}`,
      identifier: bvnIdentifier,
      identifierKey: `bvn_${customerDigits}_${last3}`,
      status: bvnAttempts === 0 ? "pending" : "verified",
      attemptsUsed: bvnAttempts,
      maxAttempts: 3,
      lookupHistory:
        bvnAttempts === 0
          ? []
          : [
              lookup(
                `kyc_lkp_${customerDigits}_bvn_1`,
                "BVN",
                "Demo Operator",
                "2026-12-16T12:00:00+01:00",
                1,
                "successful",
              ),
            ],
    },
    {
      type: "NIN",
      maskedIdentifier: `556••••••${last3}`,
      identifier: ninIdentifier,
      identifierKey: `nin_${customerDigits}_${last3}`,
      status: "pending",
      attemptsUsed: 0,
      maxAttempts: 3,
      lookupHistory: [],
    },
  ];
}

export function createKycSeedActivity(
  customer: Customer,
  verifications: KycVerificationRecord[],
): ActivityLogEntry[] {
  const entries: ActivityLogEntry[] = [];
  let index = 0;
  const add = (
    entry: Omit<ActivityLogEntry, "id" | "customerId" | "administrator"> & {
      administrator?: string;
    },
  ) => {
    entries.push({
      id: `act_kyc_seed_${customer.id}_${index++}`,
      customerId: customer.id,
      administrator: entry.administrator ?? "Demo Operator",
      ...entry,
    });
  };

  for (const verification of verifications) {
    if (verification.identifierMissing || !verification.maskedIdentifier) {
      continue;
    }
    for (const lookup of verification.lookupHistory) {
      add({
        administrator: lookup.administratorName,
        action:
          lookup.outcome === "successful"
            ? "Verification lookup performed"
            : "Verification lookup failed",
        outcome: lookup.outcome === "successful" ? "success" : "failed",
        at: lookup.lookupAt,
        verificationType: verification.type,
        verificationReference: `${verification.type} ${verification.maskedIdentifier}`,
        previousValue: `Attempt ${lookup.attemptNumber}`,
        newValue: `Attempt ${lookup.attemptNumber} · ${lookup.outcome}`,
        note: `${verification.type} lookup by ${lookup.administratorName} (${lookup.administratorAccountId}).`,
      });
    }

    const resets = getKycResets(verification.identifierKey);
    for (const reset of resets) {
      add({
        administrator: reset.resetBy,
        action: "Verification limit reset",
        outcome: "success",
        at: reset.resetAt,
        verificationType: verification.type,
        verificationReference: `${verification.type} ${verification.maskedIdentifier}`,
        previousValue: `${reset.previousAttempts} attempts used`,
        newValue: `${reset.newAttempts} attempts used`,
        reason: reset.reason,
        note: `${reset.resetType === "exception-authorised" ? "Exception-authorised reset" : "Normal reset"} ${reset.reference}${
          reset.exceptionReference
            ? ` · Exception approval ${reset.exceptionReference}`
            : ""
        }.`,
      });
    }

    const snapshot = getKycPolicySnapshot({
      resets,
      approvals: getKycExceptionApprovals(verification.identifierKey),
    });
    if (snapshot.normalLimitReached) {
      const latest = snapshot.lastReset;
      add({
        administrator: "Demo Operator",
        action: "Reset limit reached",
        outcome: "failed",
        at: latest
          ? new Date(
              new Date(latest.resetAt).getTime() + 60_000,
            ).toISOString()
          : new Date().toISOString(),
        verificationType: verification.type,
        verificationReference: `${verification.type} ${verification.maskedIdentifier}`,
        previousValue: `${verification.attemptsUsed} attempts used`,
        newValue: "Reset blocked",
        reason: resetLimitReachedMessage(verification.type),
        note: snapshot.approvedException
          ? `System Administrator exception ${snapshot.approvedException.reference} is available for one additional reset.`
          : "System Administrator approval is required for an additional reset.",
      });
    }
  }

  return entries;
}

// ---------------------------------------------------------------------------
// Other customer management sections
// ---------------------------------------------------------------------------

const CITIES = [
  { city: "Lagos", state: "Lagos", line1: "14 Adeola Odeku Street", line2: "Victoria Island" },
  { city: "Lagos", state: "Lagos", line1: "22 Adeniyi Jones Avenue", line2: "Ikeja" },
  { city: "Abuja", state: "FCT", line1: "7 Gimbiya Street", line2: "Area 11" },
  { city: "Ibadan", state: "Oyo", line1: "18 Awolowo Avenue", line2: "Bodija" },
  { city: "Port Harcourt", state: "Rivers", line1: "5 Olu Obasanjo Road", line2: "GRA Phase 2" },
  { city: "Lagos", state: "Lagos", line1: "31 Awolowo Road", line2: "Ikoyi" },
];

const NOTIFICATION_CHANNELS: NotificationChannel[] = [
  "Email",
  "SMS",
  "Push",
  "In-app",
];

export function buildCustomerManagementData(
  customer: Customer,
): CustomerManagementData {
  const index = Math.max(
    0,
    CUSTOMERS.findIndex((entry) => entry.id === customer.id),
  );
  const digits = customer.id.replace(/\D/g, "");
  const suffix = customer.accountNumber.slice(-4);
  const city = CITIES[index % CITIES.length];
  const isBusiness = customer.accountType === "Business";
  const kyc = createKycVerifications(customer);
  const createdYear = customer.registeredAt.slice(0, 4);

  const documents: CustomerManagementData["documents"] = [
    {
      id: `doc_${digits}_id`,
      name: `${isBusiness ? "Authorised Signatory ID" : "National Identity Card"}`,
      documentType: "Identity",
      reference: `DOC-${suffix}-ID`,
      uploadedAt: `${createdYear}-04-12T10:15:00+01:00`,
      expiryDate: "2031-04-11",
      status: "verified",
      verifiedBy: "Demo Operator",
    },
    {
      id: `doc_${digits}_bvn`,
      name: "Bank Verification Record",
      documentType: "Identity",
      reference: `DOC-${suffix}-BVN`,
      uploadedAt: `${createdYear}-04-12T10:20:00+01:00`,
      status: "verified",
      verifiedBy: "Triumph Anazia",
    },
    {
      id: `doc_${digits}_address`,
      name: "Proof of Address",
      documentType: "Address",
      reference: `DOC-${suffix}-POA`,
      uploadedAt: "2026-11-23T09:05:00+01:00",
      expiryDate: "2027-05-22",
      status: index % 4 === 0 ? "pending" : "verified",
      verifiedBy: index % 4 === 0 ? undefined : "Demo Operator",
      note:
        index % 4 === 0
          ? "Awaiting manual verification against the customer's current address."
          : undefined,
    },
    {
      id: `doc_${digits}_photo`,
      name: "Passport Photograph",
      documentType: "Photo",
      reference: `DOC-${suffix}-PHT`,
      uploadedAt: `${createdYear}-04-12T10:25:00+01:00`,
      status: "verified",
      verifiedBy: "Demo Operator",
    },
    isBusiness
      ? {
          id: `doc_${digits}_cac`,
          name: "CAC Certificate",
          documentType: "Business Registration",
          reference: `DOC-${suffix}-CAC`,
          uploadedAt: `${createdYear}-04-15T14:30:00+01:00`,
          expiryDate: index % 5 === 0 ? "2026-06-30" : "2029-12-31",
          status: index % 5 === 0 ? "expired" : "verified",
          verifiedBy: "Triumph Anazia",
        }
      : {
          id: `doc_${digits}_signature`,
          name: "Signature Card",
          documentType: "Mandate",
          reference: `DOC-${suffix}-SIG`,
          uploadedAt: `${createdYear}-04-12T10:30:00+01:00`,
          status: "verified",
          verifiedBy: "Triumph Anazia",
        },
  ];

  const security: CustomerManagementData["security"] = {
    securityStatus: index % 7 === 0 ? "attention-required" : "protected",
    twoFactorEnabled: true,
    transactionPinSet: true,
    biometricLoginEnabled: index % 3 !== 0,
    lastPasswordChangeAt: "2026-10-08T11:22:00+01:00",
    lastLoginAt: "2026-12-18T08:42:00+01:00",
    failedLoginAttemptsLast30Days: index % 4,
    activeSessions: 1 + (index % 2),
    activity: [
      {
        id: `sec_${digits}_1`,
        at: "2026-12-18T08:42:00+01:00",
        action: "Mobile app login",
        channel: "PayRep Mobile · Android",
        status: "successful",
        detail: "Password and 2FA verified",
      },
      {
        id: `sec_${digits}_2`,
        at: "2026-12-16T22:14:00+01:00",
        action: "Failed login attempt",
        channel: "Web browser · Chrome",
        status: "failed",
        detail: "Incorrect password entered once",
      },
      {
        id: `sec_${digits}_3`,
        at: "2026-10-08T11:22:00+01:00",
        action: "Password changed",
        channel: "PayRep Mobile · Android",
        status: "successful",
        detail: "Changed by customer after 2FA verification",
      },
      {
        id: `sec_${digits}_4`,
        at: "2026-09-21T09:05:00+01:00",
        action: "Two-factor authentication enabled",
        channel: "PayRep Mobile · Android",
        status: "successful",
        detail: "SMS one-time code verification enabled",
      },
    ],
  };

  const preferences: NotificationPreference[] = [
    {
      id: "transactions",
      category: "Transactions",
      description:
        "Debit and credit alerts, transfers, bill payments and airtime purchases.",
      channels: { Email: true, SMS: true, Push: true, "In-app": true },
    },
    {
      id: "savings",
      category: "Savings",
      description:
        "Contribution reminders, deduction confirmations and interest postings.",
      channels: { Email: true, SMS: false, Push: true, "In-app": true },
    },
    {
      id: "security",
      category: "Security",
      description:
        "Login alerts, password changes and suspicious activity notifications.",
      channels: { Email: true, SMS: true, Push: false, "In-app": true },
    },
    {
      id: "marketing",
      category: "Marketing",
      description: "Product offers, promotions and campaign announcements.",
      channels: {
        Email: index % 2 === 0,
        SMS: false,
        Push: false,
        "In-app": false,
      },
    },
  ];

  const history: CustomerManagementData["notifications"]["history"] = [
    {
      id: `notif_${digits}_1`,
      title: "Debit alert",
      message: "A debit transaction was recorded on your account.",
      channel: "SMS",
      sentAt: "2026-12-17T18:12:00+01:00",
      status: "delivered",
      destination: customer.phone,
    },
    {
      id: `notif_${digits}_2`,
      title: "Savings contribution successful",
      message: "Your automatic savings contribution was successful.",
      channel: "Push",
      sentAt: "2026-12-16T07:30:00+01:00",
      status: "delivered",
      destination: "PayRep Mobile · Android",
    },
    {
      id: `notif_${digits}_3`,
      title: "Statement ready",
      message: "Your monthly account statement is available in the app.",
      channel: "Email",
      sentAt: "2026-12-15T09:00:00+01:00",
      status: "delivered",
      destination: customer.email,
    },
    {
      id: `notif_${digits}_4`,
      title: "Security code",
      message: "A one-time verification code was requested for your account.",
      channel: "SMS",
      sentAt: "2026-12-14T21:05:00+01:00",
      status: "failed",
      destination: customer.phone,
    },
  ];

  const bonusStructures: CustomerManagementData["bonusStructures"] = [
    {
      id: `bonus_${digits}_tier`,
      name: "Tier Milestone Bonus",
      type: "Tier Upgrade Bonus",
      status: index === 4 ? "expired" : "active",
      startDate: "2026-10-01",
      endDate: index === 4 ? "2026-11-30" : "2027-03-31",
      summary:
        "Bonus interest applied for customers who maintain their tier for the qualifying period.",
      value: "+0.25% bonus interest",
      qualification: "Tier 3 or higher for 30 consecutive days",
    },
    {
      id: `bonus_${digits}_savings`,
      name: "Savings Loyalty Bonus",
      type: "Savings Activity",
      status: "active",
      startDate: "2026-11-01",
      endDate: "2027-01-31",
      summary:
        "Additional bonus interest on consistent monthly savings contributions.",
      value: "+0.10% bonus interest",
      qualification: "Successful savings contribution every month of the campaign",
    },
    {
      id: `bonus_${digits}_referral`,
      name: "Referral Reward",
      type: "Referral Bonus",
      status: index % 3 === 0 ? "inactive" : "active",
      startDate: "2026-09-15",
      endDate: "2026-12-31",
      summary:
        "Cash reward when a referred customer completes onboarding and funds their account.",
      value: "₦1,000 per qualified referral",
      qualification: "Referred customer completes first funded transaction",
    },
  ];

  const previousAddresses: AddressRecord[] = [
    {
      id: `addr_${digits}_prev1`,
      line1: "8 Saka Tinubu Street",
      line2: "Victoria Island",
      city: "Lagos",
      state: "Lagos",
      country: "Nigeria",
      postalCode: "101241",
      effectiveFrom: "2022-08-10",
      effectiveTo: "2024-02-28",
      status: "previous",
    },
  ];
  if (index % 2 === 0) {
    previousAddresses.push({
      id: `addr_${digits}_prev2`,
      line1: "3 Ogunlana Drive",
      line2: "Surulere",
      city: "Lagos",
      state: "Lagos",
      country: "Nigeria",
      postalCode: "101212",
      effectiveFrom: "2020-03-01",
      effectiveTo: "2022-08-09",
      status: "previous",
    });
  }

  const addresses: CustomerManagementData["addresses"] = {
    current: {
      id: `addr_${digits}_current`,
      line1: city.line1,
      line2: city.line2,
      city: city.city,
      state: city.state,
      country: "Nigeria",
      postalCode:
        city.city === "Lagos" ? "101241" : city.city === "Abuja" ? "900271" : "500272",
      effectiveFrom: "2024-03-01",
      status: "current",
    },
    previous: previousAddresses,
    updateStatus: index % 4 === 1 ? "pending-verification" : "verified",
    lastUpdatedAt: `${createdYear}-04-12T11:00:00+01:00`,
    activity: [
      {
        id: `addr_act_${digits}_1`,
        at: "2026-11-20T10:30:00+01:00",
        action: "Address confirmation requested",
        status: "verified",
        changedBy: "Demo Operator",
        note: "Customer confirmed current residential address by phone.",
      },
      {
        id: `addr_act_${digits}_2`,
        at: `${createdYear}-04-12T11:00:00+01:00`,
        action: "Address recorded during onboarding",
        status: "verified",
        changedBy: "Demo Operator",
        note: "Address captured from account opening documentation.",
      },
    ],
  };

  return {
    kyc,
    documents,
    security,
    notifications: { preferences, history },
    bonusStructures,
    addresses,
  };
}

export { NOTIFICATION_CHANNELS };
