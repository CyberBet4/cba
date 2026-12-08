import type { Metadata } from "next";

import { OverviewView } from "@/features/overview/components/overview-view";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Platform-wide performance overview",
};

export default function OverviewPage() {
  return <OverviewView />;
}
