import type {
  AccessActivityRecord,
  PermissionCategoryRecord,
  PermissionRecord,
  RoleRecord,
  StaffRecord,
  UserManagementState,
} from "@/features/user-management/types";

interface CategorySeed {
  id: string;
  name: string;
  description: string;
  resourceKey: string;
  resourceLabel: string;
}

const CATEGORY_SEEDS: CategorySeed[] = [
  {
    id: "cat_transaction_management",
    name: "Transaction Management",
    description: "Transaction viewing, reversal and processing controls.",
    resourceKey: "transactions",
    resourceLabel: "transactions",
  },
  {
    id: "cat_account_management",
    name: "Account Management",
    description: "Customer account setup, maintenance and balances.",
    resourceKey: "accounts",
    resourceLabel: "accounts",
  },
  {
    id: "cat_customer_management",
    name: "Customer Management",
    description: "Customer profile and relationship administration.",
    resourceKey: "customers",
    resourceLabel: "customers",
  },
  {
    id: "cat_loan_management",
    name: "Loan Management",
    description: "Loan origination, servicing and repayment controls.",
    resourceKey: "loans",
    resourceLabel: "loans",
  },
  {
    id: "cat_loan_management_duplicate",
    name: "Loan Management",
    description: "Legacy loan administration permissions retained for review.",
    resourceKey: "legacy_loans",
    resourceLabel: "legacy loans",
  },
  {
    id: "cat_savings_management",
    name: "Savings Management",
    description: "Savings products, plans and withdrawal controls.",
    resourceKey: "savings",
    resourceLabel: "savings accounts",
  },
  {
    id: "cat_card_management",
    name: "Card Management",
    description: "Card issuance, limits and status controls.",
    resourceKey: "cards",
    resourceLabel: "cards",
  },
  {
    id: "cat_dispute_management",
    name: "Dispute Management",
    description: "Dispute intake, investigation and resolution.",
    resourceKey: "disputes",
    resourceLabel: "disputes",
  },
  {
    id: "cat_reporting_analytics",
    name: "Reporting & Analytics",
    description: "Operational reports, dashboards and exports.",
    resourceKey: "reports",
    resourceLabel: "reports",
  },
  {
    id: "cat_user_management",
    name: "User Management",
    description: "Staff records, access status and account administration.",
    resourceKey: "staff",
    resourceLabel: "staff records",
  },
  {
    id: "cat_role_permissions",
    name: "Role & Permission Management",
    description: "Roles, permission categories and access assignments.",
    resourceKey: "roles",
    resourceLabel: "roles and permissions",
  },
  {
    id: "cat_system_configuration",
    name: "System Configuration",
    description: "Platform configuration and administrative controls.",
    resourceKey: "system",
    resourceLabel: "system configuration",
  },
  {
    id: "cat_branding",
    name: "Branding Management",
    description: "Brand assets and presentation configuration.",
    resourceKey: "branding",
    resourceLabel: "branding",
  },
  {
    id: "cat_device_management",
    name: "Device Management",
    description: "Device models, inventory and assignments.",
    resourceKey: "devices",
    resourceLabel: "devices",
  },
  {
    id: "cat_mobile_app",
    name: "Mobile App Management",
    description: "Mobile releases, versions and device telemetry.",
    resourceKey: "mobile_app",
    resourceLabel: "mobile app settings",
  },
  {
    id: "cat_provider_management",
    name: "Provider Management",
    description: "Provider configurations, health and performance.",
    resourceKey: "providers",
    resourceLabel: "providers",
  },
  {
    id: "cat_notifications",
    name: "Notification Management",
    description: "Notification templates, delivery and preferences.",
    resourceKey: "notifications",
    resourceLabel: "notifications",
  },
  {
    id: "cat_audit_compliance",
    name: "Audit & Compliance",
    description: "Audit review, compliance checks and evidence.",
    resourceKey: "audit",
    resourceLabel: "audit records",
  },
  {
    id: "cat_kyc",
    name: "KYC Management",
    description: "Identity verification and customer due diligence.",
    resourceKey: "kyc",
    resourceLabel: "KYC records",
  },
  {
    id: "cat_documents",
    name: "Document Management",
    description: "Document review, storage and verification.",
    resourceKey: "documents",
    resourceLabel: "documents",
  },
  {
    id: "cat_tier_management",
    name: "Tier Management",
    description: "Customer tier upgrades and eligibility controls.",
    resourceKey: "tiers",
    resourceLabel: "customer tiers",
  },
  {
    id: "cat_commissions",
    name: "Commission Management",
    description: "Commission rules, calculations and review.",
    resourceKey: "commissions",
    resourceLabel: "commissions",
  },
  {
    id: "cat_fees",
    name: "Fee & Charge Management",
    description: "Fee schedules, charges and waivers.",
    resourceKey: "fees",
    resourceLabel: "fees and charges",
  },
  {
    id: "cat_treasury",
    name: "Treasury Management",
    description: "Liquidity, funding and treasury operations.",
    resourceKey: "treasury",
    resourceLabel: "treasury operations",
  },
  {
    id: "cat_accounting_operations",
    name: "Accounting Operations",
    description: "Postings, ledger controls and unaccounted transactions.",
    resourceKey: "accounting",
    resourceLabel: "accounting entries",
  },
  {
    id: "cat_teller_operations",
    name: "Teller Operations",
    description: "Teller transactions, cash controls and approvals.",
    resourceKey: "teller",
    resourceLabel: "teller operations",
  },
  {
    id: "cat_branch_operations",
    name: "Branch Operations",
    description: "Branch activity, staffing and service controls.",
    resourceKey: "branches",
    resourceLabel: "branches",
  },
  {
    id: "cat_approval_workflow",
    name: "Approval Workflow",
    description: "Approval queues, decisions and delegations.",
    resourceKey: "approvals",
    resourceLabel: "approvals",
  },
  {
    id: "cat_settlement",
    name: "Settlement Management",
    description: "Settlement batches, cycles and exceptions.",
    resourceKey: "settlements",
    resourceLabel: "settlements",
  },
  {
    id: "cat_reconciliation",
    name: "Reconciliation",
    description: "Statement matching, breaks and investigations.",
    resourceKey: "reconciliation",
    resourceLabel: "reconciliation records",
  },
  {
    id: "cat_product_management",
    name: "Product Management",
    description: "Product catalogue, configuration and lifecycle.",
    resourceKey: "products",
    resourceLabel: "products",
  },
  {
    id: "cat_limit_management",
    name: "Limit Management",
    description: "Transaction, account and channel limits.",
    resourceKey: "limits",
    resourceLabel: "limits",
  },
  {
    id: "cat_security_authentication",
    name: "Security & Authentication",
    description: "Authentication settings and security controls.",
    resourceKey: "security",
    resourceLabel: "security settings",
  },
  {
    id: "cat_data_export",
    name: "Data Export",
    description: "Bulk exports and report downloads.",
    resourceKey: "exports",
    resourceLabel: "exports",
  },
  {
    id: "cat_access_activity",
    name: "Access Activity",
    description: "Staff access events and audit history.",
    resourceKey: "access_activity",
    resourceLabel: "access activity",
  },
  {
    id: "cat_integration_management",
    name: "Integration Management",
    description: "Integration configuration and monitoring.",
    resourceKey: "integrations",
    resourceLabel: "integrations",
  },
  {
    id: "cat_api_management",
    name: "API Management",
    description: "API clients, credentials and usage controls.",
    resourceKey: "api",
    resourceLabel: "API clients",
  },
  {
    id: "cat_customer_support",
    name: "Customer Support",
    description: "Support tickets and customer assistance.",
    resourceKey: "support",
    resourceLabel: "support tickets",
  },
  {
    id: "cat_campaign_management",
    name: "Campaign Management",
    description: "Customer campaigns and promotional controls.",
    resourceKey: "campaigns",
    resourceLabel: "campaigns",
  },
];

