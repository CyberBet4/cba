"use client";

import { useMemo, useState } from "react";
import {
  Eye,
  KeyRound,
  MoreVertical,
  Pencil,
  Search,
  ShieldCheck,
  UserCheck,
  UserCog,
  UserX,
} from "lucide-react";

import { PageHeader } from "@/components/shell/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { useUserManagement } from "@/features/user-management/context/user-management-context";
import {
  getStaffAssignedRoles,
  formatRoleList,
} from "@/features/user-management/lib/user-management";
import {
  SortableTableHead,
  TableEmptyRow,
  TablePagination,
  type SortState,
} from "@/features/user-management/components/table-controls";
import { StaffAvatar } from "@/features/user-management/components/staff-avatar";
import {
  StaffDetailView,
  type StaffDetailAction,
} from "@/features/user-management/components/staff-detail-view";
import {
  MetricCard,
  StatusBadge,
} from "@/features/customer-details/components/shared";
import { formatDateTime } from "@/features/reporting/lib/format";
import type { StaffRecord } from "@/features/user-management/types";

const PAGE_SIZE = 8;

function staffSortValue(member: StaffRecord, key: string, roleCount: number) {
  if (key === "staff") return member.fullName.toLowerCase();
  if (key === "phone") return member.phone;
  if (key === "roles") return roleCount;
  if (key === "twoFactor") return member.twoFactorEnabled ? 1 : 0;
  if (key === "status") return member.status;
  if (key === "lastLogin") return member.lastLoginAt ? new Date(member.lastLoginAt).getTime() : 0;
  return member.fullName.toLowerCase();
}

