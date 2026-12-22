import type { Metadata } from "next";

import { ProviderPerformanceView } from "@/features/reporting/components/provider-performance/provider-performance-view";
import { routeMeta } from "@/config/navigation";

const meta = routeMeta?.["/reports/provider-performance"] ?? {
  title: "Provider Performance",
  description: "Provider health and request performance across PayRep services.",
};

export const metadata: Metadata = {
  title: meta.title,
  description: meta.description,
};

export default function ProviderPerformancePage() {
  return <ProviderPerformanceView />;
}
