"use client";

import {
  createContext,
  useContext,
  useState,
  type ReactNode,
} from "react";

import { usePrototypeSession } from "@/features/auth/hooks/use-prototype-session";
import { createInitialUserManagementState } from "@/features/user-management/mock-data";
import type {
  AccessActivityRecord,
  ActionResult,
  UserManagementContextValue,
  UserManagementState,
} from "@/features/user-management/types";

const UserManagementContext =
  createContext<UserManagementContextValue | null>(null);

let liveActivitySequence = 0;
let createdRoleSequence = 0;
let createdPermissionSequence = 0;
let createdCategorySequence = 0;

function appendActivity(
  state: UserManagementState,
  record: Omit<AccessActivityRecord, "id">,
): UserManagementState {
  liveActivitySequence += 1;
  return {
    ...state,
    accessActivity: [
      {
        id: `access_activity_live_${String(liveActivitySequence).padStart(4, "0")}`,
        ...record,
      },
      ...state.accessActivity,
    ],
  };
}

export function UserManagementProvider({ children }: { children: ReactNode }) {
  const session = usePrototypeSession();
  const actor = session?.user.displayName ?? "Demo Operator";
  const [state, setState] = useState<UserManagementState>(
    createInitialUserManagementState,
  );

  function assignRoleToStaff(staffId: string, roleId: string): ActionResult {
    const member = state.staff.find((entry) => entry.id === staffId);
    const role = state.roles.find((entry) => entry.id === roleId);
    if (!member || !role) {
      return { ok: false, error: "Staff member or role was not found." };
    }
    if (member.roleIds.includes(roleId)) {
      return { ok: false, error: "Role is already assigned to this staff member." };
    }
    const at = new Date().toISOString();
    setState((current) =>
      appendActivity(
        {
          ...current,
          staff: current.staff.map((entry) =>
            entry.id === staffId
              ? { ...entry, roleIds: [...entry.roleIds, roleId] }
              : entry,
          ),
        },
        {
          action: "Staff role assigned",
          performedBy: actor,
          affectedType: "staff",
          affectedId: member.id,
          affectedName: member.fullName,
          at,
          outcome: "success",
          detail: role.name,
        },
      ),
    );
    return { ok: true };
  }

  function removeRoleFromStaff(staffId: string, roleId: string): ActionResult {
    const member = state.staff.find((entry) => entry.id === staffId);
    const role = state.roles.find((entry) => entry.id === roleId);
    if (!member || !role) {
      return { ok: false, error: "Staff member or role was not found." };
    }
    if (!member.roleIds.includes(roleId)) {
      return { ok: false, error: "Role is not assigned to this staff member." };
    }
    const at = new Date().toISOString();
    setState((current) =>
      appendActivity(
        {
          ...current,
          staff: current.staff.map((entry) =>
            entry.id === staffId
              ? {
                  ...entry,
                  roleIds: entry.roleIds.filter((id) => id !== roleId),
                }
              : entry,
          ),
        },
        {
          action: "Staff role removed",
          performedBy: actor,
          affectedType: "staff",
          affectedId: member.id,
          affectedName: member.fullName,
          at,
          outcome: "success",
          detail: role.name,
        },
      ),
    );
    return { ok: true };
  }

  function updateStaff(
    staffId: string,
    input: { fullName: string; email: string; phone: string },
  ): ActionResult {
    const member = state.staff.find((entry) => entry.id === staffId);
    if (!member) return { ok: false, error: "Staff member was not found." };
    const fullName = input.fullName.trim();
    const email = input.email.trim();
    const phone = input.phone.trim();
    if (!fullName || !email || !phone) {
      return { ok: false, error: "Complete all staff fields." };
    }
    if (
      state.staff.some(
        (entry) =>
          entry.id !== staffId &&
          entry.email.toLowerCase() === email.toLowerCase(),
      )
    ) {
      return { ok: false, error: "Email address is already in use." };
    }
    setState((current) => ({
      ...current,
      staff: current.staff.map((entry) =>
        entry.id === staffId
          ? { ...entry, fullName, email, phone }
          : entry,
      ),
    }));
    return { ok: true };
  }

  function deactivateStaff(staffId: string): ActionResult {
    const member = state.staff.find((entry) => entry.id === staffId);
    if (!member) return { ok: false, error: "Staff member was not found." };
    if (member.status === "inactive") {
      return { ok: false, error: "Staff member is already inactive." };
    }
    const at = new Date().toISOString();
    setState((current) =>
      appendActivity(
        {
          ...current,
          staff: current.staff.map((entry) =>
            entry.id === staffId ? { ...entry, status: "inactive" } : entry,
          ),
        },
        {
          action: "Staff deactivated",
          performedBy: actor,
          affectedType: "staff",
          affectedId: member.id,
          affectedName: member.fullName,
          at,
          outcome: "success",
        },
      ),
    );
    return { ok: true };
  }

  function activateStaff(staffId: string): ActionResult {
    const member = state.staff.find((entry) => entry.id === staffId);
    if (!member) return { ok: false, error: "Staff member was not found." };
    if (member.status === "active") {
      return { ok: false, error: "Staff member is already active." };
    }
    const at = new Date().toISOString();
    setState((current) =>
      appendActivity(
        {
          ...current,
          staff: current.staff.map((entry) =>
            entry.id === staffId ? { ...entry, status: "active" } : entry,
          ),
        },
        {
          action: "Staff activated",
          performedBy: actor,
          affectedType: "staff",
          affectedId: member.id,
          affectedName: member.fullName,
          at,
          outcome: "success",
        },
      ),
    );
    return { ok: true };
  }

  function resetStaffPassword(staffId: string): ActionResult {
    const member = state.staff.find((entry) => entry.id === staffId);
    if (!member) return { ok: false, error: "Staff member was not found." };
    const at = new Date().toISOString();
    setState((current) =>
      appendActivity(
        {
          ...current,
          staff: current.staff.map((entry) =>
            entry.id === staffId
              ? {
                  ...entry,
                  passwordResetRequired: true,
                  lastPasswordResetAt: at,
                }
              : entry,
          ),
        },
        {
          action: "Password reset initiated",
          performedBy: actor,
          affectedType: "staff",
          affectedId: member.id,
          affectedName: member.fullName,
          at,
          outcome: "success",
        },
      ),
    );
    return { ok: true };
  }

  function setupStaffAuthenticator(staffId: string): ActionResult {
    const member = state.staff.find((entry) => entry.id === staffId);
    if (!member) return { ok: false, error: "Staff member was not found." };
    const at = new Date().toISOString();
    setState((current) =>
      appendActivity(
        {
          ...current,
          staff: current.staff.map((entry) =>
            entry.id === staffId
              ? {
                  ...entry,
                  twoFactorEnabled: true,
                  authenticatorStatus: "configured",
                }
              : entry,
          ),
        },
        {
          action: "Authentication settings changed",
          performedBy: actor,
          affectedType: "staff",
          affectedId: member.id,
          affectedName: member.fullName,
          at,
          outcome: "success",
        },
      ),
    );
    return { ok: true };
  }

  function createRole(input: {
    name: string;
    description?: string;
    permissionIds: string[];
  }): ActionResult {
    const name = input.name.trim();
    const description = (input.description ?? "").trim();
    if (!name) return { ok: false, error: "Enter a role name." };
    if (
      state.roles.some(
        (entry) => entry.name.trim().toLowerCase() === name.toLowerCase(),
      )
    ) {
      return { ok: false, error: "A role with this name already exists." };
    }
    const validPermissionIds = new Set(
      state.permissions.map((permission) => permission.id),
    );
    const permissionIds = [...new Set(input.permissionIds)].filter((id) =>
      validPermissionIds.has(id),
    );
    let id = "";
    do {
      createdRoleSequence += 1;
      id = `role_custom_${String(createdRoleSequence).padStart(3, "0")}`;
    } while (state.roles.some((entry) => entry.id === id));
    const role: UserManagementState["roles"][number] = {
      id,
      name,
      description,
      createdAt: new Date().toISOString(),
      permissionIds,
    };
    setState((current) => ({
      ...current,
      roles: [role, ...current.roles],
    }));
    return { ok: true };
  }

  function updateRole(
    roleId: string,
    input: { name: string; description: string },
  ): ActionResult {
    const role = state.roles.find((entry) => entry.id === roleId);
    if (!role) return { ok: false, error: "Role was not found." };
    const name = input.name.trim();
    const description = input.description.trim();
    if (!name) {
      return { ok: false, error: "Enter a role name." };
    }
    if (
      state.roles.some(
        (entry) =>
          entry.id !== roleId &&
          entry.name.trim().toLowerCase() === name.toLowerCase(),
      )
    ) {
      return { ok: false, error: "A role with this name already exists." };
    }
    setState((current) => ({
      ...current,
      roles: current.roles.map((entry) =>
        entry.id === roleId ? { ...entry, name, description } : entry,
      ),
    }));
    return { ok: true };
  }

  function updateRolePermissions(
    roleId: string,
    permissionIds: string[],
  ): ActionResult {
    const role = state.roles.find((entry) => entry.id === roleId);
    if (!role) return { ok: false, error: "Role was not found." };
    const validIds = new Set(state.permissions.map((permission) => permission.id));
    const nextIds = [...new Set(permissionIds)].filter((id) => validIds.has(id));
    const currentIds = new Set(role.permissionIds);
    if (
      nextIds.length === role.permissionIds.length &&
      nextIds.every((id) => currentIds.has(id))
    ) {
      return { ok: false, error: "No permission changes to save." };
    }
    const added = nextIds.filter((id) => !currentIds.has(id)).length;
    const removed = role.permissionIds.filter((id) => !nextIds.includes(id)).length;
    const at = new Date().toISOString();
    setState((current) =>
      appendActivity(
        {
          ...current,
          roles: current.roles.map((entry) =>
            entry.id === roleId
              ? { ...entry, permissionIds: nextIds }
              : entry,
          ),
        },
        {
          action: "Role permissions updated",
          performedBy: actor,
          affectedType: "role",
          affectedId: role.id,
          affectedName: role.name,
          at,
          outcome: "success",
          detail: `${added} added, ${removed} removed.`,
        },
      ),
    );
    return { ok: true };
  }

  function deleteRole(roleId: string): ActionResult {
    const role = state.roles.find((entry) => entry.id === roleId);
    if (!role) return { ok: false, error: "Role was not found." };
    setState((current) => ({
      ...current,
      roles: current.roles.filter((entry) => entry.id !== roleId),
      staff: current.staff.map((entry) => ({
        ...entry,
        roleIds: entry.roleIds.filter((id) => id !== roleId),
      })),
    }));
    return { ok: true };
  }

  function createCategory(input: {
    name: string;
    description?: string;
  }): ActionResult {
    const name = input.name.trim();
    const description = (input.description ?? "").trim();
    if (!name) return { ok: false, error: "Enter a category name." };
    if (
      state.permissionCategories.some(
        (entry) => entry.name.trim().toLowerCase() === name.toLowerCase(),
      )
    ) {
      return { ok: false, error: "A category with this name already exists." };
    }
    let id = "";
    do {
      createdCategorySequence += 1;
      id = `cat_custom_${String(createdCategorySequence).padStart(3, "0")}`;
    } while (
      state.permissionCategories.some((entry) => entry.id === id)
    );
    const category: UserManagementState["permissionCategories"][number] = {
      id,
      name,
      description,
      createdAt: new Date().toISOString(),
    };
    setState((current) => ({
      ...current,
      permissionCategories: [category, ...current.permissionCategories],
    }));
    return { ok: true };
  }

  function updatePermissionCategory(
    categoryId: string,
    input: { name: string; description: string },
  ): ActionResult {
    const category = state.permissionCategories.find(
      (entry) => entry.id === categoryId,
    );
    if (!category) return { ok: false, error: "Category was not found." };
    const name = input.name.trim();
    const description = input.description.trim();
    if (!name) {
      return { ok: false, error: "Enter a category name." };
    }
    setState((current) => ({
      ...current,
      permissionCategories: current.permissionCategories.map((entry) =>
        entry.id === categoryId ? { ...entry, name, description } : entry,
      ),
    }));
    return { ok: true };
  }

  function deletePermissionCategory(categoryId: string): ActionResult {
    const category = state.permissionCategories.find(
      (entry) => entry.id === categoryId,
    );
    if (!category) return { ok: false, error: "Category was not found." };
    const removedPermissionIds = new Set(
      state.permissions
        .filter((permission) => permission.categoryId === categoryId)
        .map((permission) => permission.id),
    );
    setState((current) => ({
      ...current,
      permissionCategories: current.permissionCategories.filter(
        (entry) => entry.id !== categoryId,
      ),
      permissions: current.permissions.filter(
        (permission) => permission.categoryId !== categoryId,
      ),
      roles: current.roles.map((role) => ({
        ...role,
        permissionIds: role.permissionIds.filter(
          (id) => !removedPermissionIds.has(id),
        ),
      })),
    }));
    return { ok: true };
  }

  function createPermission(input: {
    name: string;
    key: string;
    categoryId: string;
  }): ActionResult {
    const name = input.name.trim();
    const key = input.key.trim();
    if (!name) return { ok: false, error: "Enter a permission name." };
    if (!key) return { ok: false, error: "Enter a permission codename." };
    if (!/^[a-z]+(?:_[a-z]+)*$/.test(key)) {
      return {
        ok: false,
        error: "Use lowercase letters and underscores only.",
      };
    }
    if (
      state.permissions.some(
        (permission) => permission.key.toLowerCase() === key.toLowerCase(),
      )
    ) {
      return {
        ok: false,
        error: "A permission with this codename already exists.",
      };
    }
    if (
      !state.permissionCategories.some(
        (category) => category.id === input.categoryId,
      )
    ) {
      return { ok: false, error: "Select a permission category." };
    }
    let id = "";
    do {
      createdPermissionSequence += 1;
      id = `perm_custom_${String(createdPermissionSequence).padStart(3, "0")}`;
    } while (state.permissions.some((permission) => permission.id === id));
    const permission: UserManagementState["permissions"][number] = {
      id,
      name,
      key,
      categoryId: input.categoryId,
      description: "",
      createdAt: new Date().toISOString(),
    };
    setState((current) => ({
      ...current,
      permissions: [permission, ...current.permissions],
    }));
    return { ok: true };
  }

  function updatePermission(
    permissionId: string,
    input: { name: string; categoryId: string },
  ): ActionResult {
    const permission = state.permissions.find(
      (entry) => entry.id === permissionId,
    );
    if (!permission) return { ok: false, error: "Permission was not found." };
    const name = input.name.trim();
    if (!name) return { ok: false, error: "Enter a permission name." };
    if (
      !state.permissionCategories.some((entry) => entry.id === input.categoryId)
    ) {
      return { ok: false, error: "Select a valid category." };
    }
    setState((current) => ({
      ...current,
      permissions: current.permissions.map((entry) =>
        entry.id === permissionId
          ? { ...entry, name, categoryId: input.categoryId }
          : entry,
      ),
    }));
    return { ok: true };
  }

  return (
    <UserManagementContext.Provider
      value={{
        ...state,
        assignRoleToStaff,
        removeRoleFromStaff,
        updateStaff,
        deactivateStaff,
        activateStaff,
        resetStaffPassword,
        setupStaffAuthenticator,
        createRole,
        updateRole,
        updateRolePermissions,
        deleteRole,
        createCategory,
        updatePermissionCategory,
        deletePermissionCategory,
        createPermission,
        updatePermission,
      }}
    >
      {children}
    </UserManagementContext.Provider>
  );
}

export function useUserManagement() {
  const context = useContext(UserManagementContext);
  if (!context) {
    throw new Error(
      "useUserManagement must be used inside UserManagementProvider.",
    );
  }
  return context;
}
