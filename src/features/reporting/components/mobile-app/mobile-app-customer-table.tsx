"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Inbox,
  Search,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getMobileAppPlatformLabel } from "@/features/reporting/config/mobile-app";
import { formatDateTime, maskPhone } from "@/features/reporting/lib/format";
import type { MobileAppUser } from "@/features/reporting/lib/mobile-app-analytics";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 10;

type SortKey = "lastSeen" | "version";

function versionParts(version: string | null) {
  if (!version) return [-1];
  return version.split(".").map((part) => Number(part) || 0);
}

function compareVersions(left: string | null, right: string | null) {
  const leftParts = versionParts(left);
  const rightParts = versionParts(right);
  const length = Math.max(leftParts.length, rightParts.length);
  for (let index = 0; index < length; index += 1) {
    const difference = (leftParts[index] ?? 0) - (rightParts[index] ?? 0);
    if (difference !== 0) return difference;
  }
  return 0;
}

function VersionStatusBadge({ status }: { status: MobileAppUser["status"] }) {
  if (status === "latest") return <Badge variant="success">Latest</Badge>;
  if (status === "outdated") return <Badge variant="warning">Outdated</Badge>;
  return <Badge variant="muted">Unknown</Badge>;
}

function SortHeader({
  label,
  sortKey,
  activeSort,
  direction,
  onSort,
}: {
  label: string;
  sortKey: SortKey;
  activeSort: SortKey;
  direction: "asc" | "desc";
  onSort: (key: SortKey) => void;
}) {
  const active = activeSort === sortKey;
  const Icon = active
    ? direction === "asc"
      ? ArrowUp
      : ArrowDown
    : ArrowUpDown;

  return (
    <button
      type="button"
      onClick={() => onSort(sortKey)}
      className="inline-flex items-center gap-1.5 text-[10px] font-medium tracking-[0.08em] uppercase hover:text-foreground"
    >
      {label}
      <Icon
        className={cn("size-3", !active && "text-muted-foreground/50")}
        aria-hidden="true"
      />
    </button>
  );
}

export function MobileAppCustomerTable({ users }: { users: MobileAppUser[] }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [sortKey, setSortKey] = useState<SortKey>("lastSeen");
  const [direction, setDirection] = useState<"asc" | "desc">("desc");

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    const rows = query
      ? users.filter((user) =>
          [
            user.customerName,
            user.customerId,
            user.phone ?? "",
            user.phone ? maskPhone(user.phone) : "",
          ]
            .join(" ")
            .toLowerCase()
            .includes(query),
        )
      : users;

    return [...rows].sort((left, right) => {
      const result =
        sortKey === "lastSeen"
          ? new Date(left.lastSeenAt).getTime() -
            new Date(right.lastSeenAt).getTime()
          : compareVersions(left.version, right.version);
      return direction === "asc" ? result : -result;
    });
  }, [users, search, sortKey, direction]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * PAGE_SIZE;
  const pageRows = filtered.slice(start, start + PAGE_SIZE);

  function toggleSort(key: SortKey) {
    setPage(1);
    if (sortKey === key) {
      setDirection((current) => (current === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setDirection(key === "lastSeen" ? "desc" : "asc");
    }
  }

  function openProfile(user: MobileAppUser) {
    router.push(`/customers/${user.customerId}`);
  }

  return (
    <Card data-testid="mobile-app-customer-table">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle>App version customers</CardTitle>
          <span className="text-[10px] text-muted-foreground">
            {filtered.length.toLocaleString("en-GB")} matching customers
          </span>
        </div>
      </CardHeader>

      <div className="border-y border-border bg-muted/20 px-5 py-3 sm:px-6">
        <div className="max-w-md space-y-1.5">
          <Label htmlFor="mobile-app-customer-search">Search customers</Label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="mobile-app-customer-search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search name, customer ID or phone"
              className="pl-8"
            />
          </div>
        </div>
        <p className="mt-2 text-[9px] text-muted-foreground">
          Search applies to this table only. Page filters update the overview
          and this customer list together.
        </p>
      </div>

      <CardContent className="px-0 pb-0">
        <Table className="min-w-[1120px]">
          <TableHeader>
            <TableRow>
              <TableHead>Customer</TableHead>
              <TableHead>Customer ID</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>
                <SortHeader
                  label="App version"
                  sortKey="version"
                  activeSort={sortKey}
                  direction={direction}
                  onSort={toggleSort}
                />
              </TableHead>
              <TableHead>Platform</TableHead>
              <TableHead>Device model</TableHead>
              <TableHead>OS version</TableHead>
              <TableHead>
                <SortHeader
                  label="Last seen"
                  sortKey="lastSeen"
                  activeSort={sortKey}
                  direction={direction}
                  onSort={toggleSort}
                />
              </TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pageRows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="py-12">
                  <div className="flex flex-col items-center text-center">
                    <div className="flex size-10 items-center justify-center rounded-lg border border-border bg-muted text-muted-foreground">
                      <Inbox className="size-[18px]" aria-hidden="true" />
                    </div>
                    <p className="mt-3 text-[13px] font-medium text-foreground">
                      No app version customers match the current filters.
                    </p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      Adjust the date range, platform, version or status filter.
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              pageRows.map((user) => (
                <TableRow
                  key={user.customerId}
                  data-testid="mobile-app-customer-row"
                  data-customer-id={user.customerId}
                  data-platform={user.platform}
                  data-version={user.version ?? "unknown"}
                  data-status={user.status}
                  tabIndex={0}
                  role="link"
                  aria-label={`Open ${user.customerName} profile`}
                  onClick={() => openProfile(user)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      openProfile(user);
                    }
                  }}
                  className="cursor-pointer focus-visible:ring-[2px] focus-visible:ring-ring/20 focus-visible:outline-none"
                >
                  <TableCell className="text-[11px] font-medium">
                    {user.customerName}
                  </TableCell>
                  <TableCell className="font-mono text-[10px]">
                    {user.customerId}
                  </TableCell>
                  <TableCell className="text-[11px]">
                    {user.phone ? maskPhone(user.phone) : "Unavailable"}
                  </TableCell>
                  <TableCell className="text-[11px]">
                    {user.version ?? "Unknown"}
                  </TableCell>
                  <TableCell className="text-[11px]">
                    {getMobileAppPlatformLabel(user.platform)}
                  </TableCell>
                  <TableCell className="text-[11px]">
                    {user.deviceModel}
                  </TableCell>
                  <TableCell className="text-[11px]">
                    {user.osVersion}
                  </TableCell>
                  <TableCell className="text-[10px] whitespace-nowrap">
                    {formatDateTime(user.lastSeenAt)}
                  </TableCell>
                  <TableCell>
                    <VersionStatusBadge status={user.status} />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
          <TableCaption>
            Reporting-only customer list linked to the canonical customer
            profile. No duplicate customer records are created.
          </TableCaption>
        </Table>

        <div className="flex flex-col gap-3 border-t border-border px-5 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="text-[10px] text-muted-foreground">
            {filtered.length === 0
              ? "No customers"
              : `Showing ${start + 1}–${Math.min(
                  start + PAGE_SIZE,
                  filtered.length,
                )} of ${filtered.length.toLocaleString("en-GB")}`}
          </p>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={currentPage <= 1}
            >
              Previous
            </Button>
            <span className="min-w-[5.5rem] text-center text-[10px] text-muted-foreground">
              Page {currentPage} of {totalPages}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setPage((current) => Math.min(totalPages, current + 1))
              }
              disabled={currentPage >= totalPages}
            >
              Next
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
