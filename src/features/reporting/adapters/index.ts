import { mockReportingAdapter } from "@/features/reporting/adapters/mock-reporting-adapter";
import type { ReportingAdapter } from "@/features/reporting/types";

/**
 * INTEGRATION POINT
 * -----------------
 * Replace with the confirmed CBA reporting service. The UI consumes a snapshot
 * shape only; no endpoint, schema or aggregation contract is assumed.
 */
export const reportingAdapter: ReportingAdapter = mockReportingAdapter;
