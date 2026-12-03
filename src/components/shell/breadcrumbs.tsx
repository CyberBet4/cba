"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";

import { getBreadcrumbs } from "@/config/navigation";
import { cn } from "@/lib/utils";

export function Breadcrumbs() {
  const pathname = usePathname();
  const items = getBreadcrumbs(pathname);

  if (items.length === 0) return null;

  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex min-w-0 items-center gap-1.5 text-[12px] leading-5 text-muted-foreground">
        {items.map((item, index) => (
          <li
            key={`${item.label}-${index}`}
            className="flex min-w-0 items-center gap-1.5"
          >
            {index > 0 ? (
              <ChevronRight
                className="size-3 shrink-0 text-muted-foreground/50"
                aria-hidden="true"
              />
            ) : null}
            {item.href ? (
              <Link
                href={item.href}
                className="truncate rounded-sm underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-none"
              >
                {item.label}
              </Link>
            ) : (
              <span
                aria-current={item.current ? "page" : undefined}
                className={cn(
                  "truncate",
                  item.current && "font-medium text-foreground",
                )}
              >
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
