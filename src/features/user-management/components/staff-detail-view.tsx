"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  KeyRound,
  Pencil,
  ShieldCheck,
  UserCog,
  UserX,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Field,
  SectionCard,
  SideDrawer,
  StatusBadge,
} from "@/features/customer-details/components/shared";
import { useUserManagement } from "@/features/user-management/context/user-management-context";
import {
  ConfirmStaffActionDialog,
  EditStaffDialog,
  ManageRolesDialog,
} from "@/features/user-management/components/staff-dialogs";
import {
  getEffectivePermissions,
  getEffectivePermissionSummary,
  getPermissionCategoryName,
  getStaffAssignedRoles,
} from "@/features/user-management/lib/user-management";
import { formatDate, formatDateTime } from "@/features/reporting/lib/format";

function authenticatorLabel(status: string) {
  if (status === "configured") return "Configured";
  if (status === "pending") return "Pending";
  return "Not configured";
}

export type StaffDetailAction =
  | "view"
  | "edit"
  | "roles"
  | "reset-password"
  | "authenticator"
  | "deactivate"
  | "activate";

export function StaffDetailView({
  staffId,
  onClose,
  initialAction = "view",
}: {
  staffId: string;
  onClose?: () => void;
  initialAction?: StaffDetailAction;
}) {
  const {
    staff,
    roles,
    permissions,
    permissionCategories,
    accessActivity,
    resetStaffPassword,
    setupStaffAuthenticator,
    deactivateStaff,
    activateStaff,
  } = useUserManagement();
  const member = staff.find((entry) => entry.id === staffId);
  const [dialog, setDialog] = useState<
    | "edit"
    | "roles"
    | "reset-password"
    | "authenticator"
    | "deactivate"
    | "activate"
    | null
  >(() => {
    if (initialAction === "edit") return "edit";
    if (initialAction === "roles") return "roles";
    if (initialAction === "reset-password") return "reset-password";
    if (initialAction === "authenticator") return "authenticator";
    if (initialAction === "deactivate") return "deactivate";
    if (initialAction === "activate") return "activate";
    return null;
  });
  const [toast, setToast] = useState<string | null>(null);

  const assignedRoles = useMemo(
    () => (member ? getStaffAssignedRoles(roles, member) : []),
    [member, roles],
  );
  const effective = useMemo(
    () => (member ? getEffectivePermissions(permissions, roles, member) : []),
    [member, permissions, roles],
  );
  const summary = useMemo(
    () =>
      member
        ? getEffectivePermissionSummary(permissions, roles, member)
        : { permissionCount: 0, categoryCount: 0 },
    [member, permissions, roles],
  );
  const memberActivity = useMemo(
    () =>
      member
        ? accessActivity.filter(
            (event) =>
              event.affectedType === "staff" && event.affectedId === member.id,
          )
        : [],
    [accessActivity, member],
  );

  function notify(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(null), 3000);
  }

  if (!member) {
    return (
      <SideDrawer
        title="Staff member not found"
        description="This staff record is not available in the prototype dataset."
        onClose={onClose ?? (() => undefined)}
        testId="staff-detail-drawer"
        contentTestId="staff-detail"
      >
        <div className="space-y-4" data-testid="staff-detail-not-found">
          <p className="text-[11px] text-muted-foreground">
            Close this panel to return to the Staff directory.
          </p>
        </div>
      </SideDrawer>
    );
  }

  const rolePermissionLabels = new Map<string, string[]>();
  for (const permission of effective) {
    rolePermissionLabels.set(
      permission.id,
      assignedRoles
        .filter((role) => role.permissionIds.includes(permission.id))
        .map((role) => role.name),
    );
  }

  return (
    <>
      <SideDrawer
        title={member.fullName}
        description={member.email}
        onClose={onClose ?? (() => undefined)}
        testId="staff-detail-drawer"
        contentTestId="staff-detail"
      >
        <div className="space-y-4">
          <div
            className="flex flex-wrap items-center gap-2"
            data-testid="staff-detail-actions"
          >
            <StatusBadge tone={member.status === "active" ? "success" : "muted"}>
              {member.status === "active" ? "Active" : "Inactive"}
            </StatusBadge>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setDialog("edit")}
              data-testid="staff-action-edit"
            >
              <Pencil className="size-3" aria-hidden="true" />
              Edit staff
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => setDialog("roles")}
              data-testid="staff-action-roles"
            >
              <UserCog className="size-3" aria-hidden="true" />
              Manage roles
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setDialog("reset-password")}
              data-testid="staff-action-reset-password"
            >
              <KeyRound className="size-3" aria-hidden="true" />
              Reset password
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setDialog("authenticator")}
              data-testid="staff-action-authenticator"
            >
              <ShieldCheck className="size-3" aria-hidden="true" />
              Set up authenticator
            </Button>
            {member.status === "active" ? (
              <Button
                type="button"
                size="sm"
                variant="destructive"
                onClick={() => setDialog("deactivate")}
                data-testid="staff-action-deactivate"
              >
                <UserX className="size-3" aria-hidden="true" />
                Deactivate staff
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setDialog("activate")}
                data-testid="staff-action-activate"
              >
                Activate staff
              </Button>
            )}
          </div>

      <SectionCard title="Overview" testId="staff-overview">
        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Full name">{member.fullName}</Field>
          <Field label="Email">{member.email}</Field>
          <Field label="Phone">{member.phone}</Field>
          <Field label="Account status">
            <StatusBadge tone={member.status === "active" ? "success" : "muted"}>
              {member.status === "active" ? "Active" : "Inactive"}
            </StatusBadge>
          </Field>
          <Field label="Date created">{formatDate(member.createdAt)}</Field>
          <Field label="Last login">
            {member.lastLoginAt ? formatDateTime(member.lastLoginAt) : "Never"}
          </Field>
        </dl>
      </SectionCard>

      <SectionCard
        title="Roles & access"
        testId="staff-roles-access"
        action={
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setDialog("roles")}
            data-testid="staff-roles-manage"
          >
            Manage roles
          </Button>
        }
      >
        <div className="space-y-4">
          <div>
            <p className="text-[10px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
              Assigned roles
            </p>
            {assignedRoles.length === 0 ? (
              <p
                className="mt-2 rounded-md border border-dashed border-border bg-surface-sunken px-3 py-3 text-[11px] text-muted-foreground"
                data-testid="staff-no-roles"
              >
                No roles assigned
              </p>
            ) : (
              <ul
                className="mt-2 divide-y divide-border rounded-md border border-border"
                data-testid="staff-assigned-roles"
              >
                {assignedRoles.map((role) => (
                  <li
                    key={role.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5"
                    data-testid={`staff-assigned-role-${role.id}`}
                  >
                    <div className="min-w-0">
                      <Link
                        href={`/user-management/roles/${role.id}`}
                        className="text-[11px] font-medium text-foreground hover:underline"
                      >
                        {role.name}
                      </Link>
                      <p className="mt-0.5 text-[9px] text-muted-foreground">
                        {role.description}
                      </p>
                    </div>
                    <Badge variant="outline">
                      {role.permissionIds.length} permissions
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-lg border border-border bg-surface-sunken px-3 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-semibold text-foreground">
                Effective permissions
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant="outline" data-testid="staff-effective-count">
                  {summary.permissionCount} permissions
                </Badge>
                <Badge variant="outline" data-testid="staff-effective-categories">
                  {summary.categoryCount} categories
                </Badge>
              </div>
            </div>
            {effective.length === 0 ? (
              <p className="mt-2 text-[10px] text-muted-foreground">
                No effective permissions
              </p>
            ) : (
              <div
                className="mt-2 max-h-72 overflow-auto rounded-md border border-border bg-card"
                data-testid="staff-effective-permissions"
              >
                <Table className="min-w-[540px] [&_td]:px-2 [&_th]:px-2">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Permission</TableHead>
                      <TableHead>Permission key</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Inherited from</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {effective.map((permission) => (
                      <TableRow key={permission.id} data-testid={`effective-permission-${permission.id}`}>
                        <TableCell className="text-[10px] font-medium">
                          {permission.name}
                        </TableCell>
                        <TableCell className="text-[9px] font-mono text-muted-foreground">
                          {permission.key}
                        </TableCell>
                        <TableCell className="text-[10px] text-muted-foreground">
                          {getPermissionCategoryName(
                            permissionCategories,
                            permission.categoryId,
                          )}
                        </TableCell>
                        <TableCell className="text-[10px] text-muted-foreground">
                          {rolePermissionLabels.get(permission.id)?.join(", ")}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        </div>
      </SectionCard>

      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard title="Security" testId="staff-security">
          <dl className="grid gap-3 sm:grid-cols-2">
            <Field label="2FA status">
              <StatusBadge
                tone={member.twoFactorEnabled ? "success" : "muted"}
              >
                {member.twoFactorEnabled ? "Enabled" : "Not enabled"}
              </StatusBadge>
            </Field>
            <Field label="Authenticator setup">
              {authenticatorLabel(member.authenticatorStatus)}
            </Field>
            <Field label="Password reset required">
              {member.passwordResetRequired ? "Yes" : "No"}
            </Field>
            <Field label="Last password reset">
              {member.lastPasswordResetAt
                ? formatDateTime(member.lastPasswordResetAt)
                : "Never"}
            </Field>
          </dl>
        </SectionCard>

        <SectionCard title="Activity" testId="staff-activity">
          {memberActivity.length === 0 ? (
            <p className="rounded-md border border-dashed border-border bg-surface-sunken px-3 py-6 text-center text-[11px] text-muted-foreground">
              No activity recorded
            </p>
          ) : (
            <ul className="max-h-56 space-y-2 overflow-y-auto">
              {memberActivity.map((event) => (
                <li
                  key={event.id}
                  className="rounded-md border border-border bg-surface-sunken px-3 py-2"
                  data-testid="staff-activity-row"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[10px] font-medium text-foreground">
                      {event.action}
                    </p>
                    <StatusBadge
                      tone={event.outcome === "success" ? "success" : "destructive"}
                    >
                      {event.outcome === "success" ? "Success" : "Failure"}
                    </StatusBadge>
                  </div>
                  <p className="mt-1 text-[9px] text-muted-foreground">
                    {formatDateTime(event.at)} · {event.performedBy}
                    {event.detail ? ` · ${event.detail}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>
        </div>

      {dialog === "edit" ? (
        <EditStaffDialog
          staff={member}
          onClose={() => setDialog(null)}
          onSaved={(message) => notify(message)}
        />
      ) : null}
      {dialog === "roles" ? (
        <ManageRolesDialog
          staffId={member.id}
          onClose={() => setDialog(null)}
        />
      ) : null}
      {dialog === "reset-password" ? (
        <ConfirmStaffActionDialog
          title="Reset password"
          description={`Initiate a password reset for ${member.fullName}?`}
          confirmLabel="Initiate reset"
          testId="reset-password-dialog"
          onCancel={() => setDialog(null)}
          onConfirm={() => {
            resetStaffPassword(member.id);
            setDialog(null);
            notify("Password reset initiated.");
          }}
        />
      ) : null}
      {dialog === "authenticator" ? (
        <ConfirmStaffActionDialog
          title="Set up authenticator"
          description={
            member.twoFactorEnabled
              ? `Reconfigure the authenticator for ${member.fullName}?`
              : `Configure an authenticator for ${member.fullName}?`
          }
          confirmLabel="Configure authenticator"
          testId="authenticator-dialog"
          onCancel={() => setDialog(null)}
          onConfirm={() => {
            setupStaffAuthenticator(member.id);
            setDialog(null);
            notify("Authentication settings changed.");
          }}
        />
      ) : null}
      {dialog === "deactivate" ? (
        <ConfirmStaffActionDialog
          title="Deactivate staff"
          description={`Deactivate ${member.fullName}? The staff record and activity history are preserved.`}
          confirmLabel="Deactivate staff"
          destructive
          testId="deactivate-staff-dialog"
          onCancel={() => setDialog(null)}
          onConfirm={() => {
            deactivateStaff(member.id);
            setDialog(null);
            notify("Staff deactivated.");
          }}
        />
      ) : null}
      {dialog === "activate" ? (
        <ConfirmStaffActionDialog
          title="Activate staff"
          description={`Activate ${member.fullName}?`}
          confirmLabel="Activate staff"
          testId="activate-staff-dialog"
          onCancel={() => setDialog(null)}
          onConfirm={() => {
            activateStaff(member.id);
            setDialog(null);
            notify("Staff activated.");
          }}
        />
      ) : null}

      </SideDrawer>

      {toast ? (
        <div
          role="status"
          data-testid="user-management-toast"
          className="fixed right-4 bottom-4 z-[70] max-w-sm rounded-lg border border-border bg-card px-4 py-3 text-[11px] text-foreground shadow-lg"
        >
          {toast}
        </div>
      ) : null}
    </>
  );
}
