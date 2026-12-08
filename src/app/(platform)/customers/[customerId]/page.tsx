import type { Metadata } from "next";

import { CustomerMobileProfileView } from "@/features/reporting/components/mobile-app/customer-profile-view";

export const metadata: Metadata = {
  title: "Customer Profile",
  description:
    "Customer identity and recorded mobile app/device information. Reporting-only prototype view.",
};

export default async function CustomerProfilePage({
  params,
}: {
  params: Promise<{ customerId: string }>;
}) {
  const { customerId } = await params;
  return <CustomerMobileProfileView customerId={customerId} />;
}
