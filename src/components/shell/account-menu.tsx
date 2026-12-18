"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  ChevronDown,
  LogOut,
  Monitor,
  Moon,
  Sun,
  SunMoon,
  UserRound,
} from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { UserAvatar } from "@/components/shell/user-avatar";
import {
  PROTOTYPE_ROLE_PRESETS,
  clearPrototypeSession,
  switchPrototypeRole,
} from "@/features/auth/lib/prototype-session";
import type { AuthUser } from "@/features/auth/types";
import { cn } from "@/lib/utils";

const THEME_OPTIONS = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const;

export function AccountMenu({ user }: { user: AuthUser }) {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const activeTheme = theme ?? "system";
  const activeRolePreset =
    PROTOTYPE_ROLE_PRESETS.find((preset) => preset.user.role === user.role) ??
    PROTOTYPE_ROLE_PRESETS[0];

  function signOut() {
    clearPrototypeSession();
    router.replace("/sign-in");
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Account menu for ${user.displayName}`}
          className="inline-flex h-9 items-center gap-2 rounded-md border border-border bg-card px-1.5 text-[13px] font-medium text-foreground shadow-xs transition-colors hover:bg-secondary focus-visible:ring-[3px] focus-visible:ring-ring/20 focus-visible:outline-none"
        >
          <UserAvatar name={user.displayName} />
          <span className="hidden max-w-[9rem] truncate lg:block">
            {user.displayName}
          </span>
          <ChevronDown
            className="mr-1 hidden size-3.5 text-muted-foreground lg:block"
            aria-hidden="true"
          />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-[16rem]">
        <DropdownMenuLabel className="flex items-center gap-3 py-2.5">
          <UserAvatar name={user.displayName} className="size-9 text-[12px]" />
          <span className="min-w-0">
            <span className="block truncate text-[13px] font-semibold text-foreground">
              {user.displayName}
            </span>
            <span className="mt-0.5 block max-w-[10rem] truncate text-[11px] font-normal text-muted-foreground">
              {user.email}
            </span>
          </span>
        </DropdownMenuLabel>

        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/profile">
            <UserRound aria-hidden="true" />
            My Profile
          </Link>
        </DropdownMenuItem>

        <DropdownMenuSeparator />
        <DropdownMenuLabel
          id="account-theme-label"
          className="flex items-center gap-2 px-2.5 pt-1.5 pb-1.5 text-[10px] font-medium tracking-[0.1em] text-muted-foreground uppercase"
        >
          <SunMoon className="size-3.5" aria-hidden="true" />
          Theme
        </DropdownMenuLabel>

        <DropdownMenuRadioGroup
          value={activeTheme}
          onValueChange={setTheme}
          aria-labelledby="account-theme-label"
          className="mx-1 mb-1 grid grid-cols-3 gap-1"
        >
          {THEME_OPTIONS.map((option) => {
            const Icon = option.icon;

            return (
              <DropdownMenuRadioItem
                key={option.value}
                value={option.value}
                showIndicator={false}
                className={cn(
                  "justify-center px-1.5 py-2 text-[10px] font-medium",
                  "data-[state=checked]:bg-secondary data-[state=checked]:text-foreground data-[state=checked]:ring-1 data-[state=checked]:ring-border",
                  "[&_svg]:size-3.5",
                )}
              >
                <Icon aria-hidden="true" />
                {option.label}
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>

        <DropdownMenuSeparator />
        <DropdownMenuLabel
          id="account-role-label"
          className="px-2.5 pt-1.5 pb-1.5 text-[10px] font-medium tracking-[0.1em] text-muted-foreground uppercase"
        >
          Prototype role
        </DropdownMenuLabel>
        {PROTOTYPE_ROLE_PRESETS.map((preset) => (
          <DropdownMenuItem
            key={preset.id}
            onSelect={() => switchPrototypeRole(preset.id)}
            data-testid={`prototype-role-${preset.id}`}
            className="text-[12px]"
          >
            {preset.label}
            {activeRolePreset.id === preset.id ? (
              <span className="ml-auto text-[9px] font-medium text-muted-foreground">
                Current
              </span>
            ) : null}
          </DropdownMenuItem>
        ))}

        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={signOut}>
          <LogOut aria-hidden="true" />
          Sign Out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
