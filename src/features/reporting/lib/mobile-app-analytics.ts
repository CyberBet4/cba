import {
  MOBILE_APP_PLATFORMS,
  MOBILE_APP_RELEASES,
  getMobileAppPlatformLabel,
  getMobileAppVersionStatus,
} from "@/features/reporting/config/mobile-app";
import {
  formatShortDate,
  localDateKey,
  parseDateInput,
  toDateInputValue,
} from "@/features/reporting/lib/format";
import type {
  CustomerRecord,
  MobileAppPlatform,
  MobileAppVersionStatus,
} from "@/features/reporting/types";

export interface MobileAppUser {
  customerId: string;
  customerName: string;
  phone: string | null;
  platform: MobileAppPlatform;
  version: string | null;
  buildNumber: string | null;
  deviceModel: string;
  osVersion: string;
  lastSeenAt: string;
  lastVersionUpdateAt: string | null;
  status: MobileAppVersionStatus;
}

export interface MobileAppVersionMetric {
  id: string;
  platform: MobileAppPlatform;
  platformLabel: string;
  version: string | null;
  label: string;
  count: number;
  share: number;
  status: MobileAppVersionStatus;
}

export interface MobileAppPlatformMetric {
  platform: MobileAppPlatform;
  label: string;
  count: number;
  share: number;
}

export interface MobileAppAdoptionPoint {
  date: string;
  label: string;
  latestUsers: number;
  totalUsers: number;
  adoption: number;
}

export interface MobileAppVersionSummary {
  users: MobileAppUser[];
  baseUsers: MobileAppUser[];
  totalUsers: number;
  latestUsers: number;
  outdatedUsers: number;
  unknownUsers: number;
  latestAdoption: number;
  versions: MobileAppVersionMetric[];
  platforms: MobileAppPlatformMetric[];
  trend: MobileAppAdoptionPoint[];
}

export interface MobileAppFilters {
  dateFrom: string;
  dateTo: string;
  platform: "all" | MobileAppPlatform;
  version: "all" | string;
  status: "all" | MobileAppVersionStatus;
}

function inRange(timestamp: string, dateFrom: string, dateTo: string) {
  const key = localDateKey(timestamp);
  return key >= dateFrom && key <= dateTo;
}

function matchesVersion(user: MobileAppUser, version: "all" | string) {
  if (version === "all") return true;
  if (version === "unknown") return user.version === null;
  return user.version === version;
}

export function computeMobileAppVersionSummary(
  customers: CustomerRecord[],
  filters: MobileAppFilters,
): MobileAppVersionSummary {
  const allUsers: MobileAppUser[] = customers.flatMap((customer) => {
    const app = customer.mobileApp;
    if (!app || !inRange(app.lastSeenAt, filters.dateFrom, filters.dateTo)) {
      return [];
    }
    return [
      {
        customerId: customer.customerId,
        customerName: customer.name,
        phone: customer.phone ?? null,
        platform: app.platform,
        version: app.version,
        buildNumber: app.buildNumber,
        deviceModel: app.deviceModel,
        osVersion: app.osVersion,
        lastSeenAt: app.lastSeenAt,
        lastVersionUpdateAt: app.lastVersionUpdateAt,
        status: getMobileAppVersionStatus(app.platform, app.version),
      },
    ];
  });

  const baseUsers = allUsers.filter(
    (user) =>
      (filters.platform === "all" || user.platform === filters.platform) &&
      (filters.status === "all" || user.status === filters.status),
  );
  const users = baseUsers.filter((user) =>
    matchesVersion(user, filters.version),
  );

  const totalUsers = users.length;
  const latestUsers = users.filter((user) => user.status === "latest").length;
  const outdatedUsers = users.filter(
    (user) => user.status === "outdated",
  ).length;
  const unknownUsers = users.filter((user) => user.status === "unknown").length;
  const latestAdoption =
    totalUsers === 0 ? 0 : (latestUsers / totalUsers) * 100;

  const versions: MobileAppVersionMetric[] = [];
  for (const platform of MOBILE_APP_PLATFORMS) {
    for (const release of MOBILE_APP_RELEASES[platform.id]) {
      const count = baseUsers.filter(
        (user) =>
          user.platform === platform.id && user.version === release.version,
      ).length;
      if (count === 0) continue;
      versions.push({
        id: `${platform.id}:${release.version}`,
        platform: platform.id,
        platformLabel: platform.label,
        version: release.version,
        label: `${release.version} · ${platform.label}`,
        count,
        share: baseUsers.length === 0 ? 0 : (count / baseUsers.length) * 100,
        status: getMobileAppVersionStatus(platform.id, release.version),
      });
    }

    const unknownCount = baseUsers.filter(
      (user) => user.platform === platform.id && user.version === null,
    ).length;
    if (unknownCount > 0) {
      versions.push({
        id: `${platform.id}:unknown`,
        platform: platform.id,
        platformLabel: platform.label,
        version: null,
        label: `Unknown · ${platform.label}`,
        count: unknownCount,
        share:
          baseUsers.length === 0 ? 0 : (unknownCount / baseUsers.length) * 100,
        status: "unknown",
      });
    }
  }

  const platforms: MobileAppPlatformMetric[] = MOBILE_APP_PLATFORMS.map(
    (platform) => {
      const count = users.filter((user) => user.platform === platform.id).length;
      return {
        platform: platform.id,
        label: platform.label,
        count,
        share: totalUsers === 0 ? 0 : (count / totalUsers) * 100,
      };
    },
  );

  const trend: MobileAppAdoptionPoint[] = [];
  const start = parseDateInput(filters.dateFrom);
  const end = parseDateInput(filters.dateTo);
  if (start && end) {
    for (
      let cursor = start;
      cursor.getTime() <= end.getTime();
      cursor = new Date(
        cursor.getFullYear(),
        cursor.getMonth(),
        cursor.getDate() + 1,
      )
    ) {
      const date = toDateInputValue(cursor);
      const latestByDate = users.filter(
        (user) =>
          user.status === "latest" &&
          user.lastVersionUpdateAt !== null &&
          localDateKey(user.lastVersionUpdateAt) <= date,
      ).length;
      trend.push({
        date,
        label: formatShortDate(date),
        latestUsers: latestByDate,
        totalUsers,
        adoption: totalUsers === 0 ? 0 : (latestByDate / totalUsers) * 100,
      });
    }
  }

  return {
    users,
    baseUsers,
    totalUsers,
    latestUsers,
    outdatedUsers,
    unknownUsers,
    latestAdoption,
    versions,
    platforms,
    trend,
  };
}

export function mobileAppVersionLabel(
  platform: MobileAppPlatform,
  version: string | null,
) {
  return `${version ?? "Unknown"} · ${getMobileAppPlatformLabel(platform)}`;
}