const ACTION_TEMPLATES = [
  { verb: "view", label: "View" },
  { verb: "create", label: "Create" },
  { verb: "edit", label: "Edit" },
  { verb: "delete", label: "Delete" },
  { verb: "approve", label: "Approve" },
  { verb: "export", label: "Export" },
  { verb: "assign", label: "Assign" },
  { verb: "configure", label: "Configure" },
];

const CATEGORY_EXTRA_PERMISSIONS: Record<
  string,
  Array<{ name: string; key: string }>
> = {
  cat_transaction_management: [
    { name: "View transactions", key: "view_transactions" },
    { name: "Reverse transaction", key: "reverse_transaction" },
    { name: "Approve transaction reversal", key: "approve_transaction_reversal" },
    { name: "Edit transaction notes", key: "edit_transaction_notes" },
    { name: "Export transactions", key: "export_transactions" },
    { name: "Configure transaction rules", key: "configure_transaction_rules" },
    { name: "Manage transaction limits", key: "manage_transaction_limits" },
    { name: "View transaction disputes", key: "view_transaction_disputes" },
  ],
  cat_account_management: [
    { name: "View account details", key: "view_account_details" },
    { name: "Create account", key: "create_account" },
    { name: "Edit account details", key: "edit_account_details" },
    { name: "Freeze account", key: "freeze_account" },
    { name: "Close account", key: "close_account" },
    { name: "View account balances", key: "view_account_balances" },
    { name: "Export accounts", key: "export_accounts" },
    { name: "Configure account controls", key: "configure_account_controls" },
  ],
};

