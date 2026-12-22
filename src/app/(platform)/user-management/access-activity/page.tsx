import type { Metadata } from "next";

import { AccessActivityView } from "@/features/user-management/components/access-activity-view";
import { routeMeta } from "@/config/navigation";

const meta = routeMeta["/user-management/access-activity"];

export const metadata: Metadata = {
  title: meta.title,
  description: meta.description,
};

export default function AccessActivityPage() {
  return <AccessActivityView />;
}
