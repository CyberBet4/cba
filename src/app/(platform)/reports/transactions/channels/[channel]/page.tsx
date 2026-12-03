import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { TransactionChannelView } from "@/features/reporting/components/detail/transaction-channel-view";
import { TRANSACTION_CHANNELS } from "@/features/reporting/config/categories";
import { routeMeta } from "@/config/navigation";
import { sanitiseReportingRange } from "@/features/reporting/lib/period";
import type { TransactionChannelId } from "@/features/reporting/types";

export const dynamicParams = false;

export function generateStaticParams() {
  return TRANSACTION_CHANNELS.map((channel) => ({ channel: channel.id }));
}

function isChannel(value: string): value is TransactionChannelId {
  return TRANSACTION_CHANNELS.some((channel) => channel.id === value);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ channel: string }>;
}): Promise<Metadata> {
  const { channel } = await params;
  if (!isChannel(channel)) return {};
  const meta = routeMeta[`/reports/transactions/channels/${channel}`];
  return { title: meta.title, description: meta.description };
}

export default async function TransactionChannelPage({
  params,
  searchParams,
}: {
  params: Promise<{ channel: string }>;
  searchParams: Promise<{
    from?: string;
    to?: string;
    status?: string;
    type?: string;
  }>;
}) {
  const { channel } = await params;
  if (!isChannel(channel)) notFound();
  const query = await searchParams;
  const status =
    query.status === "successful" ||
    query.status === "pending" ||
    query.status === "failed"
      ? query.status
      : "all";

  return (
    <TransactionChannelView
      channel={channel}
      initialRange={sanitiseReportingRange({ from: query.from, to: query.to })}
      initialStatus={status}
      initialType={query.type ?? "all"}
    />
  );
}
