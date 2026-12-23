"use client";

import { useMemo, useState } from "react";
import {
  Eye,
  MoreVertical,
  Pencil,
  Plus,
  Search,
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  useAnimatedDialogClose,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  textareaClass,
} from "@/features/customer-details/components/shared";
import { useUserManagement } from "@/features/user-management/context/user-management-context";
import { CategoryCreateDrawer } from "@/features/user-management/components/category-create-drawer";
import {
  getCategoryPermissionCount,
  getCategoryPermissions,
} from "@/features/user-management/lib/user-management";
import {
  SortableTableHead,
  TableEmptyRow,
  TablePagination,
  type SortState,
} from "@/features/user-management/components/table-controls";
import { formatDate } from "@/features/reporting/lib/format";
import type { PermissionCategoryRecord } from "@/features/user-management/types";

const PAGE_SIZE = 8;

function EditCategoryDialog({
  category,
  onClose,
}: {
  category: PermissionCategoryRecord;
  onClose: () => void;
}) {
  const { updatePermissionCategory } = useUserManagement();
  const [name, setName] = useState(category.name);
  const [description, setDescription] = useState(category.description);
  const [error, setError] = useState<string | null>(null);
  const dialog = useAnimatedDialogClose(onClose);

  function submit() {
    const result = updatePermissionCategory(category.id, { name, description });
    if (!result.ok) {
      setError(result.error ?? "Category could not be updated.");
      return;
    }
    dialog.requestClose();
  }

  return (
    <Dialog open={dialog.open} onOpenChange={dialog.onOpenChange}>
      <DialogContent data-testid="edit-category-dialog">
        <DialogTitle>Edit category</DialogTitle>
        <DialogDescription>Update the category name and description.</DialogDescription>
        <div className="mt-4 space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="edit-category-name">Category name</Label>
            <Input
              id="edit-category-name"
              data-testid="edit-category-name"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setError(null);
              }}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="edit-category-description">
              Description{" "}
              <span className="font-normal text-muted-foreground">
                (optional)
              </span>
            </Label>
            <textarea
              id="edit-category-description"
              data-testid="edit-category-description"
              value={description}
              onChange={(event) => {
                setDescription(event.target.value);
                setError(null);
              }}
              className={textareaClass}
            />
          </div>
          {error ? (
            <p
              className="text-[10px] font-medium text-destructive"
              role="alert"
              data-testid="edit-category-error"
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
            data-testid="confirm-edit-category"
          >
            Save changes
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function DeleteCategoryDialog({
  category,
  permissionCount,
  onClose,
}: {
  category: PermissionCategoryRecord;
  permissionCount: number;
  onClose: () => void;
}) {
  const { deletePermissionCategory } = useUserManagement();
  const [error, setError] = useState<string | null>(null);
  const dialog = useAnimatedDialogClose(onClose);

  function submit() {
    const result = deletePermissionCategory(category.id);
    if (!result.ok) {
      setError(result.error ?? "Category could not be deleted.");
      return;
    }
    dialog.requestClose();
  }

  return (
    <Dialog open={dialog.open} onOpenChange={dialog.onOpenChange}>
      <DialogContent data-testid="delete-category-dialog">
        <DialogTitle>Delete category</DialogTitle>
        <DialogDescription>
          Delete {category.name}? This also removes its {permissionCount}{" "}
          permission{permissionCount === 1 ? "" : "s"} from all roles.
        </DialogDescription>
        {error ? (
          <p
            className="mt-3 text-[10px] font-medium text-destructive"
            role="alert"
          >
            {error}
          </p>
        ) : null}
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
            variant="destructive"
            onClick={submit}
            data-testid="confirm-delete-category"
          >
            Delete category
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function PermissionCategoriesView() {
  const { permissionCategories, permissions, roles } = useUserManagement();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<SortState>({
    key: "category",
    direction: "asc",
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editCategory, setEditCategory] =
    useState<PermissionCategoryRecord | null>(null);
  const [deleteCategory, setDeleteCategory] =
    useState<PermissionCategoryRecord | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const selected = selectedId
    ? permissionCategories.find((entry) => entry.id === selectedId) ?? null
    : null;

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return permissionCategories.filter(
      (category) =>
        !query ||
        `${category.name} ${category.description}`
          .toLowerCase()
          .includes(query),
    );
  }, [permissionCategories, search]);

  const sorted = useMemo(() => {
    return [...filtered].sort((left, right) => {
      let leftValue: string | number;
      let rightValue: string | number;
      if (sort.key === "category") {
        leftValue = left.name.toLowerCase();
        rightValue = right.name.toLowerCase();
      } else if (sort.key === "description") {
        leftValue = left.description.toLowerCase();
        rightValue = right.description.toLowerCase();
      } else if (sort.key === "created") {
        leftValue = new Date(left.createdAt).getTime();
        rightValue = new Date(right.createdAt).getTime();
      } else {
        leftValue = getCategoryPermissionCount(permissions, left.id);
        rightValue = getCategoryPermissionCount(permissions, right.id);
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
  }, [filtered, permissions, sort]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * PAGE_SIZE;
  const pageRows = sorted.slice(start, start + PAGE_SIZE);

  function changeSort(key: string) {
    setPage(1);
    setSort((current) =>
      current.key === key
        ? { key, direction: current.direction === "asc" ? "desc" : "asc" }
        : { key, direction: key === "permissions" ? "desc" : "asc" },
    );
  }

  const selectedPermissions = selected
    ? getCategoryPermissions(permissions, selected.id)
    : [];
  const selectedRolesUsing = selected
    ? new Set(
        roles
          .filter((role) =>
            selectedPermissions.some((permission) =>
              role.permissionIds.includes(permission.id),
            ),
          )
          .map((role) => role.id),
      ).size
    : 0;

  return (
    <div className="space-y-5" data-testid="permission-categories-view">
      <PageHeader
        title="Permission Categories"
        description="Permission grouping and category records."
        actions={
          <>
            <Badge variant="warning">Illustrative data</Badge>
            <Button
              type="button"
              onClick={() => setCreateOpen(true)}
              data-testid="create-category-button"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              Create Category
            </Button>
          </>
        }
      />

      <Card data-testid="permission-categories-card">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>Permission categories</CardTitle>
            <span
              className="text-[10px] text-muted-foreground"
              data-testid="categories-count"
            >
              {filtered.length.toLocaleString("en-GB")} categories
            </span>
          </div>
        </CardHeader>
        <CardContent className="space-y-3 px-0 pb-0">
          <div className="max-w-md space-y-1.5 px-4">
            <Label htmlFor="category-search">Search</Label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="category-search"
                data-testid="category-search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Category name or description"
                className="pl-8"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <Table
              className="min-w-[900px] [&_td]:px-2 [&_th]:px-2"
              data-testid="categories-table"
            >
              <TableHeader>
                <TableRow>
                  <SortableTableHead
                    label="Category"
                    sortKey="category"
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
                  <th className="h-9 px-2 text-right align-bottom text-[10px] font-medium tracking-[0.06em] whitespace-normal text-muted-foreground uppercase">
                    Actions
                  </th>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageRows.length === 0 ? (
                  <TableEmptyRow
                    colSpan={4}
                    message="No categories match the current search."
                  />
                ) : (
                  pageRows.map((category) => (
                    <TableRow
                      key={category.id}
                      data-testid={`category-row-${category.id}`}
                      data-category-name={category.name}
                    >
                      <TableCell className="text-[11px] font-medium">
                        {category.name}
                      </TableCell>
                      <TableCell className="text-[10px] text-muted-foreground">
                        {category.description}
                      </TableCell>
                      <TableCell className="text-right text-[11px] tabular-nums">
                        {getCategoryPermissionCount(permissions, category.id)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                type="button"
                                size="icon-sm"
                                variant="ghost"
                                aria-label={`Actions for category ${category.name}`}
                                data-testid={`category-actions-${category.id}`}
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
                              className="w-48"
                            >
                              <DropdownMenuItem
                                onSelect={() => setSelectedId(category.id)}
                                data-testid={`view-category-${category.id}`}
                              >
                                <Eye aria-hidden="true" />
                                View
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onSelect={() => setEditCategory(category)}
                                data-testid={`edit-category-${category.id}`}
                              >
                                <Pencil aria-hidden="true" />
                                Edit
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onSelect={() => setDeleteCategory(category)}
                                data-testid={`delete-category-${category.id}`}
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
            itemLabel="categories"
          />
        </CardContent>
      </Card>

      {createOpen ? (
        <CategoryCreateDrawer
          onClose={() => setCreateOpen(false)}
          onCreated={(message) => {
            setSearch("");
            setPage(1);
            setSort({ key: "created", direction: "desc" });
            setToast(message);
            window.setTimeout(() => setToast(null), 3000);
          }}
        />
      ) : null}

      {selected ? (
        <SideDrawer
          title={selected.name}
          description={selected.description}
          onClose={() => setSelectedId(null)}
          testId="category-detail-drawer"
          footer={(requestClose) => (
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={requestClose}>
                Close
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditCategory(selected)}
                data-testid="category-drawer-edit"
              >
                Edit
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={() => setDeleteCategory(selected)}
                data-testid="category-drawer-delete"
              >
                Delete
              </Button>
            </div>
          )}
        >
          <div className="space-y-4">
            <SectionCard title="Category details" testId="category-overview">
              <dl className="grid gap-3 sm:grid-cols-2">
                <Field label="Category name">{selected.name}</Field>
                <Field label="Permissions">
                  <span className="tabular-nums">
                    {selectedPermissions.length}
                  </span>
                </Field>
                <Field label="Description" className="sm:col-span-2">
                  {selected.description}
                </Field>
                <Field label="Created">{formatDate(selected.createdAt)}</Field>
                <Field label="Roles using permissions">
                  <span className="tabular-nums">{selectedRolesUsing}</span>
                </Field>
              </dl>
            </SectionCard>

            <SectionCard
              title="Associated permissions"
              testId="category-permissions"
              action={<Badge variant="outline">{selectedPermissions.length}</Badge>}
            >
              {selectedPermissions.length === 0 ? (
                <p className="rounded-md border border-dashed border-border bg-surface-sunken px-3 py-5 text-center text-[11px] text-muted-foreground">
                  No permissions in this category
                </p>
              ) : (
                <ul className="max-h-72 divide-y divide-border overflow-y-auto rounded-md border border-border">
                  {selectedPermissions.map((permission) => (
                    <li
                      key={permission.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
                      data-testid={`category-permission-${permission.id}`}
                    >
                      <span className="text-[10px] font-medium text-foreground">
                        {permission.name}
                      </span>
                      <span className="font-mono text-[9px] text-muted-foreground">
                        {permission.key}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>
          </div>
        </SideDrawer>
      ) : null}

      {editCategory ? (
        <EditCategoryDialog
          key={editCategory.id}
          category={editCategory}
          onClose={() => setEditCategory(null)}
        />
      ) : null}
      {deleteCategory ? (
        <DeleteCategoryDialog
          key={deleteCategory.id}
          category={deleteCategory}
          permissionCount={getCategoryPermissionCount(
            permissions,
            deleteCategory.id,
          )}
          onClose={() => setDeleteCategory(null)}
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
