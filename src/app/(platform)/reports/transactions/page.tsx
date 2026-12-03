import type { Metadata } from "next";

import { TransactionReportsView } from "@/features/transaction-reports/components/transaction-reports-view";
import { routeMeta } from "@/config/navigation";
import { sanitiseDateRange } from "@/features/transaction-reports/lib/filters";

const meta = routeMeta["/reports/transactions"];

export const metadata: Metadata = {
  title: meta.title,
  description: meta.description,
};

export default async function TransactionReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const query = await searchParams;
  const initialDateRange = sanitiseDateRange({
    dateFrom: query.from,
    dateTo: query.to,
  });

  return <TransactionReportsView initialDateRange={initialDateRange} />;
}
