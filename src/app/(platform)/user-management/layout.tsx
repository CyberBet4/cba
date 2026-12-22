import type { ReactNode } from "react";

import { UserManagementProvider } from "@/features/user-management/context/user-management-context";

export default function UserManagementLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <UserManagementProvider>{children}</UserManagementProvider>;
}
