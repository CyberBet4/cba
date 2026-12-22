import type { Metadata } from "next";

import { PermissionsView } from "@/features/user-management/components/permissions-view";
import { routeMeta } from "@/config/navigation";

const meta = routeMeta["/user-management/permissions"];

export const metadata: Metadata = {
  title: meta.title,
  description: meta.description,
};

export default function PermissionsPage() {
  return <PermissionsView />;
}