function seededPermissions() {
  const permissions: PermissionRecord[] = [];
  let index = 0;

  CATEGORY_SEEDS.forEach((category, categoryIndex) => {
    const count = categoryIndex < 12 ? 8 : 7;
    const explicit = CATEGORY_EXTRA_PERMISSIONS[category.id];
    for (let position = 0; position < count; position += 1) {
      index += 1;
      const template = ACTION_TEMPLATES[position % ACTION_TEMPLATES.length];
      const explicitEntry = explicit?.[position];
      const name =
        explicitEntry?.name ??
        `${template.label} ${category.resourceLabel}`;
      const key =
        explicitEntry?.key ?? `${template.verb}_${category.resourceKey}`;
      permissions.push({
        id: `perm_${String(index).padStart(3, "0")}`,
        name,
        key,
        categoryId: category.id,
        description: `${name} permission.`,
        createdAt: `2025-${String((categoryIndex % 12) + 1).padStart(2, "0")}-${String((position % 24) + 1).padStart(2, "0")}T09:00:00.000Z`,
      });
    }
  });

  return permissions;
}

function permissionIdsInCategories(
  categories: PermissionCategoryRecord[],
  permissions: PermissionRecord[],
  categoryNames: string[],
) {
  const categoryIds = new Set(
    categories
      .filter((category) => categoryNames.includes(category.name))
      .map((category) => category.id),
  );
  return permissions
    .filter((permission) => categoryIds.has(permission.categoryId))
    .map((permission) => permission.id);
}

