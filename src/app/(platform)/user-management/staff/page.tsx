import type { Metadata } from "next";

import { StaffListView } from "@/features/user-management/components/staff-list-view";
import { routeMeta } from "@/config/navigation";

const meta = routeMeta["/user-management/staff"];

export const metadata: Metadata = {
  title: meta.title,
  description: meta.description,
};

export default function StaffPage() {
  return <StaffListView />;
}
