import type {
  PermissionCategoryRecord,
  PermissionRecord,
  RoleRecord,
  StaffRecord,
} from "@/features/user-management/types";

export function getRoleStaff(staff: StaffRecord[], roleId: string) {
  return staff.filter((member) => member.roleIds.includes(roleId));
}

export function getRoleStaffCount(staff: StaffRecord[], roleId: string) {
  return getRoleStaff(staff, roleId).length;
}

export function getRolePermissionCount(role: RoleRecord) {
  return role.permissionIds.length;
}

export function getCategoryPermissions(
  permissions: PermissionRecord[],
  categoryId: string,
) {
  return permissions.filter(
    (permission) => permission.categoryId === categoryId,
  );
}

export function getCategoryPermissionCount(
  permissions: PermissionRecord[],
  categoryId: string,
) {
  return getCategoryPermissions(permissions, categoryId).length;
}

export function getRolesUsingPermission(
  roles: RoleRecord[],
  permissionId: string,
) {
  return roles.filter((role) => role.permissionIds.includes(permissionId));
}

export function getStaffAssignedRoles(
  roles: RoleRecord[],
  member: StaffRecord,
) {
  const roleById = new Map(roles.map((role) => [role.id, role]));
  return member.roleIds
    .map((roleId) => roleById.get(roleId))
    .filter((role): role is RoleRecord => Boolean(role));
}

export function getEffectivePermissions(
  permissions: PermissionRecord[],
  roles: RoleRecord[],
  member: StaffRecord,
) {
  const assignedRoles = getStaffAssignedRoles(roles, member);
  const allowedIds = new Set(
    assignedRoles.flatMap((role) => role.permissionIds),
  );
  return permissions.filter((permission) => allowedIds.has(permission.id));
}

export function getEffectivePermissionSummary(
  permissions: PermissionRecord[],
  roles: RoleRecord[],
  member: StaffRecord,
) {
  const effective = getEffectivePermissions(permissions, roles, member);
  const categoryIds = new Set(effective.map((permission) => permission.categoryId));
  return {
    permissions: effective,
    permissionCount: effective.length,
    categoryCount: categoryIds.size,
  };
}

export function getPermissionCategoryName(
  categories: PermissionCategoryRecord[],
  categoryId: string,
) {
  return (
    categories.find((category) => category.id === categoryId)?.name ??
    "Uncategorised"
  );
}

export function formatStaffName(member: StaffRecord) {
  return member.fullName;
}

export function formatRoleList(
  roles: RoleRecord[],
  member: StaffRecord,
  visible = 2,
) {
  const assigned = getStaffAssignedRoles(roles, member);
  if (assigned.length === 0) return { visible: [], more: 0 };
  return {
    visible: assigned.slice(0, visible),
    more: Math.max(0, assigned.length - visible),
  };
}