function seededRoles(
  categories: PermissionCategoryRecord[],
  permissions: PermissionRecord[],
): RoleRecord[] {
  const allIds = permissions.map((permission) => permission.id);
  const idsFor = (categoryNames: string[]) =>
    permissionIdsInCategories(categories, permissions, categoryNames);
  const firstMatching = (categoryId: string) =>
    permissions.filter((permission) => permission.categoryId === categoryId).map((permission) => permission.id);

  const fixedKeys = (keys: string[]) =>
    permissions
      .filter((permission) => keys.includes(permission.key))
      .map((permission) => permission.id);

  return [
    {
      id: "role_super_administrator",
      name: "Super Administrator",
      description: "Full platform access across all modules and controls.",
      createdAt: "2024-01-10T08:00:00.000Z",
      permissionIds: allIds,
    },
    {
      id: "role_operations_manager",
      name: "Banking Operations Manager",
      description: "Manages customer, account and transaction operations.",
      createdAt: "2024-02-14T08:00:00.000Z",
      permissionIds: idsFor([
        "Transaction Management",
        "Account Management",
        "Customer Management",
        "Savings Management",
        "Card Management",
        "Dispute Management",
        "Teller Operations",
        "Branch Operations",
        "Approval Workflow",
        "Settlement Management",
        "Reconciliation",
        "Limit Management",
        "Fee & Charge Management",
        "Commission Management",
      ]),
    },
    {
      id: "role_operations_officer",
      name: "Banking Operations Officer",
      description: "Handles day-to-day customer and account operations.",
      createdAt: "2024-02-20T08:00:00.000Z",
      permissionIds: idsFor([
        "Transaction Management",
        "Account Management",
        "Customer Management",
        "Savings Management",
        "Card Management",
        "Teller Operations",
        "Document Management",
      ]),
    },
    {
      id: "role_compliance_officer",
      name: "Compliance Officer",
      description: "Reviews KYC, compliance and audit activity.",
      createdAt: "2024-03-05T08:00:00.000Z",
      permissionIds: idsFor([
        "KYC Management",
        "Audit & Compliance",
        "Document Management",
        "Access Activity",
        "Customer Management",
        "Reporting & Analytics",
      ]),
    },
    {
      id: "role_customer_service",
      name: "Customer Service Officer",
      description: "Supports customer maintenance and service requests.",
      createdAt: "2024-03-18T08:00:00.000Z",
      permissionIds: idsFor([
        "Customer Management",
        "Account Management",
        "Document Management",
        "Tier Management",
        "Notification Management",
        "Customer Support",
      ]),
    },
    {
      id: "role_teller_supervisor",
      name: "Teller Supervisor",
      description: "Supervises teller transactions and branch approvals.",
      createdAt: "2024-04-02T08:00:00.000Z",
      permissionIds: idsFor([
        "Teller Operations",
        "Transaction Management",
        "Approval Workflow",
        "Settlement Management",
        "Branch Operations",
        "Limit Management",
      ]),
    },
    {
      id: "role_credit_analyst",
      name: "Credit Analyst",
      description: "Assesses credit applications and customer limits.",
      createdAt: "2024-04-22T08:00:00.000Z",
      permissionIds: idsFor([
        "Loan Management",
        "Limit Management",
        "Customer Management",
        "Reporting & Analytics",
      ]),
    },
    {
      id: "role_loan_reviewer",
      name: "Loan Review Officer",
      description: "Reviews loan decisions and documentation.",
      createdAt: "2024-05-09T08:00:00.000Z",
      permissionIds: [
        ...firstMatching("cat_loan_management"),
        ...firstMatching("cat_loan_management_duplicate"),
        ...idsFor(["Approval Workflow", "Document Management", "Limit Management"]),
      ],
    },
    {
      id: "role_it_administrator",
      name: "IT Administrator",
      description: "Maintains users, integrations and system settings.",
      createdAt: "2024-05-24T08:00:00.000Z",
      permissionIds: idsFor([
        "User Management",
        "Role & Permission Management",
        "System Configuration",
        "Branding Management",
        "Device Management",
        "Mobile App Management",
        "Provider Management",
        "Integration Management",
        "API Management",
        "Security & Authentication",
      ]),
    },
    {
      id: "role_internal_auditor",
      name: "Internal Auditor",
      description: "Reviews reports, audit evidence and access history.",
      createdAt: "2024-06-11T08:00:00.000Z",
      permissionIds: unique([
        ...idsFor([
          "Audit & Compliance",
          "Access Activity",
          "Reporting & Analytics",
          "Data Export",
        ]),
        ...fixedKeys([
          "view_transactions",
          "view_account_details",
        ]),
      ]),
    },
  ];
}

function unique<T>(values: T[]) {
  return [...new Set(values)];
}

const STAFF_NAMES = [
  "Demo Operator",
  "Triumph Anazia",
  "Amina Bello",
  "System Administrator",
  "Chinedu Okafor",
  "Amaka Nwosu",
  "Tunde Balogun",
  "Ngozi Adeyemi",
  "Samuel Eze",
  "Fatima Bello",
  "Emeka Okonkwo",
  "Aisha Mohammed",
  "Olumide Adebayo",
  "Kelechi Umeh",
  "Zainab Ibrahim",
  "Babatunde Sanni",
  "Ifeoma Nnamdi",
  "Yusuf Lawal",
  "Adaeze Obi",
  "Musa Abdullahi",
  "Funke Adekunle",
  "Obinna Nwankwo",
  "Halima Musa",
  "Segun Ogunleye",
  "Chinelo Ani",
  "Ibrahim Danjuma",
  "Blessing Etim",
  "Kunle Adebisi",
  "Maryam Sule",
  "Chuka Nnaji",
  "Temitope Alade",
  "Sadiq Bello",
  "Grace Ominyi",
  "Abdulrahman Sani",
];

