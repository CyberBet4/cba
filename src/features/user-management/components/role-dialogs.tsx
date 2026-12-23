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
import { useUserManagement } from "@/features/user-management/context/user-management-context";
import { getRoleStaff } from "@/features/user-management/lib/user-management";
import { textareaClass } from "@/features/customer-details/components/shared";
import type { RoleRecord } from "@/features/user-management/types";

export function RoleEditDialog({
  role,
  onClose,
}: {
  role: RoleRecord;
  onClose: () => void;
}) {
  const { updateRole } = useUserManagement();
  const [name, setName] = useState(role.name);
  const [description, setDescription] = useState(role.description);
  const [error, setError] = useState<string | null>(null);
  const dialog = useAnimatedDialogClose(onClose);

  function submit() {
    const result = updateRole(role.id, { name, description });
    if (!result.ok) {
      setError(result.error ?? "Role could not be updated.");
      return;
    }
    dialog.requestClose();
  }

  return (
    <Dialog open={dialog.open} onOpenChange={dialog.onOpenChange}>
      <DialogContent data-testid="edit-role-dialog">
        <DialogTitle>Edit role</DialogTitle>
        <DialogDescription>Update the role name and description.</DialogDescription>
        <div className="mt-4 space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="edit-role-name">Role name</Label>
            <Input
              id="edit-role-name"
              data-testid="edit-role-name"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setError(null);
              }}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="edit-role-description">
              Description{" "}
              <span className="font-normal text-muted-foreground">
                (optional)
              </span>
            </Label>
            <textarea
              id="edit-role-description"
              data-testid="edit-role-description"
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
              data-testid="edit-role-error"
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
          <Button type="button" onClick={submit} data-testid="confirm-edit-role">
            Save changes
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function DeleteRoleDialog({
  role,
  onClose,
  onDeleted,
}: {
  role: RoleRecord;
  onClose: () => void;
  onDeleted?: () => void;
}) {
  const { staff, deleteRole } = useUserManagement();
  const affectedStaff = getRoleStaff(staff, role.id);
  const [error, setError] = useState<string | null>(null);
  const dialog = useAnimatedDialogClose(onClose);

  function submit() {
    dialog.requestClose(() => {
      const result = deleteRole(role.id);
      if (!result.ok) {
        setError(result.error ?? "Role could not be deleted.");
        onClose();
        return;
      }
      onDeleted?.();
      onClose();
    });
  }

  return (
    <Dialog open={dialog.open} onOpenChange={dialog.onOpenChange}>
      <DialogContent data-testid="delete-role-dialog">
        <DialogTitle>Delete role</DialogTitle>
        <DialogDescription>
          Delete {role.name}? This removes the role from{" "}
          {affectedStaff.length} staff member
          {affectedStaff.length === 1 ? "" : "s"} and recalculates their
          effective permissions.
        </DialogDescription>
        {error ? (
          <p
            className="mt-3 text-[10px] font-medium text-destructive"
            role="alert"
            data-testid="delete-role-error"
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
            data-testid="confirm-delete-role"
          >
            Delete role
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
