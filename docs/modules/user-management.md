# User Management — module notes

**Status:** Frontend-only illustrative prototype using frontend state and deterministic mock data. No production users, roles, permissions, authentication system, database or audit service are connected.

**Navigation:** Administration → User Management

| Route | Purpose |
| --- | --- |
| `/user-management` | Redirects to Staff |
| `/user-management/staff` | Staff directory and summary metrics |
| `/user-management/staff/[staffId]` | Direct link to the Staff directory with that staff member's drawer open |
| `/user-management/roles` | Role listing, Create Role drawer and configuration actions |
| `/user-management/roles/[roleId]` | Direct link to the Roles directory with that role's details drawer open |
| `/user-management/permission-categories` | 39 permission category records with details, edit and delete |
| `/user-management/permissions` | 285 seeded permission records with filters, Create Permission modal, details and edit |
| `/user-management/access-activity` | Illustrative access event history |

## 1. Data architecture

Central mock data and state live in:

- `src/features/user-management/types.ts`
- `src/features/user-management/mock-data.ts`
- `src/features/user-management/context/user-management-context.tsx`
- `src/features/user-management/lib/user-management.ts`

The `UserManagementProvider` wraps `/user-management/*` routes through a nested layout so all views share one consistent in-memory dataset for the session. Actions update the shared state immediately and recalculate derived relationships.

Relationships are derived rather than hardcoded:

- Role permission counts come from `role.permissionIds`.
- Role staff counts come from staff `roleIds`.
- Staff effective permissions are the union of permissions from assigned roles.
- Category permission counts come from permission `categoryId`.
- Permission role usage is derived from role permission assignments.
- Access Activity records are appended for simulated staff and role actions.

### Seed dataset

| Entity | Initial count |
| --- | --- |
| Staff | 34 (33 active, 1 inactive) |
| Roles | 10 |
| Permission Categories | 39 |
| Permissions | 285 |
| Access Activity | 41 illustrative seeded events |

The initial counts reflect the supplied audit figures. The 39 categories include two separate **Loan Management** records with distinct IDs and permissions; they are never automatically merged.

Permissions span all 39 categories and include the required examples `view_transactions`, `reverse_transaction`, and `view_account_details`. Permission technical keys remain stable when the human-readable name or category is edited.

## 2. Staff

### Directory

- Summary metrics derived from staff records: Total Staff, Active Staff, Inactive Staff.
- Each Staff cell displays a circular initials avatar immediately before the full name and email. Initials use the first and last name (for example Abdulrahman Sani → AS); single names use the first two letters, and missing names fall back to ST. Avatar colours come from a deterministic staff-ID hash using subtle light/dark-safe design tokens, so each member keeps the same colour across renders.
- Search by name, email or phone.
- Filters: account status, assigned role (including `No roles assigned`) and 2FA status.
- Sortable columns: Staff, Phone, Assigned Roles, 2FA, Status, Last Login.
- Pagination (8 staff per page).
- Role display shows up to two role names plus `+N`, or `No roles assigned`.
- Row click opens the right-side staff details drawer over the directory without changing the URL or navigating to a separate page.
- The row Actions column uses one icon-only vertical three-dot More Options trigger matching Roles/Categories, with the accessible label `Actions for staff member <name>` and a compact portal dropdown that stays inside the viewport.
- Row menu actions: **View details** opens the staff drawer; **Edit staff**, **Manage roles**, **Reset password**, **Set up authenticator** and **Deactivate staff** open the staff drawer with the existing corresponding action dialog active. Inactive staff show **Activate staff** instead of Deactivate. Deactivate is separated with dividers and destructive red styling.
- Menus are keyboard accessible, row-specific, and close on action selection, outside click or Escape before the existing drawer/dialog workflow opens. Existing confirmation, validation, toasts and directory/detail state updates are preserved.
- The directory remains visible behind the drawer, its search, filters, sorting and pagination state are preserved on close, and background interaction is blocked while the drawer is open.
- The drawer has a subtle backdrop, desktop width in the existing shared SideDrawer style, full width on narrow screens, a close icon and Escape-key closing.

