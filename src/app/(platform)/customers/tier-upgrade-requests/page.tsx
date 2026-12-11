import type { Metadata } from "next";

import { TierUpgradeRequestsView } from "@/features/customer-management/components/tier-upgrade-requests-view";

export const metadata: Metadata = {
  title: "Tier Upgrade Requests",
  description:
    "Review customer and partner tier upgrade requests with independent document-level decisions.",
};

export default function TierUpgradeRequestsPage() {
  return <TierUpgradeRequestsView />;
}
