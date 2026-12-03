"use client";

import { useRef, useState } from "react";
import { Activity, Banknote, Ticket } from "lucide-react";

import { cn } from "@/lib/utils";

const TABS = [
  {
    id: "tickets",
    label: "Tickets",
    icon: Ticket,
    emptyTitle: "Ticket list is not connected",
    emptyDescription:
      "The profile summary uses prototype counts. Individual tickets will appear after the QA walkthrough confirms the data source.",
  },
  {
    id: "activity",
    label: "Activity Logs",
    icon: Activity,
    emptyTitle: "Activity logs are not connected",
    emptyDescription:
      "Activity history is preserved as an observed tab but has not been implemented in this prototype.",
  },
  {
    id: "loans",
    label: "Loans",
    icon: Banknote,
    emptyTitle: "Loan data is not connected",
    emptyDescription:
      "The Loans tab is preserved from the observed staff profile. No loan data or workflows have been added.",
  },
] as const;

type TabId = (typeof TABS)[number]["id"];

export function ProfileTabs() {
  const [activeTab, setActiveTab] = useState<TabId>("tickets");
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  function handleKeyDown(
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    let nextIndex: number | undefined;

    if (event.key === "ArrowRight") {
      nextIndex = (index + 1) % TABS.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (index - 1 + TABS.length) % TABS.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = TABS.length - 1;
    }

    if (nextIndex === undefined) return;
    event.preventDefault();
    setActiveTab(TABS[nextIndex].id);
    tabRefs.current[nextIndex]?.focus();
  }

  return (
    <div>
      <div
        role="tablist"
        aria-label="Staff profile sections"
        className="flex gap-1 overflow-x-auto border-b border-border px-5"
      >
        {TABS.map((tab, index) => {
          const selected = activeTab === tab.id;
          const Icon = tab.icon;

          return (
            <button
              key={tab.id}
              ref={(element) => {
                tabRefs.current[index] = element;
              }}
              type="button"
              role="tab"
              id={`profile-tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`profile-panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className={cn(
                "relative -mb-px flex shrink-0 items-center gap-2 border-b-2 px-3 py-3.5 text-[13px] font-medium transition-colors",
                "focus-visible:ring-[3px] focus-visible:ring-ring/20 focus-visible:outline-none",
                selected
                  ? "border-foreground text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="size-3.5" aria-hidden="true" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {TABS.map((tab) => {
        const selected = activeTab === tab.id;
        const Icon = tab.icon;

        return (
          <div
            key={tab.id}
            role="tabpanel"
            id={`profile-panel-${tab.id}`}
            aria-labelledby={`profile-tab-${tab.id}`}
            tabIndex={selected ? 0 : undefined}
            hidden={!selected}
            className="p-5 focus-visible:outline-none sm:p-6"
          >
            <div className="flex flex-col items-center rounded-lg border border-dashed border-border-strong bg-surface-sunken px-6 py-12 text-center">
              <div className="flex size-10 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground">
                <Icon className="size-[18px]" aria-hidden="true" />
              </div>
              <p className="mt-4 text-[13px] font-medium text-foreground">
                {tab.emptyTitle}
              </p>
              <p className="mt-1 max-w-sm text-[12px] leading-5 text-muted-foreground">
                {tab.emptyDescription}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
