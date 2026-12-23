"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  SectionCard,
  SideDrawer,
  textareaClass,
} from "@/features/customer-details/components/shared";
import { useUserManagement } from "@/features/user-management/context/user-management-context";

export function CategoryCreateDrawer({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated?: (message: string) => void;
}) {
  const { permissionCategories, createCategory } = useUserManagement();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [nameTouched, setNameTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const trimmedName = name.trim();
  const duplicateName =
    trimmedName.length > 0 &&
    permissionCategories.some(
      (category) =>
        category.name.trim().toLowerCase() === trimmedName.toLowerCase(),
    );
  const nameError = !trimmedName
    ? "Enter a category name."
    : duplicateName
      ? "A category with this name already exists."
      : null;
  const shownNameError = nameTouched || name.length > 0 ? nameError : null;
  const canCreate = !nameError;

  function submit(requestClose: () => void) {
    setNameTouched(true);
    if (nameError) {
      setError(nameError);
      return;
    }
    const result = createCategory({
      name: trimmedName,
      description,
    });
    if (!result.ok) {
      setError(result.error ?? "Category could not be created.");
      return;
    }
    onCreated?.(`${trimmedName} created.`);
    requestClose();
  }

  return (
    <SideDrawer
      title="Create Category"
      description="Add a category to group permissions."
      onClose={onClose}
      testId="create-category-drawer"
      contentTestId="create-category-content"
      footer={(requestClose) => (
        <div className="flex flex-wrap justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={requestClose}
            data-testid="create-category-cancel"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => submit(requestClose)}
            disabled={!canCreate}
            data-testid="confirm-create-category"
          >
            Create Category
          </Button>
        </div>
      )}
    >
      <SectionCard title="Category details" testId="create-category-form">
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="create-category-name">Category Name</Label>
            <Input
              id="create-category-name"
              data-testid="create-category-name"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setError(null);
              }}
              onBlur={() => setNameTouched(true)}
              placeholder="e.g. Loan Management"
              aria-invalid={Boolean(shownNameError)}
              aria-describedby={
                shownNameError ? "create-category-name-error" : undefined
              }
            />
            {shownNameError ? (
              <p
                id="create-category-name-error"
                role="alert"
                data-testid="create-category-name-error"
                className="text-[10px] font-medium text-destructive"
              >
                {shownNameError}
              </p>
            ) : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="create-category-description">
              Description{" "}
              <span className="font-normal text-muted-foreground">
                (optional)
              </span>
            </Label>
            <textarea
              id="create-category-description"
              data-testid="create-category-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Briefly describe the permissions grouped under this category."
              className={textareaClass}
            />
          </div>
          {error ? (
            <p
              role="alert"
              data-testid="create-category-error"
              className="text-[10px] font-medium text-destructive"
            >
              {error}
            </p>
          ) : null}
        </div>
      </SectionCard>
    </SideDrawer>
  );
}
