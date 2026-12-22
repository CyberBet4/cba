import { PROVIDER_CONFIGS } from "@/features/reporting/config/providers";
import type {
  ProviderOutcome,
  ProviderPerformanceSnapshot,
  ProviderRequestLog,
} from "@/features/reporting/types";

interface ServiceProfile {
  service: string;
  share: number;
  failureRate: number;
  pendingRate: number;
  responseMs: number;
  jitterMs: number;
  reasons: string[];
}

interface ProviderProfile {
  volume24h: number;
  services: ServiceProfile[];
  /** Forces the newest requests to fail for outage-threshold coverage. */
  recentFailureRun?: number;
}

const REASONS = {
  bankTransfer: [
    "Provider timeout",
    "Upstream unavailable",
    "Invalid beneficiary account",
    "Insufficient funds",
    "NIP timeout",
  ],
  disbursements: [
    "Insufficient funds",
    "Invalid beneficiary account",
    "Provider timeout",
    "Duplicate request",
    "Upstream unavailable",
  ],
  vas: [
    "Product unavailable",
    "Provider timeout",
    "Invalid customer reference",
    "Insufficient funds",
    "Upstream unavailable",
  ],
  card: [
    "Issuer declined",
    "Insufficient funds",
    "Invalid card",
    "Provider timeout",
    "Upstream unavailable",
  ],
  identity: [
    "Identity mismatch",
    "Record not found",
    "Provider timeout",
    "Authentication failure",
    "Upstream unavailable",
  ],
  facial: [
    "Liveness check failed",
    "Face mismatch",
    "Provider timeout",
    "Image quality too low",
    "Upstream unavailable",
  ],
  ocr: [
    "Document unreadable",
    "Processing timeout",
    "Unsupported document format",
    "Provider unavailable",
    "Upstream unavailable",
  ],
  sms: [
    "Delivery failed",
    "Invalid phone number",
    "Provider timeout",
    "Rate limit exceeded",
    "Upstream unavailable",
  ],
  unclassified: [
    "Provider timeout",
    "Invalid request",
    "Provider unavailable",
    "Rate limit exceeded",
    "Upstream unavailable",
  ],
} as const;

function single(
  service: string,
  failureRate: number,
  pendingRate: number,
  responseMs: number,
  jitterMs: number,
  reasons: readonly string[],
): ServiceProfile[] {
  return [
    {
      service,
      share: 1,
      failureRate,
      pendingRate,
      responseMs,
      jitterMs,
      reasons: [...reasons],
    },
  ];
}

/**
 * Deterministic illustrative generation profiles. Availability flags live on
 * the provider configuration and remain independent from transaction outcomes.
 */
