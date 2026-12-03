import type { Metadata } from "next";

import { ReportingDashboardView } from "@/features/reporting/components/dashboard/reporting-dashboard-view";
import { routeMeta } from "@/config/navigation";
import { sanitiseReportingRange } from "@/features/reporting/lib/period";

const meta = routeMeta?.["/reports"] ?? {
  title: "Reports",
  description: "Overview of activity across the CBA platform.",
};

export const metadata: Metadata = {
  title: meta.title,
  description: meta.description,
};

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const query = await searchParams;
  return (
    <ReportingDashboardView
      initialRange={sanitiseReportingRange({ from: query.from, to: query.to })}
    />
  );
}
