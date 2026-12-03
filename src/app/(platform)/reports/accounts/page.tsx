import type { Metadata } from "next";

import { AccountsReportingView } from "@/features/reporting/components/detail/accounts-reporting-view";
import {
  ACCOUNT_CATEGORIES,
  TRANSACTION_CHANNELS,
} from "@/features/reporting/config/categories";
import { routeMeta } from "@/config/navigation";
import { sanitiseReportingRange } from "@/features/reporting/lib/period";
import type {
  AccountCategoryId,
  AccountStatus,
  TransactionChannelId,
} from "@/features/reporting/types";

const meta = routeMeta?.["/reports/accounts"] ?? {
  title: "Accounts",
  description: "Account inventory and category reporting.",
};

export const metadata: Metadata = {
  title: meta.title,
  description: meta.description,
};

function isCategory(value: string): value is AccountCategoryId {
  return ACCOUNT_CATEGORIES.some((category) => category.id === value);
}

export default async function AccountsReportPage({
  searchParams,
}: {
  searchParams: Promise<{
    from?: string;
    to?: string;
    status?: string;
    category?: string;
    channel?: string;
  }>;
}) {
  const query = await searchParams;
  const status: "all" | AccountStatus =
    query.status === "active" || query.status === "inactive"
      ? query.status
      : "all";
  const category =
    query.category && isCategory(query.category) ? query.category : "all";
  const channel: "all" | TransactionChannelId =
    query.channel &&
    TRANSACTION_CHANNELS.some((entry) => entry.id === query.channel)
      ? (query.channel as TransactionChannelId)
      : "all";

  return (
    <AccountsReportingView
      initialRange={sanitiseReportingRange({ from: query.from, to: query.to })}
      initialStatus={status}
      initialCategory={category}
      initialChannel={channel}
    />
  );
}
