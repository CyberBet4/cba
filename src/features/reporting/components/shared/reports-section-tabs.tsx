import Link from "next/link";
import {
  Activity,
  BadgeDollarSign,
  BarChart3,
  LayoutDashboard,
  Smartphone,
} from "lucide-react";

import { cn } from "@/lib/utils";

const REPORT_TABS = [
  {
    id: "overview",
    label: "Platform Overview",
    href: "/reports",
    icon: LayoutDashboard,
  },
  {
    id: "transactions",
    label: "Transaction Reports",
    href: "/reports/transactions",
    icon: BarChart3,
  },
  {
    id: "commissions",
    label: "Commission Report",
    href: "/reports/commissions",
    icon: BadgeDollarSign,
  },
  {
    id: "mobile-app-versions",
    label: "Mobile App Versions",
    href: "/reports/mobile-app-versions",
    icon: Smartphone,
  },
  {
    id: "provider-performance",
    label: "Provider Performance",
    href: "/reports/provider-performance",
    icon: Activity,
  },
] as const;

export function ReportsSectionTabs({
  activeTab,
}: {
  activeTab: (typeof REPORT_TABS)[number]["id"];
}) {
  return (
    <nav
      aria-label="Reports sections"
      data-testid="reports-section-tabs"
      className="flex gap-1 overflow-x-auto border-b border-border"
    >
      {REPORT_TABS.map((tab) => {
        const selected = tab.id === activeTab;
        const Icon = tab.icon;

        return (
          <Link
            key={tab.id}
            href={tab.href}
            aria-current={selected ? "page" : undefined}
            data-testid={`reports-tab-${tab.id}`}
            data-active={selected}
            className={cn(
              "relative -mb-px flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-[13px] font-medium transition-colors",
              "focus-visible:ring-[3px] focus-visible:ring-ring/20 focus-visible:outline-none",
              selected
                ? "border-foreground text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className="size-3.5" aria-hidden="true" />
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
