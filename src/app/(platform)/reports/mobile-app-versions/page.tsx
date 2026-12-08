import type { Metadata } from "next";

import { MobileAppVersionsView } from "@/features/reporting/components/mobile-app/mobile-app-versions-view";
import { routeMeta } from "@/config/navigation";
import { sanitiseReportingRange } from "@/features/reporting/lib/period";

const meta = routeMeta?.["/reports/mobile-app-versions"] ?? {
  title: "Mobile App Versions",
  description: "Mobile app version and device monitoring.",
};

export const metadata: Metadata = {
  title: meta.title,
  description: meta.description,
};

export default async function MobileAppVersionsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const query = await searchParams;
  return (
    <MobileAppVersionsView
      initialRange={sanitiseReportingRange({ from: query.from, to: query.to })}
    />
  );
}