export function StaffListView({
  initialStaffId = null,
}: {
  initialStaffId?: string | null;
}) {
  const { staff, roles } = useUserManagement();
  const [selectedStaffId, setSelectedStaffId] = useState<string | null>(
    initialStaffId,
  );
  const [staffAction, setStaffAction] = useState<StaffDetailAction>("view");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"all" | "active" | "inactive">("all");
  const [roleFilter, setRoleFilter] = useState("all");
  const [twoFactor, setTwoFactor] = useState<"all" | "enabled" | "not-enabled">("all");
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<SortState>({
    key: "staff",
    direction: "asc",
  });

  const counts = useMemo(
    () => ({
      total: staff.length,
      active: staff.filter((member) => member.status === "active").length,
      inactive: staff.filter((member) => member.status === "inactive").length,
    }),
    [staff],
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return staff.filter((member) => {
      if (status !== "all" && member.status !== status) return false;
      if (roleFilter === "unassigned") {
        if (member.roleIds.length > 0) return false;
      } else if (
        roleFilter !== "all" &&
        !member.roleIds.includes(roleFilter)
      ) {
        return false;
      }
      if (
        twoFactor === "enabled" &&
        !member.twoFactorEnabled
      ) {
        return false;
      }
      if (twoFactor === "not-enabled" && member.twoFactorEnabled) {
        return false;
      }
      if (
        query &&
        !`${member.fullName} ${member.email} ${member.phone}`
          .toLowerCase()
          .includes(query)
      ) {
        return false;
      }
      return true;
    });
  }, [staff, search, status, roleFilter, twoFactor]);

  const sorted = useMemo(() => {
    const roleById = new Map(roles.map((role) => [role.id, role]));
    return [...filtered].sort((left, right) => {
      const leftValue = staffSortValue(
        left,
        sort.key,
        getStaffAssignedRoles(roles, left).length,
      );
      const rightValue = staffSortValue(
        right,
        sort.key,
        getStaffAssignedRoles(roles, right).length,
      );
      const comparison =
        typeof leftValue === "number" && typeof rightValue === "number"
          ? leftValue - rightValue
          : String(leftValue).localeCompare(String(rightValue));
      if (comparison === 0) {
        return (roleById.get(left.roleIds[0] ?? "")?.name ?? "").localeCompare(
          roleById.get(right.roleIds[0] ?? "")?.name ?? "",
        );
      }
      return sort.direction === "asc" ? comparison : -comparison;
    });
  }, [filtered, sort, roles]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * PAGE_SIZE;
  const pageRows = sorted.slice(start, start + PAGE_SIZE);

  function changeSort(key: string) {
    setPage(1);
    setSort((current) =>
      current.key === key
        ? {
            key,
            direction: current.direction === "asc" ? "desc" : "asc",
          }
        : {
            key,
            direction:
              key === "lastLogin" || key === "roles" || key === "twoFactor"
                ? "desc"
                : "asc",
          },
    );
  }

  function openStaff(staffId: string, action: StaffDetailAction = "view") {
    setStaffAction(action);
    setSelectedStaffId(staffId);
  }

  function resetFilters() {
    setSearch("");
    setStatus("all");
    setRoleFilter("all");
    setTwoFactor("all");
    setPage(1);
  }

  const hasFilters =
    search.trim() !== "" ||
    status !== "all" ||
    roleFilter !== "all" ||
    twoFactor !== "all";

  return (
    <div className="space-y-5" data-testid="staff-directory">
      <PageHeader
        title="Staff"
        description="Staff accounts, role assignments and access status."
        actions={<Badge variant="warning">Illustrative data</Badge>}
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <MetricCard
          label="Total Staff"
          value={counts.total}
          testId="staff-metric-total"
        />
        <MetricCard
          label="Active Staff"
          value={counts.active}
          testId="staff-metric-active"
        />
        <MetricCard
          label="Inactive Staff"
          value={counts.inactive}
          testId="staff-metric-inactive"
        />
      </div>

      <Card data-testid="staff-directory-card">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>Staff directory</CardTitle>
            <span
              className="text-[10px] text-muted-foreground"
              data-testid="staff-count"
            >
              {filtered.length.toLocaleString("en-GB")} staff
            </span>
          </div>
        </CardHeader>
        <CardContent className="space-y-3 px-0 pb-0">
          <div className="grid gap-3 px-4 sm:grid-cols-2 xl:grid-cols-5">
            <div className="space-y-1.5 xl:col-span-2">
              <Label htmlFor="staff-search">Search</Label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="staff-search"
                  data-testid="staff-search"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Name, email or phone"
                  className="pl-8"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="staff-status-filter">Status</Label>
              <Select
                id="staff-status-filter"
                data-testid="staff-status-filter"
                value={status}
                onChange={(event) => {
                  setStatus(
                    event.target.value as "all" | "active" | "inactive",
                  );
                  setPage(1);
                }}
              >
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="staff-role-filter">Assigned role</Label>
              <Select
                id="staff-role-filter"
                data-testid="staff-role-filter"
                value={roleFilter}
                onChange={(event) => {
                  setRoleFilter(event.target.value);
                  setPage(1);
                }}
              >
                <option value="all">All roles</option>
                <option value="unassigned">No roles assigned</option>
                {roles.map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="staff-2fa-filter">2FA</Label>
              <Select
                id="staff-2fa-filter"
                data-testid="staff-2fa-filter"
                value={twoFactor}
                onChange={(event) => {
                  setTwoFactor(
                    event.target.value as
                      | "all"
                      | "enabled"
                      | "not-enabled",
                  );
                  setPage(1);
                }}
              >
                <option value="all">All 2FA statuses</option>
                <option value="enabled">Enabled</option>
                <option value="not-enabled">Not enabled</option>
              </Select>
            </div>
          </div>

          {hasFilters ? (
            <div className="flex justify-end px-4">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={resetFilters}
                data-testid="staff-clear-filters"
              >
                Clear filters
              </Button>
            </div>
          ) : null}

          <div className="overflow-x-auto">
            <Table
              className="min-w-[1020px] [&_td]:px-2 [&_th]:px-2"
              data-testid="staff-table"
            >
              <TableHeader>
                <TableRow>
                  <SortableTableHead
                    label="Staff"
                    sortKey="staff"
                    sort={sort}
                    onSort={changeSort}
                  />
                  <SortableTableHead
                    label="Phone"
                    sortKey="phone"
                    sort={sort}
                    onSort={changeSort}
                  />
                  <SortableTableHead
                    label="Assigned roles"
                    sortKey="roles"
                    sort={sort}
                    onSort={changeSort}
                  />
                  <SortableTableHead
                    label="2FA"
                    sortKey="twoFactor"
                    sort={sort}
                    onSort={changeSort}
                  />
                  <SortableTableHead
                    label="Status"
                    sortKey="status"
                    sort={sort}
                    onSort={changeSort}
                  />
                  <SortableTableHead
                    label="Last login"
                    sortKey="lastLogin"
                    sort={sort}
                    onSort={changeSort}
                  />
                  <th className="h-9 px-2 text-right align-bottom text-[10px] font-medium tracking-[0.06em] whitespace-normal text-muted-foreground uppercase">
                    Actions
                  </th>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageRows.length === 0 ? (
                  <TableEmptyRow
                    colSpan={7}
                    message="No staff match the current filters."
                  />
                ) : (
                  pageRows.map((member) => {
                    const assigned = formatRoleList(roles, member);
                    return (
                      <TableRow
                        key={member.id}
                        data-testid={`staff-row-${member.id}`}
                        data-staff-name={member.fullName}
                        data-staff-status={member.status}
                        tabIndex={0}
                        role="link"
                        aria-label={`View staff details for ${member.fullName}`}
                        onClick={() => openStaff(member.id)}
                        onKeyDown={(event) => {
                          if (event.target !== event.currentTarget) return;
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            openStaff(member.id);
                          }
                        }}
                        className="cursor-pointer focus-visible:ring-[2px] focus-visible:ring-ring/20 focus-visible:outline-none"
                      >
                        <TableCell>
                          <div className="flex min-w-0 items-center gap-2.5">
                            <StaffAvatar
                              staffId={member.id}
                              fullName={member.fullName}
                            />
                            <div className="min-w-0">
                              <p className="text-[11px] font-medium text-foreground">
                                {member.fullName}
                              </p>
                              <p className="mt-0.5 text-[9px] break-words text-muted-foreground">
                                {member.email}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-[10px] whitespace-nowrap text-muted-foreground">
                          {member.phone}
                        </TableCell>
                        <TableCell>
                          <div
                            className="flex flex-wrap items-center gap-1"
                            data-testid={`staff-roles-${member.id}`}
                          >
                            {assigned.visible.length === 0 ? (
                              <span className="text-[10px] text-muted-foreground">
                                No roles assigned
                              </span>
                            ) : (
                              <>
                                {assigned.visible.map((role) => (
                                  <Badge key={role.id} variant="outline">
                                    {role.name}
                                  </Badge>
                                ))}
                                {assigned.more > 0 ? (
                                  <Badge variant="muted">
                                    +{assigned.more}
                                  </Badge>
                                ) : null}
                              </>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <StatusBadge
                            tone={member.twoFactorEnabled ? "success" : "muted"}
                          >
                            {member.twoFactorEnabled
                              ? "Enabled"
                              : "Not enabled"}
                          </StatusBadge>
                        </TableCell>
                        <TableCell>
                          <StatusBadge
                            tone={
                              member.status === "active" ? "success" : "muted"
                            }
                          >
                            {member.status === "active" ? "Active" : "Inactive"}
                          </StatusBadge>
                        </TableCell>
                        <TableCell className="text-[10px] whitespace-nowrap text-muted-foreground">
                          {member.lastLoginAt
                            ? formatDateTime(member.lastLoginAt)
                            : "Never"}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  type="button"
                                  size="icon-sm"
                                  variant="ghost"
                                  aria-label={`Actions for staff member ${member.fullName}`}
                                  data-testid={`staff-actions-${member.id}`}
                                  onClick={(event) => event.stopPropagation()}
                                  onKeyDown={(event) => event.stopPropagation()}
                                  className="text-muted-foreground hover:bg-secondary hover:text-foreground data-[state=open]:bg-secondary data-[state=open]:text-foreground"
                                >
                                  <MoreVertical
                                    className="size-4"
                                    aria-hidden="true"
                                  />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent
                                align="end"
                                sideOffset={4}
                                collisionPadding={8}
                                className="w-56"
                                onClick={(event) => event.stopPropagation()}
                                onKeyDown={(event) => event.stopPropagation()}
                              >
                                <DropdownMenuItem
                                  onSelect={() => openStaff(member.id, "view")}
                                  data-testid={`view-staff-${member.id}`}
                                >
                                  <Eye aria-hidden="true" />
                                  View details
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onSelect={() => openStaff(member.id, "edit")}
                                  data-testid={`edit-staff-${member.id}`}
                                >
                                  <Pencil aria-hidden="true" />
                                  Edit staff
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onSelect={() => openStaff(member.id, "roles")}
                                  data-testid={`manage-roles-staff-${member.id}`}
                                >
                                  <UserCog aria-hidden="true" />
                                  Manage roles
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onSelect={() =>
                                    openStaff(member.id, "reset-password")
                                  }
                                  data-testid={`reset-password-staff-${member.id}`}
                                >
                                  <KeyRound aria-hidden="true" />
                                  Reset password
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onSelect={() =>
                                    openStaff(member.id, "authenticator")
                                  }
                                  data-testid={`setup-authenticator-staff-${member.id}`}
                                >
                                  <ShieldCheck aria-hidden="true" />
                                  Set up authenticator
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                {member.status === "active" ? (
                                  <DropdownMenuItem
                                    onSelect={() =>
                                      openStaff(member.id, "deactivate")
                                    }
                                    data-testid={`deactivate-staff-${member.id}`}
                                    className="text-destructive data-[highlighted]:bg-destructive-soft data-[highlighted]:text-destructive [&_svg]:text-destructive"
                                  >
                                    <UserX aria-hidden="true" />
                                    Deactivate staff
                                  </DropdownMenuItem>
                                ) : (
                                  <DropdownMenuItem
                                    onSelect={() =>
                                      openStaff(member.id, "activate")
                                    }
                                    data-testid={`activate-staff-${member.id}`}
                                  >
                                    <UserCheck aria-hidden="true" />
                                    Activate staff
                                  </DropdownMenuItem>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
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
            itemLabel="staff"
          />
        </CardContent>
      </Card>

      {selectedStaffId ? (
        <StaffDetailView
          key={`${selectedStaffId}-${staffAction}`}
          staffId={selectedStaffId}
          initialAction={staffAction}
          onClose={() => {
            setSelectedStaffId(null);
            setStaffAction("view");
          }}
        />
      ) : null}
    </div>
  );
}
