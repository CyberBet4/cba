"use client";

import { useMemo, useState } from "react";
import {
  Eye,
  MoreVertical,
  Pencil,
  Plus,
  Search,
  Settings2,
  Trash2,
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
  DeleteRoleDialog,
  RoleEditDialog,
} from "@/features/user-management/components/role-dialogs";
import { RoleCreateDrawer } from "@/features/user-management/components/role-create-drawer";
import { RoleDetailView } from "@/features/user-management/components/role-detail-view";
import { RolePermissionDialog } from "@/features/user-management/components/role-permission-dialog";
import {
  SortableTableHead,
  TableEmptyRow,
  TablePagination,
  type SortState,
} from "@/features/user-management/components/table-controls";
import {
  getCategoryPermissions,
  getRolePermissionCount,
  getRoleStaffCount,
} from "@/features/user-management/lib/user-management";
import { formatDate } from "@/features/reporting/lib/format";
import type { RoleRecord } from "@/features/user-management/types";

const PAGE_SIZE = 6;

export function RolesView({
  initialRoleId = null,
}: {
  initialRoleId?: string | null;
}) {
  const { roles, staff, permissions, permissionCategories } =
    useUserManagement();
  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(
    initialRoleId,
  );
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [assignmentFilter, setAssignmentFilter] = useState<
    "all" | "assigned" | "unassigned"
  >("all");
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<SortState>({
    key: "role",
    direction: "asc",
  });
  const [createOpen, setCreateOpen] = useState(false);
  const [permissionRole, setPermissionRole] = useState<RoleRecord | null>(null);
  const [editRole, setEditRole] = useState<RoleRecord | null>(null);
  const [deleteRole, setDeleteRole] = useState<RoleRecord | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const rolePermissionIdsForCategory = useMemo(() => {
    if (categoryFilter === "all") return null;
    return new Set(
      getCategoryPermissions(permissions, categoryFilter).map(
        (permission) => permission.id,
      ),
    );
  }, [categoryFilter, permissions]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return roles.filter((role) => {
      if (
        query &&
        !`${role.name} ${role.description}`.toLowerCase().includes(query)
      ) {
        return false;
      }
      if (rolePermissionIdsForCategory) {
        if (
          !role.permissionIds.some((id) =>
            rolePermissionIdsForCategory.has(id),
          )
        ) {
          return false;
        }
      }
      const staffCount = getRoleStaffCount(staff, role.id);
      if (assignmentFilter === "assigned" && staffCount === 0) return false;
      if (assignmentFilter === "unassigned" && staffCount > 0) return false;
      return true;
    });
  }, [
    roles,
    search,
    rolePermissionIdsForCategory,
    assignmentFilter,
    staff,
  ]);

  const sorted = useMemo(() => {
    return [...filtered].sort((left, right) => {
      let leftValue: string | number;
      let rightValue: string | number;
      if (sort.key === "role") {
        leftValue = left.name.toLowerCase();
        rightValue = right.name.toLowerCase();
      } else if (sort.key === "description") {
        leftValue = left.description.toLowerCase();
        rightValue = right.description.toLowerCase();
      } else if (sort.key === "permissions") {
        leftValue = getRolePermissionCount(left);
        rightValue = getRolePermissionCount(right);
      } else if (sort.key === "staff") {
        leftValue = getRoleStaffCount(staff, left.id);
        rightValue = getRoleStaffCount(staff, right.id);
      } else {
        leftValue = new Date(left.createdAt).getTime();
        rightValue = new Date(right.createdAt).getTime();
      }
      const comparison =
        typeof leftValue === "number" && typeof rightValue === "number"
          ? leftValue - rightValue
          : String(leftValue).localeCompare(String(rightValue));
      if (comparison !== 0) {
        return sort.direction === "asc" ? comparison : -comparison;
      }
      return left.name.localeCompare(right.name);
    });
  }, [filtered, sort, staff]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * PAGE_SIZE;
  const pageRows = sorted.slice(start, start + PAGE_SIZE);

  function notify(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(null), 3000);
  }

  function changeSort(key: string) {
    setPage(1);
    setSort((current) =>
      current.key === key
        ? { key, direction: current.direction === "asc" ? "desc" : "asc" }
        : {
            key,
            direction:
              key === "created"
                ? "desc"
                : key === "permissions" || key === "staff"
                  ? "desc"
                  : "asc",
          },
    );
  }

  return (
    <div className="space-y-5" data-testid="roles-view">
      <PageHeader
        title="Roles"
        description="Role definitions, permission counts and staff assignments."
        actions={
          <>
            <Badge variant="warning">Illustrative data</Badge>
            <Button
              type="button"
              onClick={() => setCreateOpen(true)}
              data-testid="create-role-button"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              Create Role
            </Button>
          </>
        }
      />

      <Card data-testid="roles-table-card">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>Roles</CardTitle>
            <span className="text-[10px] text-muted-foreground" data-testid="roles-count">
              {filtered.length.toLocaleString("en-GB")} roles
            </span>
          </div>
        </CardHeader>
        <CardContent className="space-y-3 px-0 pb-0">
          <div className="grid gap-3 px-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="space-y-1.5 xl:col-span-2">
              <Label htmlFor="role-search">Search</Label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="role-search"
                  data-testid="role-search"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Role name or description"
                  className="pl-8"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="role-category-filter">Permission category</Label>
              <Select
                id="role-category-filter"
                data-testid="role-category-filter"
                value={categoryFilter}
                onChange={(event) => {
                  setCategoryFilter(event.target.value);
                  setPage(1);
                }}
              >
                <option value="all">All categories</option>
                {permissionCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="role-assignment-filter">Staff assigned</Label>
              <Select
                id="role-assignment-filter"
                data-testid="role-assignment-filter"
                value={assignmentFilter}
                onChange={(event) => {
                  setAssignmentFilter(
                    event.target.value as "all" | "assigned" | "unassigned",
                  );
                  setPage(1);
                }}
              >
                <option value="all">All roles</option>
                <option value="assigned">Staff assigned</option>
                <option value="unassigned">No staff assigned</option>
              </Select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <Table
              className="min-w-[1040px] [&_td]:px-2 [&_th]:px-2"
              data-testid="roles-table"
            >
              <TableHeader>
                <TableRow>
                  <SortableTableHead
                    label="Role"
                    sortKey="role"
                    sort={sort}
                    onSort={changeSort}
                  />
                  <SortableTableHead
                    label="Description"
                    sortKey="description"
                    sort={sort}
                    onSort={changeSort}
                  />
                  <SortableTableHead
                    label="Permissions"
                    sortKey="permissions"
                    sort={sort}
                    onSort={changeSort}
                    align="right"
                  />
                  <SortableTableHead
                    label="Staff assigned"
                    sortKey="staff"
                    sort={sort}
                    onSort={changeSort}
                    align="right"
                  />
                  <SortableTableHead
                    label="Created"
                    sortKey="created"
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
                    colSpan={6}
                    message="No roles match the current filters."
                  />
                ) : (
                  pageRows.map((role) => (
                    <TableRow
                      key={role.id}
                      data-testid={`role-row-${role.id}`}
                      data-role-name={role.name}
                      data-permission-count={getRolePermissionCount(role)}
                      data-staff-count={getRoleStaffCount(staff, role.id)}
                      tabIndex={0}
                      role="link"
                      aria-label={`View role details for ${role.name}`}
                      onClick={() => setSelectedRoleId(role.id)}
                      onKeyDown={(event) => {
                        if (event.target !== event.currentTarget) return;
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          setSelectedRoleId(role.id);
                        }
                      }}
                      className="cursor-pointer focus-visible:ring-[2px] focus-visible:ring-ring/20 focus-visible:outline-none"
                    >
                      <TableCell className="text-[11px] font-medium">
                        {role.name}
                      </TableCell>
                      <TableCell className="max-w-[300px] text-[10px] text-muted-foreground">
                        {role.description}
                      </TableCell>
                      <TableCell className="text-right text-[11px] tabular-nums">
                        {getRolePermissionCount(role)}
                      </TableCell>
                      <TableCell className="text-right text-[11px] tabular-nums">
                        {getRoleStaffCount(staff, role.id)}
                      </TableCell>
                      <TableCell className="text-[10px] whitespace-nowrap text-muted-foreground">
                        {formatDate(role.createdAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                type="button"
                                size="icon-sm"
                                variant="ghost"
                                aria-label={`Actions for role ${role.name}`}
                                data-testid={`role-actions-${role.id}`}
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
                                onSelect={() => setSelectedRoleId(role.id)}
                                data-testid={`view-role-${role.id}`}
                              >
                                <Eye aria-hidden="true" />
                                View
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onSelect={() => setPermissionRole(role)}
                                data-testid={`configure-role-${role.id}`}
                              >
                                <Settings2 aria-hidden="true" />
                                Configure permissions
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onSelect={() => setEditRole(role)}
                                data-testid={`edit-role-${role.id}`}
                              >
                                <Pencil aria-hidden="true" />
                                Edit
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onSelect={() => setDeleteRole(role)}
                                data-testid={`delete-role-${role.id}`}
                                className="text-destructive data-[highlighted]:bg-destructive-soft data-[highlighted]:text-destructive [&_svg]:text-destructive"
                              >
                                <Trash2 aria-hidden="true" />
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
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
            itemLabel="roles"
          />
        </CardContent>
      </Card>

      {createOpen ? (
        <RoleCreateDrawer
          onClose={() => setCreateOpen(false)}
          onCreated={(message) => {
            setSearch("");
            setCategoryFilter("all");
            setAssignmentFilter("all");
            setPage(1);
            setSort({ key: "created", direction: "desc" });
            notify(message);
          }}
        />
      ) : null}

      {selectedRoleId ? (
        <RoleDetailView
          key={selectedRoleId}
          roleId={selectedRoleId}
          onClose={() => setSelectedRoleId(null)}
          onDeleted={() => {
            setSelectedRoleId(null);
            notify("Role deleted.");
          }}
        />
      ) : null}

      {permissionRole ? (
        <RolePermissionDialog
          key={permissionRole.id}
          roleId={permissionRole.id}
          onClose={() => setPermissionRole(null)}
          onSaved={notify}
        />
      ) : null}
      {editRole ? (
        <RoleEditDialog
          key={editRole.id}
          role={editRole}
          onClose={() => setEditRole(null)}
        />
      ) : null}
      {deleteRole ? (
        <DeleteRoleDialog
          key={deleteRole.id}
          role={deleteRole}
          onClose={() => setDeleteRole(null)}
          onDeleted={() => notify("Role deleted.")}
        />
      ) : null}

      {toast ? (
        <div
          role="status"
          data-testid="user-management-toast"
          className="fixed right-4 bottom-4 z-[70] max-w-sm rounded-lg border border-border bg-card px-4 py-3 text-[11px] text-foreground shadow-lg"
        >
          {toast}
        </div>
      ) : null}
    </div>
  );
}
