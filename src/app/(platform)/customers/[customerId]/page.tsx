import type { Metadata } from "next";

import { CustomerDetailsView } from "@/features/customer-details/components/customer-details-view";

export const metadata: Metadata = {
  title: "Customer Details",
  description:
    "Proposed Customer Details experience with Savings and unified Transactions tabs. Illustrative prototype data.",
};

export default async function CustomerDetailsPage({
  params,
}: {
  params: Promise<{ customerId: string }>;
}) {
  const { customerId } = await params;
  return <CustomerDetailsView customerId={customerId} />;
}
