import type { Metadata } from "next";

import { RolesView } from "@/features/user-management/components/roles-view";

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
  return <RolesView initialRoleId={roleId} />;
}
