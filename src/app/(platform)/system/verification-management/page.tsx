import type { Metadata } from "next";

import { VerificationManagementView } from "@/features/customer-details/components/verification-management-view";

export const metadata: Metadata = {
  title: "Verification Management",
  description:
    "System Administrator lookup reset for BVN verification.",
};

export default function VerificationManagementPage() {
  return <VerificationManagementView />;
}