const PROVIDER_PROFILES: Record<string, ProviderProfile> = {
  buypower: {
    volume24h: 84,
    services: single("All services", 0.006, 0.012, 420, 70, REASONS.unclassified),
  },
  monnify: {
    volume24h: 150,
    services: [
      {
        service: "Name Enquiry",
        share: 0.2,
        failureRate: 0.008,
        pendingRate: 0.01,
        responseMs: 360,
        jitterMs: 60,
        reasons: REASONS.bankTransfer.slice(0, 3),
      },
      {
        service: "Single Transfer",
        share: 0.5,
        failureRate: 0.11,
        pendingRate: 0.03,
        responseMs: 780,
        jitterMs: 100,
        reasons: [...REASONS.disbursements],
      },
      {
        service: "TSQ",
        share: 0.3,
        failureRate: 0.03,
        pendingRate: 0.02,
        responseMs: 1600,
        jitterMs: 180,
        reasons: ["Provider timeout", "Upstream unavailable", "Duplicate request"],
      },
    ],
  },
  "nibss-fbn": {
    volume24h: 164,
    services: single("All services", 0.01, 0.012, 520, 80, REASONS.bankTransfer),
  },
  ninepsb: {
    volume24h: 140,
    services: single("All services", 0.008, 0.01, 570, 75, REASONS.bankTransfer),
  },
  nibsseasypay: {
    volume24h: 108,
    services: single("All services", 0.006, 0.01, 490, 70, REASONS.unclassified),
  },
  opay: {
    volume24h: 132,
    services: single("All services", 0.25, 0.02, 1100, 150, REASONS.unclassified),
  },
  remita: {
    volume24h: 122,
    services: single("All services", 0.01, 0.014, 720, 100, REASONS.bankTransfer),
  },
  vtpass: {
    volume24h: 108,
    services: single("All services", 0.055, 0.015, 820, 120, REASONS.unclassified),
  },
  zenith: {
    volume24h: 152,
    services: single("All services", 0.009, 0.012, 530, 85, REASONS.bankTransfer),
  },
  bleeprs: {
    volume24h: 150,
    services: single("All services", 0.06, 0, 580, 100, REASONS.sms),
  },
  dojah: {
    volume24h: 88,
    services: single("All services", 0.005, 0.01, 390, 60, REASONS.unclassified),
  },
  firstcentral: {
    volume24h: 72,
    services: single("All services", 0.007, 0.012, 460, 70, REASONS.unclassified),
  },
  huggingface: {
    volume24h: 102,
    services: single("All services", 0.05, 0, 1650, 200, REASONS.ocr),
  },
  hydrogen: {
    volume24h: 180,
    services: [
      {
        service: "Name Enquiry",
        share: 0.2,
        failureRate: 0.01,
        pendingRate: 0.01,
        responseMs: 450,
        jitterMs: 70,
        reasons: REASONS.bankTransfer.slice(0, 3),
      },
      {
        service: "Transfer",
        share: 0.4,
        failureRate: 0.085,
        pendingRate: 0.03,
        responseMs: 950,
        jitterMs: 120,
        reasons: [...REASONS.bankTransfer],
      },
      {
        service: "TSQ",
        share: 0.25,
        failureRate: 0.035,
        pendingRate: 0.015,
        responseMs: 1500,
        jitterMs: 150,
        reasons: ["Provider timeout", "NIP timeout", "Upstream unavailable"],
      },
      {
        service: "Settlement Balance",
        share: 0.15,
        failureRate: 0.06,
        pendingRate: 0.015,
        responseMs: 1950,
        jitterMs: 200,
        reasons: ["Provider timeout", "Upstream unavailable"],
      },
    ],
  },
  icell: {
    volume24h: 164,
    services: single("All services", 0.012, 0, 340, 55, REASONS.sms),
  },
  irecharge: {
    volume24h: 104,
    services: single("All services", 0.012, 0.015, 880, 100, REASONS.vas),
  },
  mockidentity: {
    volume24h: 140,
    services: [
      {
        service: "BVN Lookup",
        share: 0.55,
        failureRate: 0.008,
        pendingRate: 0,
        responseMs: 620,
        jitterMs: 80,
        reasons: [...REASONS.identity],
      },
      {
        service: "NIN Lookup",
        share: 0.45,
        failureRate: 0.012,
        pendingRate: 0,
        responseMs: 700,
        jitterMs: 90,
        reasons: [...REASONS.identity],
      },
    ],
  },
  "nibss-uba": {
    volume24h: 132,
    services: single("All services", 0.01, 0.013, 540, 75, REASONS.bankTransfer),
  },
  nibssnps: {
    volume24h: 148,
    services: single("All services", 0.012, 0.012, 590, 80, REASONS.bankTransfer),
  },
  "nip-fcmb": {
    volume24h: 116,
    services: single("All services", 0.012, 0.013, 650, 85, REASONS.bankTransfer),
  },
  paddleocr: {
    volume24h: 92,
    services: single("All services", 0.01, 0, 1100, 180, REASONS.ocr),
  },
  payaza: {
    volume24h: 128,
    services: single("All services", 0.06, 0, 480, 75, REASONS.card),
  },
  "thermolinks-2": {
    volume24h: 220,
    services: single("All services", 0.08, 0, 500, 90, REASONS.sms),
    recentFailureRun: 12,
  },
  transferbridge: {
    volume24h: 124,
    services: single("All services", 0.012, 0.014, 760, 100, REASONS.bankTransfer),
  },
  vfd: {
    volume24h: 104,
    services: single("All services", 0.04, 0.015, 1600, 150, REASONS.bankTransfer),
  },
  youverify: {
    volume24h: 112,
    services: single("All services", 0.01, 0, 900, 150, REASONS.facial),
  },
};