### Staff details drawer

The existing details content and actions are retained inside the right-side drawer:

- **Overview:** full name, email, phone, account status, date created, last login.
- **Roles & Access:** assigned roles with permission counts and descriptions, Manage roles action, effective permission summary (`N permissions` / `M categories`), and an inherited-permission table with role attribution.
- **Security:** 2FA status, authenticator setup status, password reset requirement and last password reset timestamp.
- **Activity:** access activity records affecting the staff member.
- Actions: Edit staff, Manage roles, Reset password, Set up authenticator, Deactivate staff / Activate staff.
- Opening another staff member's View action refreshes the drawer with that member's details. Direct staff URLs render the Staff directory with the matching drawer open instead of a separate detail page.

### Role assignment rules

- Multiple roles may be assigned simultaneously.
- Already assigned roles are excluded from assignment options and the store rejects duplicates.
- Removing a role updates staff role assignments and effective permissions immediately.
- Removing a role never changes the staff account status; the account remains Active.
- If no roles remain, the UI shows `No roles assigned`, effective permissions become zero, and no replacement permissions are granted.
- Assigned roles and effective permissions update across Staff details and Roles views.

### Sensitive actions

- Deactivation requires confirmation and preserves the staff record and activity history.
- Password reset and authenticator actions use confirmation dialogs and append Access Activity entries.
- Editing staff updates name, email and phone with validation against duplicate email addresses.

## 3. Roles

- Table columns: Role, Description, Permissions, Staff Assigned, Created, Actions.
- Each row has one icon-only vertical three-dot More Options trigger (`aria-label="Actions for role <name>"`, subtle hover/open background) opening a compact dropdown aligned without viewport overflow.
- Dropdown actions: **View** opens the role details drawer, **Configure permissions** opens the permission matrix, **Edit** opens the role edit dialog, and **Delete** opens the delete confirmation. Delete is separated by a divider and uses destructive styling and icon colour.
- Menus operate per row and dismiss on action selection, outside click or Escape. Search, permission-category filter, staff-assignment filter, sorting and pagination are preserved.
- Role details open in a right-side drawer over the Roles directory with the existing role information, permissions grouped by category with permission keys, assigned staff linked to staff details, and Configure/Edit/Delete actions. Closing returns to the unchanged directory; direct role URLs render the directory with the matching drawer open.
- Edit updates role name and description with duplicate-name validation.
- Delete requires confirmation, removes the role, removes it from staff assignments, preserves staff records/account status and recalculates effective permissions.

### Create Role

- The Roles page header includes a primary **Create Role** button that opens the creation flow in a right-side drawer over the directory.
- **Role Information:** required Role Name and optional Description inputs. Role names are trimmed, empty names are rejected inline, duplicates are blocked case-insensitively after trimming, and Create Role stays disabled until valid.
- **Assign Permissions:** the same compact category-grouped permission grid as role configuration, with expand/collapse categories, individual permission selection, per-category select/deselect-all, search across names and technical keys, per-category selected counts and total selected count (`N of 285 selected`).
- Category selection affects only that category's own permissions; the separate duplicate Loan Management categories remain independent.
- **Empty selection:** roles may be created with zero permissions, showing `No permissions selected` and a permission count of zero without auto-assigning any permissions.
- Footer actions: **Cancel** and **Create Role**. Creation trims role text, stores the role and selected permission IDs in shared User Management state, assigns a stable custom role ID and creation timestamp, closes the drawer, shows a success notification, clears directory filters and sorts newest first so the new role appears immediately.
- Created roles are searchable/sortable, open in the role details drawer, can be assigned to staff via Manage roles, and support subsequent Configure permissions and Edit actions. Optional blank descriptions remain editable.

### Configure role permissions

