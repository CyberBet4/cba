import type { Metadata } from "next";

import { RoleDetailView } from "@/features/user-management/components/role-detail-view";

export const metadata: Metadata = {
  title: "Role Details",
  description: "Role details, permissions and assigned staff.",
};

export default async function RoleDetailPage({
  params,
}: {
  params: Promise<{ roleId: string }>;
}) {
  const { roleId } = await params;
  return <RoleDetailView roleId={roleId} />;
}
