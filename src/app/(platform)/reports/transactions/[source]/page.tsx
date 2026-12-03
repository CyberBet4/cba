import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { SourceDetailView } from "@/features/transaction-reports/components/source-detail/source-detail-view";
import { getSourceDetailConfig } from "@/features/transaction-reports/config/source-details";
import {
  getSourceConfig,
  isTransactionSourceId,
  TRANSACTION_SOURCES,
} from "@/features/transaction-reports/config/sources";
import { sanitiseDateRange } from "@/features/transaction-reports/lib/filters";

export const dynamicParams = false;

export function generateStaticParams() {
  return TRANSACTION_SOURCES.map((source) => ({ source: source.id }));
}

type SourcePageProps = {
  params: Promise<{ source: string }>;
  searchParams: Promise<{ from?: string; to?: string }>;
};

export async function generateMetadata({
  params,
}: SourcePageProps): Promise<Metadata> {
  const { source } = await params;
  if (!isTransactionSourceId(source)) return {};

  const detail = getSourceDetailConfig(source);
  return {
    title: detail.title,
    description: detail.description,
  };
}

export default async function SourceReportPage({
  params,
  searchParams,
}: SourcePageProps) {
  const { source } = await params;
  if (!isTransactionSourceId(source)) notFound();

  const query = await searchParams;
  const sourceConfig = getSourceConfig(source);
  const dateRange = sanitiseDateRange({ dateFrom: query.from, dateTo: query.to });

  return (
    <SourceDetailView
      sourceId={source}
      initialDateRange={dateRange}
      key={`${sourceConfig.id}-${dateRange.dateFrom ?? ""}-${dateRange.dateTo ?? ""}`}
    />
  );
}
