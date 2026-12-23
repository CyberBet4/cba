"use client";

import { useMemo, useState } from "react";
import { Eye, Pencil, Plus, Search } from "lucide-react";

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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  useAnimatedDialogClose,
} from "@/components/ui/dialog";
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
import {
  Field,
  SectionCard,
  SideDrawer,
} from "@/features/customer-details/components/shared";
import { useUserManagement } from "@/features/user-management/context/user-management-context";
import { PermissionCreateDialog } from "@/features/user-management/components/permission-create-dialog";
import {
  getRolesUsingPermission,
} from "@/features/user-management/lib/user-management";
import {
  SortableTableHead,
  TableEmptyRow,
  TablePagination,
  type SortState,
} from "@/features/user-management/components/table-controls";
import { formatDate } from "@/features/reporting/lib/format";
import type { PermissionRecord } from "@/features/user-management/types";

const PAGE_SIZE = 12;

function EditPermissionDialog({
  permission,
  onClose,
}: {
  permission: PermissionRecord;
  onClose: () => void;
}) {
  const { permissionCategories, updatePermission } = useUserManagement();
  const [name, setName] = useState(permission.name);
  const [categoryId, setCategoryId] = useState(permission.categoryId);
  const [error, setError] = useState<string | null>(null);
  const dialog = useAnimatedDialogClose(onClose);

  function submit() {
    const result = updatePermission(permission.id, { name, categoryId });
    if (!result.ok) {
      setError(result.error ?? "Permission could not be updated.");
      return;
    }
    dialog.requestClose();
  }

  return (
    <Dialog open={dialog.open} onOpenChange={dialog.onOpenChange}>
      <DialogContent data-testid="edit-permission-dialog">
        <DialogTitle>Edit permission</DialogTitle>
        <DialogDescription>
          Update the permission name or category. The technical key is fixed.
        </DialogDescription>
        <div className="mt-4 space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="edit-permission-name">Permission name</Label>
            <Input
              id="edit-permission-name"
              data-testid="edit-permission-name"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setError(null);
              }}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="edit-permission-key">Permission key</Label>
            <Input
              id="edit-permission-key"
              data-testid="edit-permission-key"
              value={permission.key}
              readOnly
              disabled
              className="font-mono"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="edit-permission-category">Category</Label>
            <Select
              id="edit-permission-category"
              data-testid="edit-permission-category"
              value={categoryId}
              onChange={(event) => {
                setCategoryId(event.target.value);
                setError(null);
              }}
            >
              {permissionCategories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
          </div>
          {error ? (
            <p
              className="text-[10px] font-medium text-destructive"
              role="alert"
              data-testid="edit-permission-error"
            >
              {error}
            </p>
          ) : null}
        </div>
        <div className="mt-5 flex justify-end gap-2 border-t border-border pt-4">
          <Button
            type="button"
            variant="secondary"
            onClick={() => dialog.requestClose()}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={submit}
            data-testid="confirm-edit-permission"
          >
            Save changes
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function PermissionsView() {
  const { permissions, permissionCategories, roles } = useUserManagement();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<SortState>({
    key: "permission",
    direction: "asc",
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [editPermission, setEditPermission] = useState<PermissionRecord | null>(
    null,
  );
  const [toast, setToast] = useState<string | null>(null);

  const categoryById = useMemo(
    () => new Map(permissionCategories.map((category) => [category.id, category])),
    [permissionCategories],
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return permissions.filter((permission) => {
      if (categoryFilter !== "all" && permission.categoryId !== categoryFilter)
        return false;
      if (
        query &&
        !`${permission.name} ${permission.key}`
          .toLowerCase()
          .includes(query)
      ) {
        return false;
      }
      return true;
    });
  }, [permissions, search, categoryFilter]);

  const sorted = useMemo(() => {
    return [...filtered].sort((left, right) => {
      let leftValue: string | number;
      let rightValue: string | number;
      if (sort.key === "permission") {
        leftValue = left.name.toLowerCase();
        rightValue = right.name.toLowerCase();
      } else if (sort.key === "key") {
        leftValue = left.key;
        rightValue = right.key;
      } else if (sort.key === "category") {
        leftValue = (
          categoryById.get(left.categoryId)?.name ?? ""
        ).toLowerCase();
        rightValue = (
          categoryById.get(right.categoryId)?.name ?? ""
        ).toLowerCase();
      } else if (sort.key === "created") {
        leftValue = new Date(left.createdAt).getTime();
        rightValue = new Date(right.createdAt).getTime();
      } else {
        leftValue = getRolesUsingPermission(roles, left.id).length;
        rightValue = getRolesUsingPermission(roles, right.id).length;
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
  }, [filtered, sort, roles, categoryById]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * PAGE_SIZE;
  const pageRows = sorted.slice(start, start + PAGE_SIZE);
  const selected = selectedId
    ? permissions.find((permission) => permission.id === selectedId) ?? null
    : null;
  const selectedRoles = selected
    ? getRolesUsingPermission(roles, selected.id)
    : [];

  function changeSort(key: string) {
    setPage(1);
    setSort((current) =>
      current.key === key
        ? { key, direction: current.direction === "asc" ? "desc" : "asc" }
        : { key, direction: key === "roles" ? "desc" : "asc" },
    );
  }

  return (
    <div className="space-y-5" data-testid="permissions-view">
      <PageHeader
        title="Permissions"
        description="Permission catalogue and role usage."
        actions={
          <>
            <Badge variant="warning">Illustrative data</Badge>
            <Button
              type="button"
              onClick={() => setCreateOpen(true)}
              data-testid="create-permission-button"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              Create Permission
            </Button>
          </>
        }
      />

      <Card data-testid="permissions-card">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>Permissions</CardTitle>
            <span
              className="text-[10px] text-muted-foreground"
              data-testid="permissions-count"
            >
              {filtered.length.toLocaleString("en-GB")} permissions
            </span>
          </div>
        </CardHeader>
        <CardContent className="space-y-3 px-0 pb-0">
          <div className="grid gap-3 px-4 sm:grid-cols-2 xl:grid-cols-3">
            <div className="space-y-1.5 xl:col-span-2">
              <Label htmlFor="permissions-search">Search</Label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="permissions-search"
                  data-testid="permissions-search"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Permission name or key"
                  className="pl-8"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="permissions-category-filter">Category</Label>
              <Select
                id="permissions-category-filter"
                data-testid="permissions-category-filter"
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
          </div>

          <div className="overflow-x-auto">
            <Table
              className="min-w-[940px] [&_td]:px-2 [&_th]:px-2"
              data-testid="permissions-table"
            >
              <TableHeader>
                <TableRow>
                  <SortableTableHead
                    label="Permission"
                    sortKey="permission"
                    sort={sort}
                    onSort={changeSort}
                  />
                  <SortableTableHead
                    label="Permission key"
                    sortKey="key"
                    sort={sort}
                    onSort={changeSort}
                  />
                  <SortableTableHead
                    label="Category"
                    sortKey="category"
                    sort={sort}
                    onSort={changeSort}
                  />
                  <SortableTableHead
                    label="Roles using it"
                    sortKey="roles"
                    sort={sort}
                    onSort={changeSort}
                    align="right"
                  />
                  <th className="h-9 px-2 text-right align-bottom text-[10px] font-medium tracking-[0.06em] whitespace-normal text-muted-foreground uppercase">
                    Actions
                  </th>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageRows.length === 0 ? (
                  <TableEmptyRow
                    colSpan={5}
                    message="No permissions match the current filters."
                  />
                ) : (
                  pageRows.map((permission) => (
                    <TableRow
                      key={permission.id}
                      data-testid={`permission-table-row-${permission.id}`}
                      data-permission-name={permission.name}
                      data-permission-key={permission.key}
                    >
                      <TableCell className="text-[11px] font-medium">
                        {permission.name}
                      </TableCell>
                      <TableCell className="font-mono text-[10px] text-muted-foreground">
                        {permission.key}
                      </TableCell>
                      <TableCell className="text-[10px] text-muted-foreground">
                        {categoryById.get(permission.categoryId)?.name ??
                          "Uncategorised"}
                      </TableCell>
                      <TableCell className="text-right text-[11px] tabular-nums">
                        {getRolesUsingPermission(roles, permission.id).length}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setSelectedId(permission.id)}
                            data-testid={`view-permission-${permission.id}`}
                          >
                            <Eye className="size-3" aria-hidden="true" />
                            View
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setEditPermission(permission)}
                            data-testid={`edit-permission-${permission.id}`}
                          >
                            <Pencil className="size-3" aria-hidden="true" />
                            Edit
                          </Button>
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
            itemLabel="permissions"
          />
        </CardContent>
      </Card>

      {selected ? (
        <SideDrawer
          title={selected.name}
          description={selected.key}
          onClose={() => setSelectedId(null)}
          testId="permission-detail-drawer"
          footer={(requestClose) => (
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={requestClose}>
                Close
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditPermission(selected)}
                data-testid="permission-drawer-edit"
              >
                Edit
              </Button>
            </div>
          )}
        >
          <div className="space-y-4">
            <SectionCard title="Permission details" testId="permission-overview">
              <dl className="grid gap-3 sm:grid-cols-2">
                <Field label="Permission">{selected.name}</Field>
                <Field label="Permission key">
                  <span className="font-mono">{selected.key}</span>
                </Field>
                <Field label="Category">
                  {categoryById.get(selected.categoryId)?.name ??
                    "Uncategorised"}
                </Field>
                <Field label="Roles using it">
                  <span className="tabular-nums">{selectedRoles.length}</span>
                </Field>
                <Field label="Description" className="sm:col-span-2">
                  {selected.description || "—"}
                </Field>
                <Field label="Created">{formatDate(selected.createdAt)}</Field>
              </dl>
            </SectionCard>
            <SectionCard
              title="Roles using this permission"
              testId="permission-roles"
              action={<Badge variant="outline">{selectedRoles.length}</Badge>}
            >
              {selectedRoles.length === 0 ? (
                <p className="rounded-md border border-dashed border-border bg-surface-sunken px-3 py-5 text-center text-[11px] text-muted-foreground">
                  No roles use this permission
                </p>
              ) : (
                <ul className="divide-y divide-border rounded-md border border-border">
                  {selectedRoles.map((role) => (
                    <li
                      key={role.id}
                      className="flex items-center justify-between gap-2 px-3 py-2"
                      data-testid={`permission-role-${role.id}`}
                    >
                      <span className="text-[10px] font-medium text-foreground">
                        {role.name}
                      </span>
                      <span className="text-[9px] text-muted-foreground">
                        {role.description}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>
          </div>
        </SideDrawer>
      ) : null}

      {createOpen ? (
        <PermissionCreateDialog
          onClose={() => setCreateOpen(false)}
          onCreated={(message) => {
            setSearch("");
            setCategoryFilter("all");
            setPage(1);
            setSort({ key: "created", direction: "desc" });
            setToast(message);
            window.setTimeout(() => setToast(null), 3000);
          }}
        />
      ) : null}

      {editPermission ? (
        <EditPermissionDialog
          key={editPermission.id}
          permission={editPermission}
          onClose={() => setEditPermission(null)}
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
