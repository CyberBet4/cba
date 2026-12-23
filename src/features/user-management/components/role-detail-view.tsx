"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Settings2 } from "lucide-react";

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
  DeleteRoleDialog,
  RoleEditDialog,
} from "@/features/user-management/components/role-dialogs";
import { RolePermissionDialog } from "@/features/user-management/components/role-permission-dialog";
import {
  getCategoryPermissionCount,
  getRolePermissionCount,
  getRoleStaff,
  getRoleStaffCount,
} from "@/features/user-management/lib/user-management";
import { formatDate, formatDateTime } from "@/features/reporting/lib/format";

export function RoleDetailView({
  roleId,
  onClose,
  onDeleted,
}: {
  roleId: string;
  onClose?: () => void;
  onDeleted?: () => void;
}) {
  const router = useRouter();
  const {
    roles,
    permissions,
    permissionCategories,
    staff,
  } = useUserManagement();
  const role = roles.find((entry) => entry.id === roleId);
  const [configureOpen, setConfigureOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const groupedPermissions = useMemo(() => {
    if (!role) return [];
    const allowed = new Set(role.permissionIds);
    return permissionCategories
      .map((category) => ({
        category,
        permissions: permissions.filter(
          (permission) =>
            permission.categoryId === category.id && allowed.has(permission.id),
        ),
      }))
      .filter((entry) => entry.permissions.length > 0);
  }, [role, permissions, permissionCategories]);

  const assignedStaff = useMemo(
    () => (role ? getRoleStaff(staff, role.id) : []),
    [role, staff],
  );

  function notify(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(null), 3000);
  }

  const close = onClose ?? (() => router.push("/user-management/roles"));

  if (!role) {
    return (
      <SideDrawer
        title="Role not found"
        description="This role is not available in the prototype dataset."
        onClose={close}
        testId="role-detail-drawer"
        contentTestId="role-detail"
      >
        <div className="space-y-4">
          <p
            className="text-[11px] text-muted-foreground"
            data-testid="role-detail-not-found"
          >
            Close this panel to return to the Roles directory.
          </p>
        </div>
      </SideDrawer>
    );
  }

  return (
    <>
      <SideDrawer
        title={role.name}
        description={role.description}
        onClose={close}
        testId="role-detail-drawer"
        contentTestId="role-detail"
      >
        <div className="space-y-4">
          <div
            className="flex flex-wrap items-center gap-2"
            data-testid="role-detail-actions"
          >
            <Button
              type="button"
              onClick={() => setConfigureOpen(true)}
              data-testid="role-detail-configure"
            >
              <Settings2 className="size-3" aria-hidden="true" />
              Configure permissions
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setEditOpen(true)}
              data-testid="role-detail-edit"
            >
              Edit role
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setDeleteOpen(true)}
              data-testid="role-detail-delete"
            >
              Delete role
            </Button>
          </div>

      <SectionCard title="Role details" testId="role-detail-overview">
        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Role name">{role.name}</Field>
          <Field label="Description">{role.description}</Field>
          <Field label="Permissions">
            <span className="tabular-nums">{getRolePermissionCount(role)}</span>
          </Field>
          <Field label="Staff assigned">
            <span className="tabular-nums">
              {getRoleStaffCount(staff, role.id)}
            </span>
          </Field>
          <Field label="Created">{formatDate(role.createdAt)}</Field>
        </dl>
      </SectionCard>

      <SectionCard
        title="Permissions"
        testId="role-detail-permissions"
        action={
          <Badge variant="outline" data-testid="role-permission-total">
            {role.permissionIds.length}
          </Badge>
        }
      >
        {groupedPermissions.length === 0 ? (
          <p className="rounded-md border border-dashed border-border bg-surface-sunken px-3 py-6 text-center text-[11px] text-muted-foreground">
            No permissions assigned
          </p>
        ) : (
          <div className="max-h-[440px] space-y-3 overflow-y-auto pr-1">
            {groupedPermissions.map(({ category, permissions: categoryPermissions }) => (
              <div
                key={category.id}
                className="rounded-lg border border-border"
                data-testid={`role-permission-group-${category.id}`}
              >
                <div className="flex items-center justify-between gap-2 border-b border-border bg-surface-sunken px-3 py-2">
                  <div>
                    <p className="text-[11px] font-semibold text-foreground">
                      {category.name}
                    </p>
                    <p className="mt-0.5 text-[9px] text-muted-foreground">
                      {category.description}
                    </p>
                  </div>
                  <Badge variant="outline">
                    {categoryPermissions.length} of{" "}
                    {getCategoryPermissionCount(permissions, category.id)}
                  </Badge>
                </div>
                <ul className="divide-y divide-border">
                  {categoryPermissions.map((permission) => (
                    <li
                      key={permission.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
                      data-testid={`role-permission-row-${permission.id}`}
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
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="Staff assigned"
        testId="role-detail-staff"
        action={
          <Badge variant="outline" data-testid="role-staff-total">
            {assignedStaff.length}
          </Badge>
        }
      >
        {assignedStaff.length === 0 ? (
          <p className="rounded-md border border-dashed border-border bg-surface-sunken px-3 py-6 text-center text-[11px] text-muted-foreground">
            No staff assigned
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table className="min-w-[620px] [&_td]:px-2 [&_th]:px-2">
              <TableHeader>
                <TableRow>
                  <TableHead>Staff</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>2FA</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Last login</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {assignedStaff.map((member) => (
                  <TableRow
                    key={member.id}
                    data-testid={`role-staff-row-${member.id}`}
                  >
                    <TableCell>
                      <Link
                        href={`/user-management/staff/${member.id}`}
                        className="text-[11px] font-medium text-foreground hover:underline"
                      >
                        {member.fullName}
                      </Link>
                      <p className="mt-0.5 text-[9px] text-muted-foreground">
                        {member.email}
                      </p>
                    </TableCell>
                    <TableCell className="text-[10px] text-muted-foreground">
                      {member.phone}
                    </TableCell>
                    <TableCell>
                      <StatusBadge
                        tone={member.twoFactorEnabled ? "success" : "muted"}
                      >
                        {member.twoFactorEnabled ? "Enabled" : "Not enabled"}
                      </StatusBadge>
                    </TableCell>
                    <TableCell>
                      <StatusBadge
                        tone={member.status === "active" ? "success" : "muted"}
                      >
                        {member.status === "active" ? "Active" : "Inactive"}
                      </StatusBadge>
                    </TableCell>
                    <TableCell className="text-[10px] whitespace-nowrap text-muted-foreground">
                      {member.lastLoginAt
                        ? formatDateTime(member.lastLoginAt)
                        : "Never"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </SectionCard>

        </div>

      {configureOpen ? (
        <RolePermissionDialog
          key={role.id}
          roleId={role.id}
          onClose={() => setConfigureOpen(false)}
          onSaved={notify}
        />
      ) : null}
      {editOpen ? (
        <RoleEditDialog
          key={role.id}
          role={role}
          onClose={() => setEditOpen(false)}
        />
      ) : null}
      {deleteOpen ? (
        <DeleteRoleDialog
          key={role.id}
          role={role}
          onClose={() => setDeleteOpen(false)}
          onDeleted={() => {
            if (onDeleted) onDeleted();
            else router.push("/user-management/roles");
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
