import type { Metadata } from "next";

import { StaffDetailView } from "@/features/user-management/components/staff-detail-view";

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
  return <StaffDetailView staffId={staffId} />;
}
