import type { Metadata } from "next";

import { PermissionCategoriesView } from "@/features/user-management/components/permission-categories-view";
import { routeMeta } from "@/config/navigation";

const meta = routeMeta["/user-management/permission-categories"];

export const metadata: Metadata = {
  title: meta.title,
  description: meta.description,
};

export default function PermissionCategoriesPage() {
  return <PermissionCategoriesView />;
}
