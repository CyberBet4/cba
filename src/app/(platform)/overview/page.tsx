import type { Metadata } from "next";

import { OverviewView } from "@/features/overview/components/overview-view";

export const metadata: Metadata = {
  title: "Overview",
  description:
    "The internal banking operations workspace for authorised PayRep staff.",
};

export default function OverviewPage() {
  return <OverviewView />;
}
