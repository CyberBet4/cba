import type { Metadata } from "next";

import { RolesView } from "@/features/user-management/components/roles-view";
import { routeMeta } from "@/config/navigation";

const meta = routeMeta["/user-management/roles"];

export const metadata: Metadata = {
  title: meta.title,
  description: meta.description,
};

export default function RolesPage() {
  return <RolesView />;
}
