"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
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
import {
  getEffectivePermissions,
  getEffectivePermissionSummary,
  getPermissionCategoryName,
  getStaffAssignedRoles,
} from "@/features/user-management/lib/user-management";
import type { StaffRecord } from "@/features/user-management/types";

export function EditStaffDialog({
  staff,
  onClose,
  onSaved,
}: {
  staff: StaffRecord;
  onClose: () => void;
  onSaved?: (message: string) => void;
}) {
  const { updateStaff } = useUserManagement();
  const [fullName, setFullName] = useState(staff.fullName);
  const [email, setEmail] = useState(staff.email);
  const [phone, setPhone] = useState(staff.phone);
  const [error, setError] = useState<string | null>(null);
  const dialog = useAnimatedDialogClose(onClose);

  function submit() {
    const result = updateStaff(staff.id, { fullName, email, phone });
    if (!result.ok) {
      setError(result.error ?? "Staff member could not be updated.");
      return;
    }
    onSaved?.("Staff details updated.");
    dialog.requestClose();
  }

  return (
    <Dialog open={dialog.open} onOpenChange={dialog.onOpenChange}>
      <DialogContent data-testid="edit-staff-dialog">
        <DialogTitle>Edit staff</DialogTitle>
        <DialogDescription>Update staff contact details.</DialogDescription>
        <div className="mt-4 space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="edit-staff-name">Full name</Label>
            <Input
              id="edit-staff-name"
              data-testid="edit-staff-name"
              value={fullName}
              onChange={(event) => {
                setFullName(event.target.value);
                setError(null);
              }}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="edit-staff-email">Email</Label>
            <Input
              id="edit-staff-email"
              data-testid="edit-staff-email"
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setError(null);
              }}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="edit-staff-phone">Phone</Label>
            <Input
              id="edit-staff-phone"
              data-testid="edit-staff-phone"
              value={phone}
              onChange={(event) => {
                setPhone(event.target.value);
                setError(null);
              }}
            />
          </div>
          {error ? (
            <p
              className="text-[10px] font-medium text-destructive"
              role="alert"
              data-testid="edit-staff-error"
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
            data-testid="confirm-edit-staff"
          >
            Save changes
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function ManageRolesDialog({
  staffId,
  onClose,
}: {
  staffId: string;
  onClose: () => void;
}) {
  const {
    staff,
    roles,
    permissions,
    permissionCategories,
    assignRoleToStaff,
    removeRoleFromStaff,
  } = useUserManagement();
  const member = staff.find((entry) => entry.id === staffId);
  const [selectedRoleId, setSelectedRoleId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const dialog = useAnimatedDialogClose(onClose);

  const assignedRoles = member ? getStaffAssignedRoles(roles, member) : [];
  const unassignedRoles = roles.filter(
    (role) => !assignedRoles.some((assigned) => assigned.id === role.id),
  );
  const effective = member
    ? getEffectivePermissions(permissions, roles, member)
    : [];
  const summary = member
    ? getEffectivePermissionSummary(permissions, roles, member)
    : { permissionCount: 0, categoryCount: 0 };

  if (!member) return null;

  function assign() {
    const roleId = selectedRoleId || unassignedRoles[0]?.id;
    if (!roleId) {
      setError("All roles are already assigned.");
      return;
    }
    const result = assignRoleToStaff(member!.id, roleId);
    if (!result.ok) {
      setError(result.error ?? "Role could not be assigned.");
      return;
    }
    setError(null);
    setSelectedRoleId("");
  }

  function remove(roleId: string) {
    const result = removeRoleFromStaff(member!.id, roleId);
    if (!result.ok) {
      setError(result.error ?? "Role could not be removed.");
      return;
    }
    setError(null);
  }

  return (
    <Dialog open={dialog.open} onOpenChange={dialog.onOpenChange}>
      <DialogContent
        className="max-h-[88vh] max-w-2xl overflow-y-auto"
        data-testid="manage-roles-dialog"
      >
        <DialogTitle>Manage roles</DialogTitle>
        <DialogDescription>
          {member.fullName} · Account status{" "}
          {member.status === "active" ? "Active" : "Inactive"}
        </DialogDescription>

        <div className="mt-4 space-y-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[11px] font-semibold text-foreground">
                Assigned roles
              </h3>
              <Badge variant="outline">{assignedRoles.length}</Badge>
            </div>
            {assignedRoles.length === 0 ? (
              <p
                className="mt-2 rounded-md border border-dashed border-border bg-surface-sunken px-3 py-3 text-[11px] text-muted-foreground"
                data-testid="manage-roles-empty"
              >
                No roles assigned
              </p>
            ) : (
              <ul className="mt-2 divide-y divide-border rounded-md border border-border">
                {assignedRoles.map((role) => (
                  <li
                    key={role.id}
                    className="flex items-center justify-between gap-3 px-3 py-2.5"
                    data-testid={`assigned-role-row-${role.id}`}
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-foreground">
                        {role.name}
                      </p>
                      <p className="mt-0.5 text-[9px] text-muted-foreground">
                        {role.permissionIds.length} permissions
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => remove(role.id)}
                      data-testid={`remove-role-${role.id}`}
                    >
                      <Trash2 className="size-3" aria-hidden="true" />
                      Remove
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="assign-role-select">Assign role</Label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Select
                id="assign-role-select"
                data-testid="assign-role-select"
                value={selectedRoleId || unassignedRoles[0]?.id || ""}
                onChange={(event) => {
                  setSelectedRoleId(event.target.value);
                  setError(null);
                }}
                disabled={unassignedRoles.length === 0}
              >
                {unassignedRoles.length === 0 ? (
                  <option value="">No roles available</option>
                ) : (
                  unassignedRoles.map((role) => (
                    <option key={role.id} value={role.id}>
                      {role.name} ({role.permissionIds.length})
                    </option>
                  ))
                )}
              </Select>
              <Button
                type="button"
                onClick={assign}
                disabled={unassignedRoles.length === 0}
                data-testid="assign-role-button"
              >
                Assign role
              </Button>
            </div>
            {error ? (
              <p
                className="text-[10px] font-medium text-destructive"
                role="alert"
                data-testid="manage-roles-error"
              >
                {error}
              </p>
            ) : null}
          </div>

          <div className="rounded-lg border border-border bg-surface-sunken px-3 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-semibold text-foreground">
                Effective permissions
              </p>
              <Badge
                variant="outline"
                data-testid="manage-roles-effective-count"
              >
                {summary.permissionCount} permissions · {summary.categoryCount}{" "}
                categories
              </Badge>
            </div>
            {effective.length === 0 ? (
              <p className="mt-2 text-[10px] text-muted-foreground">
                No effective permissions
              </p>
            ) : (
              <ul
                className="mt-2 max-h-40 space-y-1 overflow-y-auto pr-1"
                data-testid="manage-roles-effective-list"
              >
                {effective.map((permission) => (
                  <li
                    key={permission.id}
                    className="flex flex-wrap items-center justify-between gap-2 text-[10px]"
                  >
                    <span className="text-foreground">{permission.name}</span>
                    <span className="text-muted-foreground">
                      {getPermissionCategoryName(
                        permissionCategories,
                        permission.categoryId,
                      )}{" "}
                      · <span className="font-mono">{permission.key}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="mt-5 flex justify-end border-t border-border pt-4">
          <Button
            type="button"
            variant="secondary"
            onClick={() => dialog.requestClose()}
            data-testid="manage-roles-close"
          >
            Done
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function ConfirmStaffActionDialog({
  title,
  description,
  confirmLabel,
  destructive = false,
  testId,
  onCancel,
  onConfirm,
}: {
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  testId: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const dialog = useAnimatedDialogClose(onCancel);
  return (
    <Dialog open={dialog.open} onOpenChange={dialog.onOpenChange}>
      <DialogContent data-testid={testId}>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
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
            variant={destructive ? "destructive" : undefined}
            onClick={() => dialog.requestClose(onConfirm)}
            data-testid={`${testId}-confirm`}
          >
            {confirmLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