const STAFF_ROLE_IDS: string[][] = [
  ["role_super_administrator", "role_operations_manager", "role_it_administrator"],
  ["role_operations_manager", "role_teller_supervisor"],
  ["role_compliance_officer", "role_internal_auditor"],
  ["role_it_administrator", "role_super_administrator"],
  ["role_operations_officer"],
  ["role_customer_service"],
  ["role_credit_analyst"],
  ["role_loan_reviewer"],
  ["role_teller_supervisor"],
  ["role_operations_officer", "role_customer_service"],
  ["role_compliance_officer"],
  ["role_customer_service", "role_operations_officer"],
  ["role_credit_analyst", "role_loan_reviewer"],
  ["role_operations_manager"],
  ["role_internal_auditor"],
  ["role_customer_service"],
  ["role_teller_supervisor", "role_operations_officer"],
  ["role_it_administrator"],
  ["role_loan_reviewer", "role_credit_analyst"],
  ["role_operations_officer"],
  ["role_operations_officer", "role_teller_supervisor"],
  ["role_compliance_officer", "role_internal_auditor"],
  ["role_customer_service"],
  ["role_operations_manager", "role_credit_analyst"],
  ["role_loan_reviewer"],
  ["role_it_administrator", "role_operations_officer"],
  ["role_customer_service"],
  ["role_teller_supervisor"],
  ["role_compliance_officer"],
  ["role_operations_officer", "role_loan_reviewer"],
  ["role_customer_service", "role_operations_officer", "role_teller_supervisor"],
  ["role_credit_analyst"],
  ["role_customer_service"],
  [],
];

function slugEmail(name: string) {
  return `${name.toLowerCase().replaceAll(/[^a-z0-9]+/g, ".").replace(/^\.+|\.+$/g, "")}@payrep.ng`;
}

function seededStaff(): StaffRecord[] {
  return STAFF_NAMES.map((name, index) => {
    const number = index + 1;
    const isInactive = index === 32;
    const twoFactorEnabled =
      index === 3
        ? false
        : index === 0 || index === 1
          ? true
          : index % 5 !== 0 && index % 8 !== 0;
    const authenticatorStatus = twoFactorEnabled
      ? "configured"
      : index % 2 === 0
        ? "not-configured"
        : "pending";
    const createdAt = new Date(
      Date.UTC(2024 + (index % 2), index % 12, 3 + (index % 24), 8, 0, 0),
    ).toISOString();
    return {
      id: `staff_${String(number).padStart(3, "0")}`,
      fullName: name,
      email:
        index === 0
          ? "operations@payrep.ng"
          : index === 3
            ? "system.admin@payrep.ng"
            : slugEmail(name),
      phone: `+234 80${String(3 + (index % 7))} ${String(200 + index * 3).padStart(3, "0")} ${String(1100 + index * 37).slice(-4)}`,
      status: isInactive ? "inactive" : "active",
      createdAt,
      lastLoginAt:
        index === 34 - 1
          ? null
          : isInactive
            ? "2026-10-12T09:15:00.000Z"
            : new Date(
                Date.UTC(2026, 11, 22 - (index % 20), 8 + (index % 9), 12 + (index % 40), 0),
              ).toISOString(),
      twoFactorEnabled,
      authenticatorStatus,
      passwordResetRequired: [11, 22, 34].includes(number),
      lastPasswordResetAt:
        index % 4 === 0
          ? null
          : `2026-${String((index % 9) + 1).padStart(2, "0")}-${String((index % 24) + 1).padStart(2, "0")}T11:30:00.000Z`,
      roleIds: [...STAFF_ROLE_IDS[index]],
    };
  });
}

