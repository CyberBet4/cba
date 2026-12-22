"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";

import { PageHeader } from "@/components/shell/page-header";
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
import { Select } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatusBadge } from "@/features/customer-details/components/shared";
import { useUserManagement } from "@/features/user-management/context/user-management-context";
import {
  SortableTableHead,
  TableEmptyRow,
  TablePagination,
  type SortState,
} from "@/features/user-management/components/table-controls";
import { formatDateTime } from "@/features/reporting/lib/format";
import type { AccessActivityType } from "@/features/user-management/types";

const PAGE_SIZE = 10;

const ACTIVITY_TYPES: AccessActivityType[] = [
  "Staff role assigned",
  "Staff role removed",
  "Role permissions updated",
  "Staff activated",
  "Staff deactivated",
  "Authentication settings changed",
  "Password reset initiated",
];

export function AccessActivityView() {
  const { accessActivity, staff, roles } = useUserManagement();
  const [activityType, setActivityType] = useState<"all" | AccessActivityType>(
    "all",
  );
  const [administrator, setAdministrator] = useState("all");
  const [affected, setAffected] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<SortState>({
    key: "date",
    direction: "desc",
  });

  const administrators = useMemo(
    () =>
      [...new Set(accessActivity.map((event) => event.performedBy))].sort(
        (left, right) => left.localeCompare(right),
      ),
    [accessActivity],
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return accessActivity.filter((event) => {
      if (activityType !== "all" && event.action !== activityType) return false;
      if (administrator !== "all" && event.performedBy !== administrator)
        return false;
      if (affected !== "all" && `${event.affectedType}:${event.affectedId}` !== affected)
        return false;
      const dateKey = event.at.slice(0, 10);
      if (dateFrom && dateKey < dateFrom) return false;
      if (dateTo && dateKey > dateTo) return false;
      if (
        query &&
        !`${event.action} ${event.performedBy} ${event.affectedName}`
          .toLowerCase()
          .includes(query)
      ) {
        return false;
      }
      return true;
    });
  }, [
    accessActivity,
    activityType,
    administrator,
    affected,
    dateFrom,
    dateTo,
    search,
  ]);

  const sorted = useMemo(() => {
    return [...filtered].sort((left, right) => {
      let leftValue: string | number;
      let rightValue: string | number;
      if (sort.key === "activity") {
        leftValue = left.action;
        rightValue = right.action;
      } else if (sort.key === "performedBy") {
        leftValue = left.performedBy;
        rightValue = right.performedBy;
      } else if (sort.key === "affected") {
        leftValue = left.affectedName;
        rightValue = right.affectedName;
      } else if (sort.key === "outcome") {
        leftValue = left.outcome;
        rightValue = right.outcome;
      } else {
        leftValue = new Date(left.at).getTime();
        rightValue = new Date(right.at).getTime();
      }
      const comparison =
        typeof leftValue === "number" && typeof rightValue === "number"
          ? leftValue - rightValue
          : String(leftValue).localeCompare(String(rightValue));
      if (comparison !== 0) {
        return sort.direction === "asc" ? comparison : -comparison;
      }
      return left.id.localeCompare(right.id);
    });
  }, [filtered, sort]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * PAGE_SIZE;
  const pageRows = sorted.slice(start, start + PAGE_SIZE);

  function changeSort(key: string) {
    setPage(1);
    setSort((current) =>
      current.key === key
        ? { key, direction: current.direction === "asc" ? "desc" : "asc" }
        : { key, direction: key === "date" ? "desc" : "asc" },
    );
  }

  function clearFilters() {
    setActivityType("all");
    setAdministrator("all");
    setAffected("all");
    setDateFrom("");
    setDateTo("");
    setSearch("");
    setPage(1);
  }

  const hasFilters =
    activityType !== "all" ||
    administrator !== "all" ||
    affected !== "all" ||
    dateFrom !== "" ||
    dateTo !== "" ||
    search.trim() !== "";

  return (
    <div className="space-y-5" data-testid="access-activity-view">
      <PageHeader
        title="Access Activity"
        description="Illustrative staff and role access events. Production audit-log support is not connected."
        actions={<Badge variant="warning">Simulated audit data</Badge>}
      />

      <Card data-testid="access-activity-card">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>Access activity</CardTitle>
            <span
              className="text-[10px] text-muted-foreground"
              data-testid="access-activity-count"
            >
              {filtered.length.toLocaleString("en-GB")} events
            </span>
          </div>
        </CardHeader>
        <CardContent className="space-y-3 px-0 pb-0">
          <div className="grid gap-3 px-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="activity-search">Search</Label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="activity-search"
                  data-testid="activity-search"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Activity, administrator or record"
                  className="pl-8"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="activity-type-filter">Activity type</Label>
              <Select
                id="activity-type-filter"
                data-testid="activity-type-filter"
                value={activityType}
                onChange={(event) => {
                  setActivityType(
                    event.target.value as "all" | AccessActivityType,
                  );
                  setPage(1);
                }}
              >
                <option value="all">All activity types</option>
                {ACTIVITY_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="activity-admin-filter">Administrator</Label>
              <Select
                id="activity-admin-filter"
                data-testid="activity-admin-filter"
                value={administrator}
                onChange={(event) => {
                  setAdministrator(event.target.value);
                  setPage(1);
                }}
              >
                <option value="all">All administrators</option>
                {administrators.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="activity-affected-filter">Affected record</Label>
              <Select
                id="activity-affected-filter"
                data-testid="activity-affected-filter"
                value={affected}
                onChange={(event) => {
                  setAffected(event.target.value);
                  setPage(1);
                }}
              >
                <option value="all">All records</option>
                <optgroup label="Staff">
                  {staff.map((member) => (
                    <option
                      key={`staff:${member.id}`}
                      value={`staff:${member.id}`}
                    >
                      {member.fullName}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Roles">
                  {roles.map((role) => (
                    <option key={`role:${role.id}`} value={`role:${role.id}`}>
                      {role.name}
                    </option>
                  ))}
                </optgroup>
              </Select>
            </div>
          </div>
          <div className="grid max-w-md gap-3 px-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="activity-date-from">From</Label>
              <Input
                id="activity-date-from"
                data-testid="activity-date-from"
                type="date"
                value={dateFrom}
                onChange={(event) => {
                  setDateFrom(event.target.value);
                  setPage(1);
                }}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="activity-date-to">To</Label>
              <Input
                id="activity-date-to"
                data-testid="activity-date-to"
                type="date"
                value={dateTo}
                onChange={(event) => {
                  setDateTo(event.target.value);
                  setPage(1);
                }}
              />
            </div>
          </div>

          {hasFilters ? (
            <div className="flex justify-end px-4">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={clearFilters}
                data-testid="activity-clear-filters"
              >
                Clear filters
              </Button>
            </div>
          ) : null}

          <div className="overflow-x-auto">
            <Table
              className="min-w-[980px] [&_td]:px-2 [&_th]:px-2"
              data-testid="access-activity-table"
            >
              <TableHeader>
                <TableRow>
                  <SortableTableHead
                    label="Activity"
                    sortKey="activity"
                    sort={sort}
                    onSort={changeSort}
                  />
                  <SortableTableHead
                    label="Performed by"
                    sortKey="performedBy"
                    sort={sort}
                    onSort={changeSort}
                  />
                  <SortableTableHead
                    label="Affected record"
                    sortKey="affected"
                    sort={sort}
                    onSort={changeSort}
                  />
                  <SortableTableHead
                    label="Date"
                    sortKey="date"
                    sort={sort}
                    onSort={changeSort}
                  />
                  <SortableTableHead
                    label="Outcome"
                    sortKey="outcome"
                    sort={sort}
                    onSort={changeSort}
                  />
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageRows.length === 0 ? (
                  <TableEmptyRow
                    colSpan={5}
                    message="No activity matches the current filters."
                  />
                ) : (
                  pageRows.map((event) => (
                    <TableRow
                      key={event.id}
                      data-testid={`activity-row-${event.id}`}
                      data-activity-type={event.action}
                      data-outcome={event.outcome}
                    >
                      <TableCell className="text-[11px] font-medium">
                        {event.action}
                      </TableCell>
                      <TableCell className="text-[10px] text-muted-foreground">
                        {event.performedBy}
                      </TableCell>
                      <TableCell>
                        <p className="text-[10px] font-medium text-foreground">
                          {event.affectedName}
                        </p>
                        <p className="mt-0.5 text-[9px] text-muted-foreground">
                          {event.affectedType === "staff" ? "Staff" : "Role"}
                        </p>
                      </TableCell>
                      <TableCell className="text-[10px] whitespace-nowrap text-muted-foreground">
                        {formatDateTime(event.at)}
                      </TableCell>
                      <TableCell>
                        <StatusBadge
                          tone={
                            event.outcome === "success" ? "success" : "destructive"
                          }
                        >
                          {event.outcome === "success" ? "Success" : "Failure"}
                        </StatusBadge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
          <TablePagination
            page={currentPage}
            totalPages={totalPages}
            startIndex={start}
            pageSize={PAGE_SIZE}
            totalCount={sorted.length}
            onPageChange={setPage}
            itemLabel="events"
          />
        </CardContent>
      </Card>
    </div>
  );
}
