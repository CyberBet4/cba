import type { Metadata } from "next";

import { CommissionReportView } from "@/features/reporting/components/detail/commission-report-view";
import { routeMeta } from "@/config/navigation";
import { sanitiseReportingRange } from "@/features/reporting/lib/period";

const meta = routeMeta?.["/reports/commissions"] ?? {
  title: "Commission Report",
  description: "Consolidated commission reporting across CBA accounts.",
};

export const metadata: Metadata = {
  title: meta.title,
  description: meta.description,
};

export default async function CommissionReportPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const query = await searchParams;
  return (
    <CommissionReportView
      initialRange={sanitiseReportingRange({ from: query.from, to: query.to })}
    />
  );
}
