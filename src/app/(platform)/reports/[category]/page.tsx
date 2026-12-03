import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ReportingCategoryDetailView } from "@/features/reporting/components/detail/category-detail-view";
import { REPORTING_CATEGORIES } from "@/features/reporting/config/categories";
import { routeMeta } from "@/config/navigation";
import { sanitiseReportingRange } from "@/features/reporting/lib/period";
import type { ReportingCategoryId } from "@/features/reporting/types";

export const dynamicParams = false;

const CATEGORIES = REPORTING_CATEGORIES.filter(
  (category) => category.id !== "transactions" && category.id !== "accounts",
).map((category) => category.id);

function isCategory(value: string): value is ReportingCategoryId {
  return CATEGORIES.includes(value as ReportingCategoryId);
}

export function generateStaticParams() {
  return CATEGORIES.map((category) => ({ category }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category } = await params;
  if (!isCategory(category)) return {};
  const meta = routeMeta[`/reports/${category}`];
  return { title: meta.title, description: meta.description };
}

export default async function CategoryReportPage({
  params,
  searchParams,
}: {
  params: Promise<{ category: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { category } = await params;
  if (!isCategory(category)) notFound();

  const query = await searchParams;
  const value = (key: string) =>
    typeof query[key] === "string" ? query[key] : undefined;

  return (
    <ReportingCategoryDetailView
      category={category as Exclude<ReportingCategoryId, "transactions">}
      initialRange={sanitiseReportingRange({
        from: value("from"),
        to: value("to"),
      })}
      initialFilters={{
        status: value("status"),
        channel: value("channel"),
        state: value("state"),
        type: value("type"),
        operation: value("operation"),
      }}
    />
  );
}
