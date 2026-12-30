import {
  Activity,
  BarChart3,
  Calculator,
  KeyRound,
  LayoutDashboard,
  MonitorSmartphone,
  PiggyBank,
  Settings,
  ShieldCheck,
  Smartphone,
  UserCog,
  UserRound,
  Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

/**
 * Navigation source of truth. This describes the observed CBA hierarchy and
 * the proposed frontend grouping. No permission filtering is applied here;
 * permission-aware rendering will be added after QA confirms the access model.
 */

export interface NavLink {
  type: "link";
  label: string;
  href: string;
  icon: LucideIcon;
}

export interface NavGroup {
  type: "group";
  id: string;
  label: string;
  icon: LucideIcon;
  children: Array<{
    label: string;
    href: string;
  }>;
}

export type NavEntry = NavLink | NavGroup;

export interface NavSection {
  label: string;
  items: NavEntry[];
}

export const navigationSections: NavSection[] = [
  {
    label: "Workspace",
    items: [
      {
        type: "link",
        label: "Overview",
        href: "/overview",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    label: "Operations",
    items: [
      {
        type: "group",
        id: "customer-management",
        label: "Customer Management",
        icon: Users,
        children: [
          { label: "Customers", href: "/customers" },
          {
            label: "Tier Upgrade Requests",
            href: "/customers/tier-upgrade-requests",
          },
        ],
      },
      {
        type: "group",
        id: "device-management",
        label: "Device Management",
        icon: MonitorSmartphone,
        children: [{ label: "Devices", href: "/devices" }],
      },
    ],
  },
  {
    label: "Financial Operations",
    items: [
      {
        type: "group",
        id: "accounting",
        label: "Accounting",
        icon: Calculator,
        children: [
          { label: "Postings", href: "/accounting/postings" },
          {
            label: "Unaccounted Transactions",
            href: "/accounting/unaccounted-transactions",
          },
        ],
      },
      {
        type: "group",
        id: "investments",
        label: "Investments",
        icon: PiggyBank,
        children: [
          { label: "Fixed Deposit", href: "/investments/fixed-deposit" },
          {
            label: "Savings Products",
            href: "/investments/savings-products",
          },
          { label: "Savings Book", href: "/investments/savings-book" },
        ],
      },
    ],
  },
  {
    label: "Administration",
    items: [
      {
        type: "group",
        id: "user-management",
        label: "User Management",
        icon: Users,
        children: [
          { label: "Staff", href: "/user-management/staff" },
          { label: "Roles", href: "/user-management/roles" },
          {
            label: "Permission Categories",
            href: "/user-management/permission-categories",
          },
          { label: "Permissions", href: "/user-management/permissions" },
          { label: "Access Activity", href: "/user-management/access-activity" },
        ],
      },
    ],
  },
  {
    label: "Insights",
    items: [
      {
        type: "group",
        id: "reports",
        label: "Reports",
        icon: BarChart3,
        children: [
          { label: "Platform Overview", href: "/reports" },
          { label: "Transaction Reports", href: "/reports/transactions" },
          { label: "Provider Performance", href: "/reports/provider-performance" },
        ],
      },
    ],
  },
  {
    label: "Configuration",
    items: [
      {
        type: "group",
        id: "system",
        label: "System",
        icon: Settings,
        children: [
          {
            label: "Verification Management",
            href: "/system/verification-management",
          },
          { label: "Branding", href: "/system/branding" },
        ],
      },
    ],
  },
];

export function isNavGroup(entry: NavEntry): entry is NavGroup {
  return entry.type === "group";
}

export interface RouteMeta {
  title: string;
  description: string;
  section: string;
  /** Observed or proposed parent group, used in the breadcrumb. */
  parent?: string;
  /** Only present when the parent has a real page to link back to. */
  parentHref?: string;
  icon: LucideIcon;
  /** Current staging account observed as restricted. Not an access rule. */
  accessPending?: boolean;
}

export const routeMeta: Record<string, RouteMeta> = {
  "/overview": {
    title: "Dashboard",
    description: "Platform-wide performance overview",
    section: "Workspace",
    icon: LayoutDashboard,
  },
  "/customers": {
    title: "Customers",
    description:
      "Customer Management is observed in the current CBA application. Detailed customer workflows are pending QA validation.",
    section: "Operations",
    parent: "Customer Management",
    icon: Users,
    accessPending: true,
  },
  "/customers/tier-upgrade-requests": {
    title: "Tier Upgrade Requests",
    description:
      "Review tier upgrade requests and their supporting documents with independent document-level decisions.",
    section: "Operations",
    parent: "Customer Management",
    parentHref: "/customers",
    icon: Users,
  },
  "/devices": {
    title: "Devices",
    description:
      "Device Management is observed in the current CBA application. Device workflows are pending QA validation.",
    section: "Operations",
    parent: "Device Management",
    icon: MonitorSmartphone,
  },
  "/devices/models": {
    title: "Device Models",
    description:
      "This proposed route is scaffolded for future device-model navigation. Its place in the observed CBA navigation is pending QA validation.",
    section: "Operations",
    parent: "Device Management",
    icon: MonitorSmartphone,
  },
  "/user-management/staff": {
    title: "Staff",
    description: "Staff accounts, role assignments and access status.",
    section: "Administration",
    parent: "User Management",
    icon: UserRound,
  },
  "/user-management/roles": {
    title: "Roles",
    description: "Role definitions, permission counts and staff assignments.",
    section: "Administration",
    parent: "User Management",
    icon: ShieldCheck,
  },
  "/user-management/permission-categories": {
    title: "Permission Categories",
    description: "Permission grouping and category records.",
    section: "Administration",
    parent: "User Management",
    icon: KeyRound,
  },
  "/user-management/permissions": {
    title: "Permissions",
    description: "Permission catalogue and role usage.",
    section: "Administration",
    parent: "User Management",
    icon: KeyRound,
  },
  "/user-management/access-activity": {
    title: "Access Activity",
    description: "Illustrative staff and role access events.",
    section: "Administration",
    parent: "User Management",
    icon: Activity,
  },
  "/accounting/postings": {
    title: "Postings",
    description:
      "Postings sits under Accounting in the observed navigation. Posting workflows are pending QA validation.",
    section: "Financial Operations",
    parent: "Accounting",
    icon: Calculator,
  },
  "/accounting/unaccounted-transactions": {
    title: "Unaccounted Transactions",
    description:
      "Unaccounted Transactions sits under Accounting in the observed navigation. Workflow details are pending QA validation.",
    section: "Financial Operations",
    parent: "Accounting",
    icon: Calculator,
  },
  "/investments/fixed-deposit": {
    title: "Fixed Deposit",
    description:
      "Fixed Deposit is listed under Investments. Product workflows are not implemented in this prototype.",
    section: "Financial Operations",
    parent: "Investments",
    icon: PiggyBank,
  },
  "/investments/savings-products": {
    title: "Savings Products",
    description:
      "Configure savings products, funding rules, interest and withdrawal policies.",
    section: "Financial Operations",
    parent: "Investments",
    icon: PiggyBank,
  },
  "/investments/savings-book": {
    title: "Savings Book",
    description:
      "View and manage customer savings subscriptions and activity.",
    section: "Financial Operations",
    parent: "Investments",
    icon: PiggyBank,
  },
  "/reports": {
    title: "Reports",
    description:
      "Central reporting dashboard covering transactions, disputes, customers, accounts, products and teller operations. Illustrative prototype data.",
    section: "Insights",
    icon: BarChart3,
  },
  "/reports/transactions": {
    title: "Transaction Reports",
    description:
      "Consolidated transaction monitoring and analytics across BAAS, Mobile Banking, POS and Physical Bank. Illustrative prototype data.",
    section: "Insights",
    parent: "Reports",
    parentHref: "/reports",
    icon: BarChart3,
  },
  "/reports/transactions/overview": {
    title: "Transactions",
    description:
      "Cross-channel transaction reporting across Mobile, POS, API/BaaS, USSD and Teller.",
    section: "Insights",
    parent: "Reports",
    parentHref: "/reports",
    icon: BarChart3,
  },
  "/reports/transactions/channels/mobile": {
    title: "Mobile Transactions",
    description:
      "Mobile transaction volume, value, status, failure analysis and records.",
    section: "Insights",
    parent: "Transactions",
    parentHref: "/reports/transactions/overview",
    icon: BarChart3,
  },
  "/reports/transactions/channels/pos": {
    title: "POS Transactions",
    description:
      "POS transaction volume, value, status, failure analysis and records.",
    section: "Insights",
    parent: "Transactions",
    parentHref: "/reports/transactions/overview",
    icon: BarChart3,
  },
  "/reports/transactions/channels/api": {
    title: "API Transactions (BaaS)",
    description:
      "API/BaaS transaction volume, value, status, failure analysis and records.",
    section: "Insights",
    parent: "Transactions",
    parentHref: "/reports/transactions/overview",
    icon: BarChart3,
  },
  "/reports/transactions/channels/ussd": {
    title: "USSD Transactions",
    description:
      "USSD transaction volume, value, status, failure analysis and records.",
    section: "Insights",
    parent: "Transactions",
    parentHref: "/reports/transactions/overview",
    icon: BarChart3,
  },
  "/reports/transactions/channels/teller": {
    title: "Teller Transactions",
    description:
      "Teller transaction volume, value, status, failure analysis and records.",
    section: "Insights",
    parent: "Transactions",
    parentHref: "/reports/transactions/overview",
    icon: BarChart3,
  },
  "/reports/disputes": {
    title: "Disputes",
    description: "Dispute activity by channel, status and resolution progress.",
    section: "Insights",
    parent: "Reports",
    parentHref: "/reports",
    icon: BarChart3,
  },
  "/reports/customers": {
    title: "Customers",
    description:
      "Registered and onboarding customers, new registrations and tier requests.",
    section: "Insights",
    parent: "Reports",
    parentHref: "/reports",
    icon: BarChart3,
  },
  "/reports/tier-upgrades": {
    title: "Tier Upgrade Requests",
    description:
      "Tier upgrade request volume, status and originating channels.",
    section: "Insights",
    parent: "Reports",
    parentHref: "/reports",
    icon: BarChart3,
  },
  "/reports/accounts": {
    title: "Accounts",
    description:
      "Account reporting across six categories with reconciled total, active and inactive counts. Illustrative prototype data.",
    section: "Insights",
    parent: "Reports",
    parentHref: "/reports",
    icon: BarChart3,
  },
  "/reports/accounts/virtual": {
    title: "Virtual Accounts",
    description:
      "Current virtual account inventory and transaction activity for the selected period.",
    section: "Insights",
    parent: "Accounts",
    parentHref: "/reports/accounts",
    icon: BarChart3,
  },
  "/reports/accounts/savings": {
    title: "Savings Accounts",
    description:
      "Current savings account inventory and transaction activity for the selected period.",
    section: "Insights",
    parent: "Accounts",
    parentHref: "/reports/accounts",
    icon: BarChart3,
  },
  "/reports/accounts/current": {
    title: "Current Accounts",
    description:
      "Current account inventory and transaction activity for the selected period.",
    section: "Insights",
    parent: "Accounts",
    parentHref: "/reports/accounts",
    icon: BarChart3,
  },
  "/reports/accounts/corporate-current": {
    title: "Corporate Current Accounts",
    description:
      "Current corporate current account inventory and transaction activity for the selected period.",
    section: "Insights",
    parent: "Accounts",
    parentHref: "/reports/accounts",
    icon: BarChart3,
  },
  "/reports/accounts/pos-static": {
    title: "POS Static Accounts",
    description:
      "Current POS static account inventory and transaction activity for the selected period.",
    section: "Insights",
    parent: "Accounts",
    parentHref: "/reports/accounts",
    icon: BarChart3,
  },
  "/reports/accounts/other": {
    title: "Other Accounts",
    description:
      "Current other account inventory and transaction activity for the selected period.",
    section: "Insights",
    parent: "Accounts",
    parentHref: "/reports/accounts",
    icon: BarChart3,
  },
  "/reports/provider-performance": {
    title: "Provider Performance",
    description:
      "Provider health, request performance and failure analysis across PayRep services. Illustrative prototype data.",
    section: "Insights",
    parent: "Reports",
    parentHref: "/reports",
    icon: BarChart3,
  },
  "/reports/commissions": {
    title: "Commission Report",
    description:
      "Commission generated by account category and transaction channel, with trends, period comparison and commission records.",
    section: "Insights",
    parent: "Reports",
    parentHref: "/reports",
    icon: BarChart3,
  },
  "/reports/mobile-app-versions": {
    title: "Mobile App Versions",
    description:
      "Mobile app version, platform, adoption and customer device monitoring. Illustrative prototype data.",
    section: "Insights",
    parent: "Reports",
    parentHref: "/reports",
    icon: Smartphone,
  },
  "/reports/products": {
    title: "Products",
    description:
      "Current product inventory and configuration summary.",
    section: "Insights",
    parent: "Reports",
    parentHref: "/reports",
    icon: BarChart3,
  },
  "/reports/teller-operations": {
    title: "Teller Operations",
    description:
      "Deposits, withdrawals, transfers and cheque operations within Teller Transactions.",
    section: "Insights",
    parent: "Reports",
    parentHref: "/reports",
    icon: BarChart3,
  },
  "/reports/transactions/baas": {
    title: "BAAS Transaction Report",
    description:
      "Transaction activity and performance across BaaS operations. Activity categories and the financial model await product discovery.",
    section: "Insights",
    parent: "Transaction Reports",
    parentHref: "/reports/transactions",
    icon: BarChart3,
  },
  "/reports/transactions/mobile-banking": {
    title: "Mobile Banking Transaction Report",
    description:
      "Transaction activity and service performance across mobile banking.",
    section: "Insights",
    parent: "Transaction Reports",
    parentHref: "/reports/transactions",
    icon: BarChart3,
  },
  "/reports/transactions/pos": {
    title: "POS Transaction Report",
    description:
      "Transaction activity across POS operations. Terminal identifiers and terminal-level performance await discovery.",
    section: "Insights",
    parent: "Transaction Reports",
    parentHref: "/reports/transactions",
    icon: BarChart3,
  },
  "/reports/transactions/physical-bank": {
    title: "Physical Bank Transaction Report",
    description:
      "Transaction activity across physical banking operations. Branch-level performance awaits discovery.",
    section: "Insights",
    parent: "Transaction Reports",
    parentHref: "/reports/transactions",
    icon: BarChart3,
  },
  "/system/verification-management": {
    title: "Verification Management",
    description:
      "Restore BVN verification lookup access for an administrator.",
    section: "Configuration",
    parent: "System",
    icon: Settings,
  },
  "/system/branding": {
    title: "Branding",
    description:
      "Branding sits under System in the observed navigation. Branding controls are pending QA validation.",
    section: "Configuration",
    parent: "System",
    icon: Settings,
  },
  "/profile": {
    title: "Staff Profile",
    description:
      "Your staff account, ticket summary and activity tabs. This is not a customer profile.",
    section: "Account",
    icon: UserRound,
  },
  "/profile/edit": {
    title: "Edit Profile",
    description:
      "Profile editing is separated from the profile view while the editable fields and permissions await QA validation.",
    section: "Account",
    parent: "Staff Profile",
    parentHref: "/profile",
    icon: UserRound,
  },
};

export interface BreadcrumbItem {
  label: string;
  href?: string;
  current?: boolean;
}

export function getRouteMeta(pathname: string): RouteMeta | null {
  const meta = routeMeta[pathname];
  if (meta) return meta;
  if (/^\/customers\/[^/]+$/.test(pathname)) {
    return {
      title: "Customer Profile",
      description:
        "Customer identity and recorded mobile app/device information. Reporting-only prototype view.",
      section: "Operations",
      parent: "Customer Management",
      parentHref: "/customers",
      icon: Users,
    };
  }
  if (/^\/user-management\/staff\/[^/]+$/.test(pathname)) {
    return {
      title: "Staff Details",
      description: "Staff overview, roles, access, security and activity.",
      section: "Administration",
      parent: "User Management",
      parentHref: "/user-management/staff",
      icon: UserCog,
    };
  }
  if (/^\/user-management\/roles\/[^/]+$/.test(pathname)) {
    return {
      title: "Role Details",
      description: "Role details, permissions and assigned staff.",
      section: "Administration",
      parent: "User Management",
      parentHref: "/user-management/roles",
      icon: ShieldCheck,
    };
  }
  return null;
}

export function getBreadcrumbs(pathname: string): BreadcrumbItem[] {
  const meta = getRouteMeta(pathname);
  if (!meta) return [];

  const items: BreadcrumbItem[] = [{ label: meta.section }];

  if (meta.parent) {
    items.push({
      label: meta.parent,
      href: meta.parentHref,
    });
  }

  items.push({ label: meta.title, current: true });
  return items;
}

export interface ModuleSummary {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  description: string;
  accessPending?: boolean;
}

/** Only modules observed in the current CBA navigation. */
export const observedModules: ModuleSummary[] = [
  {
    id: "customer-management",
    label: "Customer Management",
    href: "/customers",
    icon: Users,
    description:
      "Customer records and management workflows observed in CBA.",
    accessPending: true,
  },
  {
    id: "device-management",
    label: "Device Management",
    href: "/devices",
    icon: MonitorSmartphone,
    description:
      "Registered devices and device-management workflows.",
  },
  {
    id: "accounting",
    label: "Accounting",
    href: "/accounting/postings",
    icon: Calculator,
    description: "Postings and unaccounted transactions.",
  },
  {
    id: "reports",
    label: "Reports",
    href: "/reports",
    icon: BarChart3,
    description: "Platform overview, transaction and commission reporting.",
    accessPending: true,
  },
  {
    id: "system",
    label: "System",
    href: "/system/branding",
    icon: Settings,
    description: "Branding and system configuration.",
  },
];
