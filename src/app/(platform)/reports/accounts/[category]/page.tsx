import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AccountCategoryReportingView } from "@/features/reporting/components/detail/account-category-reporting-view";
import {
  ACCOUNT_CATEGORIES,
  getAccountCategoryConfig,
} from "@/features/reporting/config/categories";
import { routeMeta } from "@/config/navigation";
import { sanitiseReportingRange } from "@/features/reporting/lib/period";
import type { AccountCategoryId } from "@/features/reporting/types";

export const dynamicParams = false;

function isCategory(value: string): value is AccountCategoryId {
  return ACCOUNT_CATEGORIES.some((category) => category.id === value);
}

export function generateStaticParams() {
  return ACCOUNT_CATEGORIES.map((category) => ({ category: category.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category } = await params;
  if (!isCategory(category)) return {};
  const meta = routeMeta[`/reports/accounts/${category}`];
  const fallback = getAccountCategoryConfig(category);
  return {
    title: meta?.title ?? fallback?.label,
    description: meta?.description ?? fallback?.description,
  };
}

export default async function AccountCategoryReportPage({
  params,
  searchParams,
}: {
  params: Promise<{ category: string }>;
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const { category } = await params;
  if (!isCategory(category)) notFound();
  const query = await searchParams;

  return (
    <AccountCategoryReportingView
      category={category}
      initialRange={sanitiseReportingRange({ from: query.from, to: query.to })}
    />
  );
}
