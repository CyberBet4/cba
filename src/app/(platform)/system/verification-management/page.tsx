import type { Metadata } from "next";

import { VerificationManagementView } from "@/features/customer-details/components/verification-management-view";

export const metadata: Metadata = {
  title: "Verification Management",
  description:
    "System Administrator reset of BVN verification attempts on behalf of an administrator.",
};

export default function VerificationManagementPage() {
  return <VerificationManagementView />;
}