function seededActivity(
  staff: StaffRecord[],
  roles: RoleRecord[],
): AccessActivityRecord[] {
  const records: AccessActivityRecord[] = [];
  let sequence = 0;
  const add = (
    record: Omit<AccessActivityRecord, "id"> & { id?: string },
  ) => {
    sequence += 1;
    records.push({
      id: record.id ?? `access_activity_${String(sequence).padStart(3, "0")}`,
      ...record,
    });
  };

  const roleNameById = new Map(roles.map((role) => [role.id, role.name]));
  for (const member of staff) {
    if (member.roleIds.length === 0) continue;
    add({
      action: "Staff role assigned",
      performedBy: "Demo Operator",
      affectedType: "staff",
      affectedId: member.id,
      affectedName: member.fullName,
      at: new Date(
        new Date(member.createdAt).getTime() + 2 * 60 * 60 * 1000,
      ).toISOString(),
      outcome: "success",
      detail: member.roleIds.map((id) => roleNameById.get(id)).join(", "),
    });
  }

  add({
    action: "Role permissions updated",
    performedBy: "Amina Bello",
    affectedType: "role",
    affectedId: "role_compliance_officer",
    affectedName: "Compliance Officer",
    at: "2026-12-14T10:20:00.000Z",
    outcome: "success",
    detail: "Permission set reviewed.",
  });
  add({
    action: "Role permissions updated",
    performedBy: "Demo Operator",
    affectedType: "role",
    affectedId: "role_operations_manager",
    affectedName: "Banking Operations Manager",
    at: "2026-12-12T14:05:00.000Z",
    outcome: "success",
    detail: "Approval workflow permissions updated.",
  });
  add({
    action: "Staff deactivated",
    performedBy: "Demo Operator",
    affectedType: "staff",
    affectedId: "staff_033",
    affectedName: staff[32]?.fullName ?? "Grace Ominyi",
    at: "2026-12-15T09:40:00.000Z",
    outcome: "success",
  });
  add({
    action: "Staff activated",
    performedBy: "Amina Bello",
    affectedType: "staff",
    affectedId: "staff_031",
    affectedName: staff[30]?.fullName ?? "Temitope Alade",
    at: "2026-12-10T08:30:00.000Z",
    outcome: "success",
  });
  add({
    action: "Staff role removed",
    performedBy: "Demo Operator",
    affectedType: "staff",
    affectedId: "staff_025",
    affectedName: staff[24]?.fullName ?? "Chinelo Ani",
    at: "2026-12-09T12:10:00.000Z",
    outcome: "success",
  });
  add({
    action: "Authentication settings changed",
    performedBy: "Demo Operator",
    affectedType: "staff",
    affectedId: "staff_006",
    affectedName: staff[5]?.fullName ?? "Amaka Nwosu",
    at: "2026-12-18T11:15:00.000Z",
    outcome: "success",
  });
  add({
    action: "Password reset initiated",
    performedBy: "Triumph Anazia",
    affectedType: "staff",
    affectedId: "staff_012",
    affectedName: staff[11]?.fullName ?? "Aisha Mohammed",
    at: "2026-12-17T15:25:00.000Z",
    outcome: "success",
  });
  add({
    action: "Password reset initiated",
    performedBy: "Demo Operator",
    affectedType: "staff",
    affectedId: "staff_034",
    affectedName: staff[33]?.fullName ?? "Abdulrahman Sani",
    at: "2026-12-16T13:05:00.000Z",
    outcome: "failure",
    detail: "Staff record is active and requires an authenticated session.",
  });

  return records.sort(
    (left, right) => new Date(right.at).getTime() - new Date(left.at).getTime(),
  );
}

export function createInitialUserManagementState(): UserManagementState {
  const permissionCategories: PermissionCategoryRecord[] =
    CATEGORY_SEEDS.map((category, index) => ({
      id: category.id,
      name: category.name,
      description: category.description,
      createdAt: `2024-${String((index % 12) + 1).padStart(2, "0")}-15T08:00:00.000Z`,
    }));
  const permissions = seededPermissions();
  const roles = seededRoles(permissionCategories, permissions);
  const staff = seededStaff();
  return {
    staff,
    roles,
    permissionCategories,
    permissions,
    accessActivity: seededActivity(staff, roles),
  };
}
