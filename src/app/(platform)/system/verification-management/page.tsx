import type { Metadata } from "next";

import { VerificationManagementView } from "@/features/customer-details/components/verification-management-view";

export const metadata: Metadata = {
  title: "Verification Management",
  description:
    "System Administrator management of BVN verification reset exception requests.",
};

export default function VerificationManagementPage() {
  return <VerificationManagementView />;
}
