"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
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
import { useUserManagement } from "@/features/user-management/context/user-management-context";

const CODENAME_PATTERN = /^[a-z]+(?:_[a-z]+)*$/;

export function PermissionCreateDialog({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated?: (message: string) => void;
}) {
  const { permissions, permissionCategories, createPermission } =
    useUserManagement();
  const [name, setName] = useState("");
  const [codename, setCodename] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [touched, setTouched] = useState({
    name: false,
    codename: false,
    category: false,
  });
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dialog = useAnimatedDialogClose(onClose);

  const trimmedName = name.trim();
  const trimmedCodename = codename.trim();
  const nameError = !trimmedName ? "Enter a permission name." : null;
  const codenameError = !trimmedCodename
    ? "Enter a permission codename."
    : !CODENAME_PATTERN.test(trimmedCodename)
      ? "Use lowercase letters and underscores only."
      : permissions.some(
            (permission) =>
              permission.key.toLowerCase() === trimmedCodename.toLowerCase(),
          )
        ? "A permission with this codename already exists."
        : null;
  const categoryError = !categoryId
    ? "Select a permission category."
    : !permissionCategories.some((category) => category.id === categoryId)
      ? "Select a valid permission category."
      : null;

  const shownNameError =
    submitted || touched.name ? nameError : null;
  const shownCodenameError =
    submitted || touched.codename || codename.length > 0
      ? codenameError
      : null;
  const shownCategoryError =
    submitted || touched.category ? categoryError : null;

  function submit() {
    setSubmitted(true);
    const firstError = nameError ?? codenameError ?? categoryError;
    if (firstError) {
      setError(null);
      return;
    }
    const result = createPermission({
      name: trimmedName,
      key: trimmedCodename,
      categoryId,
    });
    if (!result.ok) {
      setError(result.error ?? "Permission could not be created.");
      return;
    }
    onCreated?.(`${trimmedName} created.`);
    dialog.requestClose();
  }

  return (
    <Dialog open={dialog.open} onOpenChange={dialog.onOpenChange}>
      <DialogContent className="max-w-lg" data-testid="create-permission-dialog">
        <DialogTitle>Create Permission</DialogTitle>
        <DialogDescription>
          Add a permission name, codename and category.
        </DialogDescription>
        <div className="mt-4 space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="create-permission-name">Name</Label>
            <Input
              id="create-permission-name"
              data-testid="create-permission-name"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setError(null);
              }}
              onBlur={() =>
                setTouched((current) => ({ ...current, name: true }))
              }
              placeholder="e.g. Approve Loans"
              aria-invalid={Boolean(shownNameError)}
              aria-describedby={
                shownNameError ? "create-permission-name-error" : undefined
              }
            />
            {shownNameError ? (
              <p
                id="create-permission-name-error"
                role="alert"
                data-testid="create-permission-name-error"
                className="text-[10px] font-medium text-destructive"
              >
                {shownNameError}
              </p>
            ) : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="create-permission-codename">Codename</Label>
            <Input
              id="create-permission-codename"
              data-testid="create-permission-codename"
              value={codename}
              onChange={(event) => {
                setCodename(event.target.value);
                setError(null);
              }}
              onBlur={() =>
                setTouched((current) => ({ ...current, codename: true }))
              }
              placeholder="e.g. approve_loans"
              className="font-mono"
              aria-invalid={Boolean(shownCodenameError)}
              aria-describedby={
                shownCodenameError
                  ? "create-permission-codename-error"
                  : undefined
              }
            />
            {shownCodenameError ? (
              <p
                id="create-permission-codename-error"
                role="alert"
                data-testid="create-permission-codename-error"
                className="text-[10px] font-medium text-destructive"
              >
                {shownCodenameError}
              </p>
            ) : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="create-permission-category">Category</Label>
            <Select
              id="create-permission-category"
              data-testid="create-permission-category"
              value={categoryId}
              onChange={(event) => {
                setCategoryId(event.target.value);
                setTouched((current) => ({ ...current, category: true }));
                setError(null);
              }}
              onBlur={() =>
                setTouched((current) => ({ ...current, category: true }))
              }
              aria-invalid={Boolean(shownCategoryError)}
              aria-describedby={
                shownCategoryError
                  ? "create-permission-category-error"
                  : undefined
              }
            >
              <option value="" disabled>
                Select a category
              </option>
              {permissionCategories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
            {shownCategoryError ? (
              <p
                id="create-permission-category-error"
                role="alert"
                data-testid="create-permission-category-error"
                className="text-[10px] font-medium text-destructive"
              >
                {shownCategoryError}
              </p>
            ) : null}
          </div>
          {error ? (
            <p
              role="alert"
              data-testid="create-permission-error"
              className="text-[10px] font-medium text-destructive"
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
            data-testid="create-permission-cancel"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={submit}
            data-testid="confirm-create-permission"
          >
            Submit
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
