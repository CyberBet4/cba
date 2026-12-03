import { AppShell } from "@/components/shell/app-shell";

/**
 * Authenticated application shell. Route pages inside this group are rendered
 * only after the prototype session is available.
 */
export default function PlatformLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppShell>{children}</AppShell>;
}
