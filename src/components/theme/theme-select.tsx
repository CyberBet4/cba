"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

import { useHydrated } from "@/hooks/use-hydrated";
import { cn } from "@/lib/utils";

const THEME_OPTIONS = [
  { value: "light", label: "Light theme", icon: Sun },
  { value: "dark", label: "Dark theme", icon: Moon },
  { value: "system", label: "System theme", icon: Monitor },
] as const;

/**
 * Compact three-way theme control. The active state is only applied after
 * hydration so server and client markup agree; next-themes has already
 * applied the correct theme class before paint.
 */
export function ThemeSelect({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();
  const hydrated = useHydrated();
  const activeTheme = hydrated ? theme : undefined;

  return (
    <div
      role="group"
      aria-label="Color theme"
      className={cn(
        "inline-flex items-center gap-0.5 rounded-md border border-border bg-card p-0.5 shadow-xs",
        className,
      )}
    >
      {THEME_OPTIONS.map(({ value, label, icon: Icon }) => {
        const isActive = activeTheme === value;

        return (
          <button
            key={value}
            type="button"
            onClick={() => setTheme(value)}
            aria-label={label}
            aria-pressed={isActive}
            title={label}
            className={cn(
              "inline-flex size-7 items-center justify-center rounded-[5px] text-muted-foreground",
              "transition-colors duration-150 hover:bg-secondary hover:text-foreground",
              "focus-visible:ring-[2px] focus-visible:ring-ring/30 focus-visible:outline-none",
              isActive && "bg-secondary text-foreground shadow-xs ring-1 ring-border",
            )}
          >
            <Icon className="size-3.5" aria-hidden="true" />
          </button>
        );
      })}
    </div>
  );
}