- Category-based permission matrix with expandable/collapsible categories.
- Search across permission names and technical keys; matching results stay grouped under their categories.
- Expanded categories render a compact responsive permission grid using container-width breakpoints: 3 permissions per row when wide, 2 at medium widths and 1 on narrow mobile. This applies to both role configuration and Create Role.
- Each grid cell contains the checkbox, readable permission name (wrapping naturally) and smaller muted monospace codename beneath it; selected cells use a subtle accent background and unselected cells stay on card background with light separators.
- Individual permission checkboxes and category-level select-all/deselect-all with selected/indeterminate state; toggling a category only affects permissions belonging to that category.
- Clicking a category checkbox immediately auto-expands that category so its permission grid is visible, both when selecting all (checked) and clearing all (keeps expanded). Clicking the accordion header/chevron still expands or collapses independently without changing selection, and checkbox clicks never toggle the accordion twice.
- Selected permission counts update immediately.
- **Review changes** step shows:
  - Permissions being added.
  - Permissions being removed.
  - Staff members affected by the change.
- **Save changes** updates the role and related effective permissions across Staff views and appends a `Role permissions updated` Access Activity record.
- No approval workflow is implemented.

## 4. Permission Categories

- 39 seeded mock category records including separate duplicate Loan Management records; existing duplicates are never merged.
- Primary **Create Category** button in the page header opens a right-side Create Category drawer matching the Create Role drawer motion and layout.
- Form fields: required **Category Name** (`e.g. Loan Management`) and optional **Description** (`Briefly describe the permissions grouped under this category.`). Names are trimmed; empty and duplicate names (case-insensitive after trimming) show inline validation and keep Create Category disabled.
- Submitting saves a category with a stable custom ID, trimmed name/description and creation timestamp into shared User Management state, closes the drawer with its exit animation, shows a success toast, clears filters and shows the new category newest-first with zero permissions.
- Created categories are searchable/sortable, open in the category details drawer, remain editable/deletable with existing actions, appear in the Permissions directory category filter and Create Permission category dropdown, and their permission count reconciles as new permissions are created in them. No existing permissions are assigned automatically.
- Table columns: Category, Description, Permissions, Actions.
- Each row has one icon-only vertical three-dot More Options trigger matching the Roles action menu, with an accessible label (`Actions for category <name>`), subtle hover/open background and a compact portal-rendered menu that stays inside the viewport.
- Dropdown actions: **View** opens category details in the right-side drawer, **Edit** opens the category edit dialog and **Delete** opens the delete confirmation dialog. Delete is separated by a divider with destructive styling/icons. Menus are row-specific and dismiss on action selection, outside click, Escape or keyboard navigation.
- Search, sorting and pagination are preserved.
- Details drawer shows category metadata and associated permissions, with existing footer Edit/Delete actions.
- Edit updates category name/description.
- Delete requires confirmation and removes the category and its permissions from roles consistently.

## 5. Permissions

- 285 seeded mock permission records.
- Primary **Create Permission** button in the page header opens a creation modal with fields in order: **Name** (`e.g. Approve Loans`), **Codename** (`e.g. approve_loans`) and **Category** (populated from existing permission categories).
- Validation requires all three fields and shows inline errors for missing name, missing codename, missing category, invalid codenames (lowercase letters and underscore-separated segments only) and duplicate codenames (case-insensitive after trimming). Existing codenames are never modified.
- Submission saves the new permission to shared User Management state with a stable custom ID and timestamp, associates the selected category, closes the modal, shows a success toast, clears filters and displays the newest permission first in the directory.
- Created permissions are searchable/sortable, open in the details drawer with zero role usage, retain a fixed codename while name/category remain editable, increment category permission counts, and appear as selectable entries in role permission configuration and Create Role matrices.
- Table columns: Permission, Permission Key, Category, Roles Using It, Actions (View, Edit).
- Search by permission name or technical key, category filter, sorting and pagination.
- Details drawer shows permission fields, role usage count and roles using the permission.
- Edit updates human-readable name and category; technical key is read-only.

