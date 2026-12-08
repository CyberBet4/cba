import type {
  MobileAppPlatform,
  MobileAppVersionStatus,
} from "@/features/reporting/types";

/**
 * ILLUSTRATIVE RELEASE DATA — NOT PRODUCTION RELEASE INFORMATION
 * --------------------------------------------------------------
 * These per-platform releases exercise mobile-app monitoring. They are not a
 * confirmed app release feed. Android and iOS are intentionally kept separate.
 */
export interface MobileAppRelease {
  platform: MobileAppPlatform;
  version: string;
  buildNumber: string;
  releasedAt: string;
}

export const MOBILE_APP_PLATFORMS: Array<{
  id: MobileAppPlatform;
  label: string;
  shortLabel: string;
}> = [
  { id: "android", label: "Android", shortLabel: "Android" },
  { id: "ios", label: "iOS", shortLabel: "iOS" },
];

export const MOBILE_APP_RELEASES: Record<MobileAppPlatform, MobileAppRelease[]> =
  {
    android: [
      {
        platform: "android",
        version: "2.4.0",
        buildNumber: "2400",
        releasedAt: "2026-10-15T09:00:00.000Z",
      },
      {
        platform: "android",
        version: "2.3.1",
        buildNumber: "2310",
        releasedAt: "2026-08-20T09:00:00.000Z",
      },
      {
        platform: "android",
        version: "2.3.0",
        buildNumber: "2300",
        releasedAt: "2026-06-10T09:00:00.000Z",
      },
      {
        platform: "android",
        version: "2.2.0",
        buildNumber: "2200",
        releasedAt: "2026-04-01T09:00:00.000Z",
      },
    ],
    ios: [
      {
        platform: "ios",
        version: "2.4.1",
        buildNumber: "2410",
        releasedAt: "2026-10-28T09:00:00.000Z",
      },
      {
        platform: "ios",
        version: "2.4.0",
        buildNumber: "2400",
        releasedAt: "2026-09-15T09:00:00.000Z",
      },
      {
        platform: "ios",
        version: "2.3.1",
        buildNumber: "2310",
        releasedAt: "2026-07-01T09:00:00.000Z",
      },
      {
        platform: "ios",
        version: "2.3.0",
        buildNumber: "2300",
        releasedAt: "2026-05-01T09:00:00.000Z",
      },
    ],
  };

export function getLatestMobileAppRelease(platform: MobileAppPlatform) {
  return MOBILE_APP_RELEASES[platform][0];
}

export function getMobileAppRelease(
  platform: MobileAppPlatform,
  version: string,
) {
  return MOBILE_APP_RELEASES[platform].find(
    (release) => release.version === version,
  );
}

export function getMobileAppVersionStatus(
  platform: MobileAppPlatform,
  version: string | null,
): MobileAppVersionStatus {
  if (!version) return "unknown";
  const latest = getLatestMobileAppRelease(platform);
  if (latest.version === version) return "latest";
  return getMobileAppRelease(platform, version) ? "outdated" : "unknown";
}

export function getMobileAppPlatformLabel(platform: MobileAppPlatform) {
  return (
    MOBILE_APP_PLATFORMS.find((entry) => entry.id === platform)?.label ??
    platform
  );
}