function hashString(value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function seededRandom(seed: number) {
  let value = seed;
  return () => {
    value += 0x6d2b79f5;
    let result = value;
    result = Math.imul(result ^ (result >>> 15), result | 1);
    result ^= result + Math.imul(result ^ (result >>> 7), result | 61);
    return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
  };
}

function pickService(profile: ProviderProfile, index: number) {
  const cursor = (index + 0.5) / profile.volume24h;
  let cumulative = 0;
  for (const service of profile.services) {
    cumulative += service.share;
    if (cursor <= cumulative) return service;
  }
  return profile.services[profile.services.length - 1];
}

/**
 * Builds deterministic illustrative provider request logs around an anchor
 * time. A future production adapter can populate the same log shape from the
 * provider-level transaction log source.
 */
export function createProviderPerformanceSnapshot(
  anchorMs: number = Date.now(),
): ProviderPerformanceSnapshot {
  const logs: ProviderRequestLog[] = [];
  let sequence = 0;

  for (const provider of PROVIDER_CONFIGS) {
    const profile = PROVIDER_PROFILES[provider.id];
    if (!profile || profile.volume24h <= 0) continue;

    const random = seededRandom(hashString(provider.id) ^ 0x9e3779b9);
    const generated: Array<{
      log: ProviderRequestLog;
      serviceProfile: ServiceProfile;
    }> = [];
    const stepMinutes = (24 * 60 - 2) / profile.volume24h;

    for (let index = 0; index < profile.volume24h; index += 1) {
      const serviceProfile = pickService(profile, index);
      const offsetMinutes =
        0.5 +
        index * stepMinutes +
        (index === 0 ? 0 : (random() - 0.5) * stepMinutes * 0.6);
      const requestedMs = Math.round(anchorMs - offsetMinutes * 60_000);
      const requestedAt = new Date(requestedMs).toISOString();
      const roll = random();
      const outcome: ProviderOutcome =
        roll < serviceProfile.failureRate
          ? "failed"
          : roll < serviceProfile.failureRate + serviceProfile.pendingRate
            ? "pending"
            : "successful";

      let responseTimeMs: number | undefined;
      let completedAt: string | undefined;
      if (outcome !== "pending") {
        responseTimeMs = Math.max(
          60,
          Math.round(
            serviceProfile.responseMs +
              random() * serviceProfile.jitterMs +
              (outcome === "failed" ? 220 : 0),
          ),
        );
        completedAt = new Date(requestedMs + responseTimeMs).toISOString();
      }

      const failureReason =
        outcome === "failed"
          ? serviceProfile.reasons[
              Math.floor(random() * serviceProfile.reasons.length) %
                serviceProfile.reasons.length
            ]
          : undefined;

      sequence += 1;
      generated.push({
        log: {
          id: `provider_log_${sequence}`,
          providerId: provider.id,
          providerName: provider.name,
          service: serviceProfile.service,
          requestReference: `PXR-${String(sequence).padStart(6, "0")}`,
          requestedAt,
          completedAt,
          outcome,
          responseTimeMs,
          failureReason,
        },
        serviceProfile,
      });
    }

    if (profile.recentFailureRun) {
      generated.sort(
        (left, right) =>
          new Date(right.log.requestedAt).getTime() -
          new Date(left.log.requestedAt).getTime(),
      );
      const runLength = Math.min(profile.recentFailureRun, generated.length);
      for (let index = 0; index < runLength; index += 1) {
        const entry = generated[index];
        const requestedMs = new Date(entry.log.requestedAt).getTime();
        const responseTimeMs = Math.max(
          60,
          Math.round(
            entry.serviceProfile.responseMs +
              random() * entry.serviceProfile.jitterMs +
              220,
          ),
        );
        const failureReason =
          entry.serviceProfile.reasons[
            Math.floor(random() * entry.serviceProfile.reasons.length) %
              entry.serviceProfile.reasons.length
          ];
        entry.log = {
          ...entry.log,
          outcome: "failed",
          responseTimeMs,
          completedAt: new Date(requestedMs + responseTimeMs).toISOString(),
          failureReason,
        };
      }
    }

    for (const entry of generated) logs.push(entry.log);
  }

  return {
    generatedAt: new Date(anchorMs).toISOString(),
    providers: PROVIDER_CONFIGS,
    logs,
  };
}
