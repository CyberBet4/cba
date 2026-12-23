import type { Metadata } from "next";

import { StaffListView } from "@/features/user-management/components/staff-list-view";

export const metadata: Metadata = {
  title: "Staff Details",
  description: "Staff overview, roles, access, security and activity.",
};

export default async function StaffDetailPage({
  params,
}: {
  params: Promise<{ staffId: string }>;
}) {
  const { staffId } = await params;
  return <StaffListView initialStaffId={staffId} />;
}