## 6. Access Activity

- Simulated audit event view explicitly labelled **Simulated audit data**; production audit-log support is not connected.
- Columns: Activity, Performed By, Affected Record, Date, Outcome.
- Seeded event types: Staff role assigned, Staff role removed, Role permissions updated, Staff activated, Staff deactivated, Authentication settings changed, Password reset initiated.
- Filters: activity type, administrator, affected staff or role, date range, plus search.
- Sorting and pagination (10 events per page).
- Staff and role actions performed during the prototype session append new activity entries. A seeded failure outcome is shown separately from successful events.

## 7. Limitations and production requirements

- State is in-memory frontend React state inside the User Management layout. Reloading resets changes to deterministic seed data; no backend, API or production storage exists.
- Real production auth, password reset, authenticator enrolment and role enforcement are not implemented.
- Access Activity is simulated and requires a server-side append-only audit log with actor identity, timestamps, target record and outcome.
- Production permission updates and staff-role changes must be authorization-checked and applied transactionally server-side.
- Deletion, deactivation, sensitive action confirmation and audit retention rules need product/security confirmation.
- Staff and role mock names, dates, phone numbers and emails are illustrative only.

## 8. Tests

`e2e/user-management.spec.ts` covers:

- Navigation and initial counts (34 staff / 33 active / 1 inactive, 10 roles, 39 categories, 285 permissions).
- Staff search, status/role/2FA filters, sorting, pagination, empty state and deterministic circular initials avatars beside names/emails.
- Staff icon-only More Options dropdowns: no inline View labels, six actions with icons/separators and destructive Deactivate styling, inactive Activate variant, per-row independent menus, Escape/outside dismissal, viewport-safe positioning, existing drawer/dialog workflows, and preserved directory state.
- Staff details right-side drawer plus edit, password reset, authenticator setup, confirmed deactivation and activity updates.
- Drawer close icon/Escape, background blocking, preserved search/filter/sort/pagination state, switching staff records, unchanged URL and mobile full-width layout.
- Multiple role assignment, duplicate prevention, role removal while keeping Active status, effective permission recalculation and cross-view staff counts.
- Category-based permission matrix selection, category selection, search, review step, save and updates to role, staff and activity views.
- Role edit/delete and staff assignment recalculation.
- Compact responsive permission grid columns (3 wide / 2 medium / 1 narrow), cell structure, selected styling, category/individual selection, search grouping and immediate counts in both role configuration and Create Role.
- Category checkbox auto-expand behavior in Create Role and Configure Role: select-all opens grid, deselect-all keeps expanded, header toggles remain independent and counts stay accurate.
- Create Role drawer validation, category-aware permission selection, search, counts, duplicate/empty checking, zero-permission creation, immediate directory refresh, details/configure/edit support and staff assignment availability.
- Roles icon-only More Options dropdowns: no permanent action labels, four icon menu items, destructive separated Delete, per-row menus, outside/Escape dismissal, viewport-safe positioning, View drawer state preservation and existing action flows.
- Category details/edit/delete with duplicate Loan Management preservation and permission count reconciliation.
- Permission Categories icon-only More Options dropdowns: no inline action labels, View/Edit/Delete menu items with icons, destructive separated Delete, per-row menus, outside/Escape dismissal, viewport-safe positioning and preserved drawer/dialog flows.
- Create Category drawer validation, duplicate rejection, trimmed save/toast, newest-first refresh, details drawer, search/sort, duplicate-category preservation, Create Permission/Category filter availability and permission count reconciliation.
- Permission search, category filtering, pagination, details and edit with fixed technical key.
- Create Permission modal field order/placeholders, required/format/duplicate validation, trimmed save and toast, newest-first directory refresh, fixed codename edit, category count reconciliation and selectability in role configuration and Create Role matrices.
- Access Activity disclosure, filters, date range and failure outcome.
- Responsive layout containment at narrow viewports.
