"use client";

import { useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  Search,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  useAnimatedDialogClose,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useUserManagement } from "@/features/user-management/context/user-management-context";
import { cn } from "@/lib/utils";
import {
  getRoleStaff,
} from "@/features/user-management/lib/user-management";

export function RolePermissionDialog({
  roleId,
  onClose,
  onSaved,
}: {
  roleId: string;
  onClose: () => void;
  onSaved?: (message: string) => void;
}) {
  const {
    roles,
    permissions,
    permissionCategories,
    staff,
    updateRolePermissions,
  } = useUserManagement();
  const role = roles.find((entry) => entry.id === roleId);
  const [draft, setDraft] = useState<Set<string>>(
    () => new Set(role?.permissionIds ?? []),
  );
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [mode, setMode] = useState<"edit" | "review">("edit");
  const [error, setError] = useState<string | null>(null);
  const dialog = useAnimatedDialogClose(onClose);

  const grouped = useMemo(() => {
    const query = search.trim().toLowerCase();
    return permissionCategories
      .map((category) => {
        const categoryPermissions = permissions.filter(
          (permission) =>
            permission.categoryId === category.id &&
            (!query ||
              permission.name.toLowerCase().includes(query) ||
              permission.key.toLowerCase().includes(query)),
        );
        return { category, permissions: categoryPermissions };
      })
      .filter((entry) => entry.permissions.length > 0);
  }, [permissionCategories, permissions, search]);

  const added = useMemo(
    () =>
      permissions.filter(
        (permission) =>
          draft.has(permission.id) && !role?.permissionIds.includes(permission.id),
      ),
    [draft, permissions, role],
  );
  const removed = useMemo(
    () =>
      permissions.filter(
        (permission) =>
          !draft.has(permission.id) && role?.permissionIds.includes(permission.id),
      ),
    [draft, permissions, role],
  );
  const affectedStaff = useMemo(
    () => (role ? getRoleStaff(staff, role.id) : []),
    [role, staff],
  );
  const hasChanges = added.length > 0 || removed.length > 0;

  if (!role) return null;

  function togglePermission(permissionId: string, checked: boolean) {
    setDraft((current) => {
      const next = new Set(current);
      if (checked) next.add(permissionId);
      else next.delete(permissionId);
      return next;
    });
    setError(null);
  }

  function toggleCategory(categoryId: string, checked: boolean) {
    const categoryPermissionIds = permissions
      .filter((permission) => permission.categoryId === categoryId)
      .map((permission) => permission.id);
    setDraft((current) => {
      const next = new Set(current);
      for (const permissionId of categoryPermissionIds) {
        if (checked) next.add(permissionId);
        else next.delete(permissionId);
      }
      return next;
    });
    setExpanded((current) => {
      if (current.has(categoryId)) return current;
      const next = new Set(current);
      next.add(categoryId);
      return next;
    });
    setError(null);
  }

  function toggleExpanded(categoryId: string) {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(categoryId)) next.delete(categoryId);
      else next.add(categoryId);
      return next;
    });
  }

  function save() {
    const result = updateRolePermissions(role!.id, [...draft]);
    if (!result.ok) {
      setError(result.error ?? "Role permissions could not be saved.");
      return;
    }
    onSaved?.(`${role!.name} permissions updated.`);
    dialog.requestClose();
  }

  return (
    <Dialog open={dialog.open} onOpenChange={dialog.onOpenChange}>
      <DialogContent
        className="max-h-[90vh] max-w-4xl overflow-y-auto"
        data-testid="role-permission-dialog"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 pr-6">
          <div>
            <DialogTitle>Configure {role.name}</DialogTitle>
            <DialogDescription>
              {mode === "edit"
                ? "Select permissions by category."
                : "Review permission changes before saving."}
            </DialogDescription>
          </div>
          <Badge variant="outline" data-testid="role-permission-selected-count">
            {draft.size} of {permissions.length} selected
          </Badge>
        </div>

        {mode === "edit" ? (
          <>
            <div className="mt-4 space-y-1.5">
              <Label htmlFor="permission-search">Search permissions</Label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="permission-search"
                  data-testid="permission-matrix-search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Name or permission key"
                  className="pl-8"
                />
              </div>
            </div>

            <div
              className="@container mt-4 max-h-[52vh] space-y-2 overflow-y-auto pr-1"
              data-testid="permission-matrix"
            >
              {grouped.length === 0 ? (
                <p className="rounded-md border border-dashed border-border bg-surface-sunken px-3 py-8 text-center text-[11px] text-muted-foreground">
                  No permissions match your search.
                </p>
              ) : (
                grouped.map(({ category, permissions: categoryPermissions }) => {
                  const allCategoryPermissions = permissions.filter(
                    (permission) => permission.categoryId === category.id,
                  );
                  const selectedCount = allCategoryPermissions.filter((permission) =>
                    draft.has(permission.id),
                  ).length;
                  const allSelected =
                    allCategoryPermissions.length > 0 &&
                    selectedCount === allCategoryPermissions.length;
                  const someSelected = selectedCount > 0 && !allSelected;
                  const isExpanded =
                    search.trim().length > 0 || expanded.has(category.id);
                  return (
                    <div
                      key={category.id}
                      className="overflow-hidden rounded-lg border border-border bg-card"
                      data-testid={`permission-category-${category.id}`}
                    >
                      <div className="flex items-center gap-2 px-3 py-2.5">
                        <Checkbox
                          checked={
                            allSelected
                              ? true
                              : someSelected
                                ? "indeterminate"
                                : false
                          }
                          onCheckedChange={(checked) =>
                            toggleCategory(category.id, checked === true)
                          }
                          aria-label={`Select all permissions in ${category.name}`}
                          data-testid={`permission-category-checkbox-${category.id}`}
                        />
                        <button
                          type="button"
                          onClick={() => toggleExpanded(category.id)}
                          aria-expanded={isExpanded}
                          className="flex min-w-0 flex-1 items-center justify-between gap-2 text-left focus-visible:ring-[2px] focus-visible:ring-ring/20 focus-visible:outline-none"
                          data-testid={`permission-category-toggle-${category.id}`}
                        >
                          <span className="min-w-0">
                            <span className="block truncate text-[11px] font-semibold text-foreground">
                              {category.name}
                            </span>
                            <span className="mt-0.5 block text-[9px] text-muted-foreground">
                              {selectedCount} of {allCategoryPermissions.length}{" "}
                              selected
                            </span>
                          </span>
                          {isExpanded ? (
                            <ChevronDown
                              className="size-3.5 shrink-0 text-muted-foreground"
                              aria-hidden="true"
                            />
                          ) : (
                            <ChevronRight
                              className="size-3.5 shrink-0 text-muted-foreground"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      </div>
                      {isExpanded ? (
                        <ul className="grid grid-cols-1 gap-px border-t border-border bg-border @md:grid-cols-2 @xl:grid-cols-3">
                          {categoryPermissions.map((permission) => (
                            <li
                              key={permission.id}
                              className={cn(
                                "flex min-w-0 items-start gap-2 bg-card px-3 py-2 transition-colors hover:bg-muted/40",
                                draft.has(permission.id) &&
                                  "bg-accent hover:bg-accent",
                              )}
                              data-selected={
                                draft.has(permission.id) ? "true" : "false"
                              }
                              data-testid={`permission-row-${permission.id}`}
                            >
                              <Checkbox
                                className="mt-0.5"
                                checked={draft.has(permission.id)}
                                onCheckedChange={(checked) =>
                                  togglePermission(
                                    permission.id,
                                    checked === true,
                                  )
                                }
                                aria-label={permission.name}
                                data-testid={`permission-checkbox-${permission.id}`}
                              />
                              <div className="min-w-0 flex-1">
                                <p className="text-[10px] leading-4 font-medium break-words text-foreground">
                                  {permission.name}
                                </p>
                                <p className="mt-0.5 font-mono text-[9px] leading-4 break-all text-muted-foreground">
                                  {permission.key}
                                </p>
                              </div>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  );
                })
              )}
            </div>
          </>
        ) : (
          <div className="mt-4 space-y-4" data-testid="role-permission-review">
            <div className="grid gap-4 md:grid-cols-2">
              <div
                className="rounded-lg border border-success-border bg-success-soft p-3"
                data-testid="review-added-permissions"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold text-success">
                    Permissions being added
                  </p>
                  <Badge variant="success">{added.length}</Badge>
                </div>
                {added.length === 0 ? (
                  <p className="mt-2 text-[10px] text-muted-foreground">
                    No permissions added
                  </p>
                ) : (
                  <ul className="mt-2 max-h-44 space-y-1 overflow-y-auto">
                    {added.map((permission) => (
                      <li key={permission.id} className="text-[10px] text-foreground">
                        {permission.name}{" "}
                        <span className="font-mono text-[9px] text-muted-foreground">
                          {permission.key}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div
                className="rounded-lg border border-destructive-border bg-destructive-soft p-3"
                data-testid="review-removed-permissions"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold text-destructive">
                    Permissions being removed
                  </p>
                  <Badge variant="destructive">{removed.length}</Badge>
                </div>
                {removed.length === 0 ? (
                  <p className="mt-2 text-[10px] text-muted-foreground">
                    No permissions removed
                  </p>
                ) : (
                  <ul className="mt-2 max-h-44 space-y-1 overflow-y-auto">
                    {removed.map((permission) => (
                      <li key={permission.id} className="text-[10px] text-foreground">
                        {permission.name}{" "}
                        <span className="font-mono text-[9px] text-muted-foreground">
                          {permission.key}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
            <div
              className="rounded-lg border border-border bg-surface-sunken p-3"
              data-testid="review-affected-staff"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold text-foreground">
                  Staff members affected
                </p>
                <Badge variant="outline">{affectedStaff.length}</Badge>
              </div>
              {affectedStaff.length === 0 ? (
                <p className="mt-2 text-[10px] text-muted-foreground">
                  No staff assigned to this role
                </p>
              ) : (
                <ul className="mt-2 grid gap-1 sm:grid-cols-2">
                  {affectedStaff.map((member) => (
                    <li key={member.id} className="text-[10px] text-foreground">
                      {member.fullName}{" "}
                      <span className="text-muted-foreground">
                        · {member.email}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {error ? (
          <p
            className="mt-3 text-[10px] font-medium text-destructive"
            role="alert"
            data-testid="role-permission-error"
          >
            {error}
          </p>
        ) : null}

        <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-border pt-4">
          {mode === "edit" ? (
            <>
              <Button
                type="button"
                variant="secondary"
                onClick={() => dialog.requestClose()}
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={() => setMode("review")}
                disabled={!hasChanges}
                data-testid="review-role-permissions"
              >
                Review changes
              </Button>
            </>
          ) : (
            <>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setMode("edit")}
                data-testid="back-role-permissions"
              >
                Back to permissions
              </Button>
              <Button
                type="button"
                onClick={save}
                data-testid="save-role-permissions"
              >
                Save changes
              </Button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
