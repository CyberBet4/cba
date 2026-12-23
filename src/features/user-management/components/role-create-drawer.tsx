"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Search } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  SectionCard,
  SideDrawer,
  textareaClass,
} from "@/features/customer-details/components/shared";
import { useUserManagement } from "@/features/user-management/context/user-management-context";
import { cn } from "@/lib/utils";

export function RoleCreateDrawer({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated?: (message: string) => void;
}) {
  const { roles, permissions, permissionCategories, createRole } =
    useUserManagement();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [nameTouched, setNameTouched] = useState(false);
  const [draft, setDraft] = useState<Set<string>>(() => new Set());
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);

  const trimmedName = name.trim();
  const duplicateName =
    trimmedName.length > 0 &&
    roles.some(
      (role) =>
        role.name.trim().toLowerCase() === trimmedName.toLowerCase(),
    );
  const nameError = !trimmedName
    ? "Enter a role name."
    : duplicateName
      ? "A role with this name already exists."
      : null;
  const shownNameError = nameTouched || name.length > 0 ? nameError : null;
  const canCreate = !nameError;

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

  function submit(requestClose: () => void) {
    setNameTouched(true);
    if (nameError) {
      setError(nameError);
      return;
    }
    const result = createRole({
      name: trimmedName,
      description,
      permissionIds: [...draft],
    });
    if (!result.ok) {
      setError(result.error ?? "Role could not be created.");
      return;
    }
    onCreated?.(`${trimmedName} created.`);
    requestClose();
  }

  return (
    <SideDrawer
      title="Create Role"
      description="Add a role and choose its permissions."
      onClose={onClose}
      testId="create-role-drawer"
      contentTestId="create-role-content"
      footer={(requestClose) => (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[10px] text-muted-foreground">
            {draft.size.toLocaleString("en-GB")} permission
            {draft.size === 1 ? "" : "s"} selected
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={requestClose}
              data-testid="create-role-cancel"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => submit(requestClose)}
              disabled={!canCreate}
              data-testid="confirm-create-role"
            >
              Create Role
            </Button>
          </div>
        </div>
      )}
    >
      <div className="space-y-4">
        <SectionCard title="Role Information" testId="create-role-information">
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="create-role-name">Role Name</Label>
              <Input
                id="create-role-name"
                data-testid="create-role-name"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setError(null);
                }}
                onBlur={() => setNameTouched(true)}
                placeholder="e.g. Branch Operations Lead"
                aria-invalid={Boolean(shownNameError)}
                aria-describedby={
                  shownNameError ? "create-role-name-error" : undefined
                }
              />
              {shownNameError ? (
                <p
                  id="create-role-name-error"
                  role="alert"
                  data-testid="create-role-name-error"
                  className="text-[10px] font-medium text-destructive"
                >
                  {shownNameError}
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="create-role-description">
                Description{" "}
                <span className="font-normal text-muted-foreground">
                  (optional)
                </span>
              </Label>
              <textarea
                id="create-role-description"
                data-testid="create-role-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="What this role is responsible for"
                className={textareaClass}
              />
            </div>
          </div>
        </SectionCard>

        <SectionCard
          title="Assign Permissions"
          testId="create-role-permissions"
          action={
            <div
              data-testid="create-role-selected-count"
              data-selected-count={draft.size}
            >
              <Badge
                variant="outline"
                data-testid="role-permission-selected-count"
              >
                {draft.size} of {permissions.length} selected
              </Badge>
            </div>
          }
        >
          <div className="space-y-1.5">
            <Label htmlFor="create-role-permission-search">
              Search permissions
            </Label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="create-role-permission-search"
                data-testid="create-role-permission-search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Name or permission key"
                className="pl-8"
              />
            </div>
          </div>

          <div
            className="@container mt-3 max-h-[42vh] space-y-2 overflow-y-auto pr-1"
            data-testid="create-role-permission-matrix"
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
                const selectedCount = allCategoryPermissions.filter(
                  (permission) => draft.has(permission.id),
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

          {draft.size === 0 ? (
            <p
              className="mt-3 text-[10px] text-muted-foreground"
              data-testid="create-role-no-permissions"
            >
              No permissions selected. The role will be created with zero
              permissions.
            </p>
          ) : null}
        </SectionCard>

        {error ? (
          <p
            className="text-[10px] font-medium text-destructive"
            role="alert"
            data-testid="create-role-error"
          >
            {error}
          </p>
        ) : null}
      </div>
    </SideDrawer>
  );
}
