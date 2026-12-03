import type { Metadata } from "next";

import { TransactionReportingOverviewView } from "@/features/reporting/components/detail/transaction-overview-view";
import { routeMeta } from "@/config/navigation";
import { sanitiseReportingRange } from "@/features/reporting/lib/period";

const meta = routeMeta?.["/reports/transactions/overview"] ?? {
  title: "Transactions",
  description: "Cross-channel transaction reporting.",
};

export const metadata: Metadata = {
  title: meta.title,
  description: meta.description,
};

export default async function TransactionsOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const query = await searchParams;
  return (
    <TransactionReportingOverviewView
      initialRange={sanitiseReportingRange({ from: query.from, to: query.to })}
    />
  );
}
