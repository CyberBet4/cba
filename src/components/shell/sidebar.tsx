"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, ShieldCheck, X } from "lucide-react";

import { PayrepBrand, PayrepMark } from "@/components/brand/payrep-brand";
import {
  isNavGroup,
  navigationSections,
  type NavGroup,
  type NavLink,
} from "@/config/navigation";
import { cn } from "@/lib/utils";

interface SidebarProps {
  id: string;
  idPrefix: string;
  collapsed?: boolean;
  onExpandSidebar?: () => void;
  onNavigate?: () => void;
  onClose?: () => void;
}

function isActiveRoute(pathname: string, href: string) {
  // The Platform Overview landing route must not stay active on every nested
  // reporting page such as /reports/transactions or /reports/commissions.
  if (href === "/reports") return pathname === "/reports";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function groupHasActiveChild(pathname: string, group: NavGroup) {
  return group.children.some((child) => isActiveRoute(pathname, child.href));
}

export function Sidebar({
  id,
  idPrefix,
  collapsed = false,
  onExpandSidebar,
  onNavigate,
  onClose,
}: SidebarProps) {
  const pathname = usePathname();
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  function toggleGroup(group: NavGroup) {
    if (collapsed) {
      onExpandSidebar?.();
      setOpenGroups((current) => ({ ...current, [group.id]: true }));
      return;
    }

    const active = groupHasActiveChild(pathname, group);
    setOpenGroups((current) => ({
      ...current,
      [group.id]: !(current[group.id] ?? active),
    }));
  }

  function renderLink(item: NavLink) {
    const active = isActiveRoute(pathname, item.href);
    const Icon = item.icon;

    return (
      <li key={item.href}>
        <Link
          href={item.href}
          onClick={onNavigate}
          aria-current={active ? "page" : undefined}
          title={collapsed ? item.label : undefined}
          className={cn(
            "group relative flex h-9 items-center gap-2.5 rounded-md px-3 text-[13px] font-medium transition-colors",
            "focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none",
            collapsed && "justify-center px-0",
            active
              ? "bg-white/10 text-white"
              : "text-white/60 hover:bg-white/5 hover:text-white",
          )}
        >
          {active ? (
            <span
              aria-hidden="true"
              className="absolute top-1/2 left-0 h-4 w-[2px] -translate-y-1/2 rounded-full bg-primary"
            />
          ) : null}
          <Icon
            className={cn(
              "size-4 shrink-0",
              active
                ? "text-white"
                : "text-white/45 group-hover:text-white/80",
            )}
            aria-hidden="true"
          />
          {!collapsed ? (
            <span className="truncate">{item.label}</span>
          ) : (
            <span className="sr-only">{item.label}</span>
          )}
        </Link>
      </li>
    );
  }

  function renderGroup(group: NavGroup) {
    const active = groupHasActiveChild(pathname, group);
    const open = openGroups[group.id] ?? active;
    const Icon = group.icon;

    return (
      <li key={group.id}>
        <button
          type="button"
          onClick={() => toggleGroup(group)}
          aria-expanded={!collapsed && open}
          aria-controls={
            !collapsed ? `${idPrefix}-group-${group.id}` : undefined
          }
          title={collapsed ? group.label : undefined}
          className={cn(
            "group flex h-9 w-full items-center gap-2.5 rounded-md px-3 text-[13px] font-medium transition-colors",
            "focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none",
            collapsed && "justify-center px-0",
            active
              ? "text-white"
              : "text-white/60 hover:bg-white/5 hover:text-white",
          )}
        >
          <Icon
            className={cn(
              "size-4 shrink-0",
              active
                ? "text-white"
                : "text-white/45 group-hover:text-white/80",
            )}
            aria-hidden="true"
          />
          {!collapsed ? (
            <>
              <span className="flex-1 truncate text-left">{group.label}</span>
              <ChevronDown
                className={cn(
                  "size-3.5 shrink-0 text-white/35 transition-transform duration-150",
                  open && "rotate-180",
                )}
                aria-hidden="true"
              />
            </>
          ) : (
            <span className="sr-only">{group.label}</span>
          )}
        </button>

        {!collapsed && open ? (
          <ul
            id={`${idPrefix}-group-${group.id}`}
            className="mt-1 ml-[1.45rem] space-y-0.5 border-l border-white/10 pl-2.5"
          >
            {group.children.map((child) => {
              const childActive = isActiveRoute(pathname, child.href);

              return (
                <li key={child.href}>
                  <Link
                    href={child.href}
                    onClick={onNavigate}
                    aria-current={childActive ? "page" : undefined}
                    className={cn(
                      "relative flex h-8 items-center gap-2 rounded-md px-2.5 text-[12.5px] transition-colors",
                      "focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none",
                      childActive
                        ? "bg-white/10 font-medium text-white"
                        : "text-white/50 hover:bg-white/5 hover:text-white",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "size-1 shrink-0 rounded-full",
                        childActive ? "bg-primary" : "bg-white/25",
                      )}
                    />
                    <span className="truncate">{child.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : null}
      </li>
    );
  }

  return (
    <aside
      id={id}
      data-collapsed={collapsed}
      className="flex h-full flex-col bg-navy-950 text-white"
    >
      <div
        className={cn(
          "flex h-16 shrink-0 items-center gap-2 border-b border-white/10",
          collapsed ? "justify-center px-1" : "px-4",
        )}
      >
        <Link
          href="/overview"
          onClick={onNavigate}
          aria-label="PayRep CBA overview"
          className="rounded-md focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none"
        >
          {collapsed ? <PayrepMark priority /> : <PayrepBrand inverted />}
        </Link>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="ml-auto inline-flex size-8 items-center justify-center rounded-md text-white/60 transition-colors hover:bg-white/5 hover:text-white focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <nav
        aria-label="Primary"
        className="flex-1 overflow-y-auto px-2 py-4"
      >
        {navigationSections.map((section, sectionIndex) => (
          <div key={section.label} className="mb-4">
            {!collapsed ? (
              <p className="px-3 pb-2 text-[10px] font-medium tracking-[0.16em] text-white/50 uppercase">
                {section.label}
              </p>
            ) : sectionIndex > 0 ? (
              <div
                aria-hidden="true"
                className="mx-2 mb-2 border-t border-white/10"
              />
            ) : null}

            <ul className="space-y-0.5">
              {section.items.map((item) =>
                isNavGroup(item) ? renderGroup(item) : renderLink(item),
              )}
            </ul>
          </div>
        ))}
      </nav>

      <div
        className={cn(
          "shrink-0 border-t border-white/10",
          collapsed ? "flex justify-center py-4" : "px-4 py-4",
        )}
      >
        {collapsed ? (
          <span
            className="inline-flex size-7 items-center justify-center text-white/50"
            title="Authorised personnel only"
          >
            <ShieldCheck className="size-4" aria-hidden="true" />
            <span className="sr-only">Authorised personnel only</span>
          </span>
        ) : (
          <div className="space-y-2">
            <p className="flex items-center gap-2 text-[10px] text-white/45">
              <ShieldCheck className="size-3 shrink-0" aria-hidden="true" />
              Authorised personnel only
            </p>
            <p className="text-[10px] text-white/40">
              Internal workspace · Prototype
            </p>
          </div>
        )}
      </div>
    </aside>
  );
}
