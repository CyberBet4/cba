"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { MobileNavigation } from "@/components/shell/mobile-navigation";
import { Sidebar } from "@/components/shell/sidebar";
import { TopNavigation } from "@/components/shell/top-navigation";
import { Spinner } from "@/components/ui/spinner";
import { usePrototypeSession } from "@/features/auth/hooks/use-prototype-session";
import { useHydrated } from "@/hooks/use-hydrated";
import { cn } from "@/lib/utils";

export function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const session = usePrototypeSession();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (hydrated && !session) {
      router.replace("/sign-in");
    }
  }, [hydrated, session, router]);

  if (!hydrated || !session) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-background">
        <p
          className="flex items-center gap-2 text-sm text-muted-foreground"
          role="status"
          aria-live="polite"
        >
          <Spinner />
          Loading workspace…
        </p>
      </div>
    );
  }

  return (
    <div className="flex min-h-svh w-full bg-background">
      <div
        className={cn(
          "sticky top-0 hidden h-svh shrink-0 border-r border-white/10 transition-[width] duration-200 ease-out md:block",
          collapsed ? "w-[4.75rem]" : "w-64",
        )}
      >
        <Sidebar
          id="app-sidebar"
          idPrefix="sidebar"
          collapsed={collapsed}
          onExpandSidebar={() => setCollapsed(false)}
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <TopNavigation
          user={session.user}
          collapsed={collapsed}
          onToggleCollapsed={() => setCollapsed((current) => !current)}
          onOpenMobileNavigation={() => setMobileOpen(true)}
        />
        <main className="flex-1">
          <div className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
            {children}
          </div>
        </main>
      </div>

      <MobileNavigation open={mobileOpen} onOpenChange={setMobileOpen} />
    </div>
  );
}
