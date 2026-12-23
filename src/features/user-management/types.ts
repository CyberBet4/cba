export type StaffStatus = "active" | "inactive";

export type AuthenticatorStatus = "configured" | "pending" | "not-configured";

export interface StaffRecord {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  status: StaffStatus;
  createdAt: string;
  lastLoginAt: string | null;
  twoFactorEnabled: boolean;
  authenticatorStatus: AuthenticatorStatus;
  passwordResetRequired: boolean;
  lastPasswordResetAt: string | null;
  roleIds: string[];
}

export interface RoleRecord {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  permissionIds: string[];
}

export interface PermissionCategoryRecord {
  id: string;
  name: string;
  description: string;
  createdAt: string;
}

export interface PermissionRecord {
  id: string;
  name: string;
  key: string;
  categoryId: string;
  description: string;
  createdAt: string;
}

export type AccessActivityType =
  | "Staff role assigned"
  | "Staff role removed"
  | "Role permissions updated"
  | "Staff activated"
  | "Staff deactivated"
  | "Authentication settings changed"
  | "Password reset initiated";

export interface AccessActivityRecord {
  id: string;
  action: AccessActivityType;
  performedBy: string;
  affectedType: "staff" | "role";
  affectedId: string;
  affectedName: string;
  at: string;
  outcome: "success" | "failure";
  detail?: string;
}

export interface UserManagementState {
  staff: StaffRecord[];
  roles: RoleRecord[];
  permissionCategories: PermissionCategoryRecord[];
  permissions: PermissionRecord[];
  accessActivity: AccessActivityRecord[];
}

export interface ActionResult {
  ok: boolean;
  error?: string;
}

export interface UserManagementContextValue extends UserManagementState {
  assignRoleToStaff: (staffId: string, roleId: string) => ActionResult;
  removeRoleFromStaff: (staffId: string, roleId: string) => ActionResult;
  updateStaff: (
    staffId: string,
    input: { fullName: string; email: string; phone: string },
  ) => ActionResult;
  deactivateStaff: (staffId: string) => ActionResult;
  activateStaff: (staffId: string) => ActionResult;
  resetStaffPassword: (staffId: string) => ActionResult;
  setupStaffAuthenticator: (staffId: string) => ActionResult;
  createRole: (input: {
    name: string;
    description?: string;
    permissionIds: string[];
  }) => ActionResult;
  updateRole: (
    roleId: string,
    input: { name: string; description: string },
  ) => ActionResult;
  updateRolePermissions: (
    roleId: string,
    permissionIds: string[],
  ) => ActionResult;
  deleteRole: (roleId: string) => ActionResult;
  createCategory: (input: {
    name: string;
    description?: string;
  }) => ActionResult;
  updatePermissionCategory: (
    categoryId: string,
    input: { name: string; description: string },
  ) => ActionResult;
  deletePermissionCategory: (categoryId: string) => ActionResult;
  createPermission: (input: {
    name: string;
    key: string;
    categoryId: string;
  }) => ActionResult;
  updatePermission: (
    permissionId: string,
    input: { name: string; categoryId: string },
  ) => ActionResult;
}
