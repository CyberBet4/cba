import { expect, test, type Locator, type Page } from "@playwright/test";

import { openWorkspace } from "./helpers";

async function openStaffList(page: Page) {
  await openWorkspace(page, "/user-management/staff");
  await expect(page.getByTestId("staff-directory")).toBeVisible();
}

async function navigateUserManagement(page: Page, label: string) {
  await page
    .getByRole("navigation", { name: "Primary" })
    .getByRole("link", { name: label, exact: true })
    .click();
}

async function openRoleActionsMenu(page: Page, roleId: string) {
  await page.getByTestId(`role-actions-${roleId}`).click();
  await expect(page.getByRole("menu")).toBeVisible();
}

async function openCategoryActionsMenu(page: Page, categoryId: string) {
  await page.getByTestId(`category-actions-${categoryId}`).click();
  await expect(page.getByRole("menu")).toBeVisible();
}

async function openStaffDetailsFromRow(page: Page, row: Locator) {
  const rowTestId = await row.getAttribute("data-testid");
  const staffId = rowTestId?.replace("staff-row-", "") ?? "";
  await row.getByTestId(`staff-actions-${staffId}`).click();
  await expect(page.getByRole("menu")).toBeVisible();
  await page.getByTestId(`view-staff-${staffId}`).click();
  await expect(page.getByTestId("staff-detail-drawer")).toBeVisible();
}

async function openStaffViaNav(page: Page, name: string, id: string) {
  await navigateUserManagement(page, "Staff");
  await expect(page.getByTestId("staff-directory")).toBeVisible();
  await page.getByTestId("staff-search").fill(name);
  await page.getByTestId(`staff-row-${id}`).click();
  await expect(page.getByTestId("staff-detail")).toBeVisible();
}

function rowsForRole(page: Page, roleName: string) {
  return page.locator(
    `[data-testid^="role-row-"][data-role-name="${roleName}"]`,
  );
}

function permissionGridColumns(locator: Locator) {
  return locator.evaluate(
    (element) =>
      getComputedStyle(element).gridTemplateColumns
        .split(" ")
        .filter(Boolean).length,
  );
}

function permissionGridRows(locator: Locator) {
  return locator.evaluate(
    (element) =>
      new Set(
        Array.from(element.children).map((child) =>
          Math.round(child.getBoundingClientRect().top),
        ),
      ).size,
  );
}

test.describe("User Management", () => {
  test("implements navigation and initial module counts", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });

    await openStaffList(page);
    await expect(
      page.getByRole("heading", { name: "Staff", exact: true }),
    ).toBeVisible();
    await expect(page.getByTestId("staff-metric-total")).toContainText("34");
    await expect(page.getByTestId("staff-metric-active")).toContainText("33");
    await expect(page.getByTestId("staff-metric-inactive")).toContainText("1");
    await expect(page.getByTestId("staff-count")).toHaveText("34 staff");

    await page.getByTestId("staff-search").fill("Demo Operator");
    const demoRow = page.getByTestId("staff-row-staff_001");
    await expect(demoRow).toContainText("Demo Operator");
    await expect(demoRow).toContainText("operations@payrep.ng");
    await expect(page.getByTestId("staff-roles-staff_001")).toContainText(
      "Super Administrator",
    );
    await expect(page.getByTestId("staff-roles-staff_001")).toContainText(
      "Banking Operations Manager",
    );
    await expect(page.getByTestId("staff-roles-staff_001")).toContainText("+1");
    await page.getByTestId("staff-search").fill("operations@payrep.ng");
    await expect(page.locator('[data-testid^="staff-row-"]')).toHaveCount(1);
    await page.getByTestId("staff-search").fill("");

    const nav = page.getByRole("navigation", { name: "Primary" });
    await expect(nav.getByRole("link", { name: "Staff" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(nav.getByRole("link", { name: "Roles" })).toBeVisible();
    await expect(
      nav.getByRole("link", { name: "Permission Categories" }),
    ).toBeVisible();
    await expect(nav.getByRole("link", { name: "Permissions" })).toBeVisible();
    await expect(
      nav.getByRole("link", { name: "Access Activity" }),
    ).toBeVisible();
    await expect(nav.getByText("Administration", { exact: true })).toBeVisible();

    await nav.getByRole("link", { name: "Roles" }).click();
    await expect(page.getByTestId("roles-view")).toBeVisible();
    await expect(page.getByTestId("roles-count")).toHaveText("10 roles");
    await expect(page.locator('[data-testid^="role-row-"]')).toHaveCount(6);

    await nav.getByRole("link", { name: "Permission Categories" }).click();
    await expect(page.getByTestId("permission-categories-view")).toBeVisible();
    await expect(page.getByTestId("categories-count")).toHaveText(
      "39 categories",
    );
    await page.getByTestId("category-search").fill("Loan Management");
    await expect(page.locator('[data-testid^="category-row-"]')).toHaveCount(2);
    await expect(
      page.getByTestId("category-row-cat_loan_management"),
    ).toContainText("Loan Management");
    await expect(
      page.getByTestId("category-row-cat_loan_management_duplicate"),
    ).toContainText("Loan Management");
    await page.getByTestId("category-search").fill("");

    await nav.getByRole("link", { name: "Permissions" }).click();
    await expect(page.getByTestId("permissions-view")).toBeVisible();
    await expect(page.getByTestId("permissions-count")).toHaveText(
      "285 permissions",
    );
    await page.getByTestId("permissions-search").fill("view_transactions");
    await expect(
      page.getByTestId("permission-table-row-perm_001"),
    ).toContainText("View transactions");
    await expect(
      page.getByTestId("permission-table-row-perm_001"),
    ).toContainText("view_transactions");
    await expect(
      page.getByTestId("permission-table-row-perm_001"),
    ).toContainText("Transaction Management");
    await page.getByTestId("permissions-search").fill("view_account_details");
    await expect(
      page.getByTestId("permission-table-row-perm_009"),
    ).toContainText("View account details");
    await page.getByTestId("permissions-search").fill("");

    await nav.getByRole("link", { name: "Access Activity" }).click();
    await expect(page.getByTestId("access-activity-view")).toBeVisible();
    await expect(page.getByText("Simulated audit data")).toBeVisible();
    await expect(page.getByTestId("access-activity-view")).toContainText(
      "Production audit-log support is not connected.",
    );
    await expect(page.getByTestId("access-activity-count")).not.toHaveText(
      "0 events",
    );

    expect(errors).toEqual([]);
  });

  test("roles Actions use an icon-only More Options dropdown menu", async ({
    page,
  }) => {
    await openWorkspace(page, "/user-management/roles");
    await expect(page.getByTestId("roles-view")).toBeVisible();
    const table = page.getByTestId("roles-table");
    const rows = page.locator('[data-testid^="role-row-"]');
    await expect(rows).toHaveCount(6);

    for (const label of [
      "View",
      "Configure",
      "Configure permissions",
      "Edit",
      "Delete",
    ]) {
      await expect(
        table.getByRole("button", { name: label, exact: true }),
      ).toHaveCount(0);
    }

    const triggers = page.locator('[data-testid^="role-actions-"]');
    await expect(triggers).toHaveCount(6);
    for (let index = 0; index < 6; index += 1) {
      const trigger = triggers.nth(index);
      await expect(trigger).toBeVisible();
      await expect(trigger).toHaveAttribute(
        "aria-label",
        /^Actions for role /,
      );
      await expect(trigger).toHaveText("");
      await expect(trigger.locator("svg")).toHaveCount(1);
      const box = await trigger.boundingBox();
      expect(Math.round(box?.width ?? 0)).toBe(32);
      expect(Math.round(box?.height ?? 0)).toBe(32);
    }

    const firstTrigger = triggers.first();
    await firstTrigger.click();
    const menu = page.getByRole("menu");
    await expect(menu).toBeVisible();
    await expect(menu.getByRole("menuitem")).toHaveCount(4);
    const itemLabels = await menu
      .getByRole("menuitem")
      .evaluateAll((items) =>
        items.map((item) => (item.textContent ?? "").trim()),
      );
    expect(itemLabels).toEqual([
      "View",
      "Configure permissions",
      "Edit",
      "Delete",
    ]);
    const iconCounts = await menu
      .getByRole("menuitem")
      .evaluateAll((items) =>
        items.map((item) => item.querySelectorAll("svg").length),
      );
    expect(iconCounts).toEqual([1, 1, 1, 1]);
    await expect(
      menu.locator('[data-slot="dropdown-menu-separator"]'),
    ).toHaveCount(1);
    const deleteItem = menu.getByRole("menuitem", { name: "Delete" });
    await expect(deleteItem).toHaveClass(/text-destructive/);
    await expect(deleteItem).not.toHaveClass(/text-muted-foreground/);

    // Escape dismisses the menu.
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toHaveCount(0);

    // Outside click dismisses the menu.
    await triggers.nth(1).click();
    await expect(page.getByRole("menu")).toBeVisible();
    await page.mouse.click(5, 5);
    await expect(page.getByRole("menu")).toHaveCount(0);

    // Each row's menu operates independently.
    await triggers.nth(0).click();
    await expect(page.getByRole("menu")).toBeVisible();
    await expect(triggers.nth(0)).toHaveAttribute("data-state", "open");
    await expect(triggers.nth(1)).toHaveAttribute("data-state", "closed");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toHaveCount(0);
    const secondRoleTestId = await rows
      .nth(1)
      .getAttribute("data-testid");
    const secondRoleId =
      secondRoleTestId?.replace("role-row-", "") ?? "";
    await triggers.nth(1).click();
    await expect(page.getByRole("menu")).toBeVisible();
    await expect(triggers.nth(1)).toHaveAttribute("data-state", "open");
    await expect(triggers.nth(0)).toHaveAttribute("data-state", "closed");
    await expect(
      page.getByTestId(`configure-role-${secondRoleId}`),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toHaveCount(0);

    // View opens role details in a right-side drawer without leaving the directory.
    await page.getByTestId("role-search").fill("officer");
    const filteredRows = page.locator('[data-testid^="role-row-"]');
    const namesBefore = await filteredRows.evaluateAll((filtered) =>
      filtered.map((row) => row.getAttribute("data-role-name")),
    );
    expect(namesBefore.length).toBeGreaterThan(0);
    const firstFilteredTestId = await filteredRows
      .first()
      .getAttribute("data-testid");
    const firstRoleId = firstFilteredTestId?.replace("role-row-", "") ?? "";
    const firstRoleName = namesBefore[0] ?? "";
    await page.getByTestId(`role-actions-${firstRoleId}`).click();
    await page.getByTestId(`view-role-${firstRoleId}`).click();
    await expect(page).toHaveURL(/\/user-management\/roles$/);
    const drawer = page.getByTestId("role-detail-drawer");
    await expect(drawer).toBeVisible();
    await expect(
      drawer.getByRole("heading", { name: firstRoleName, exact: true }),
    ).toBeVisible();
    await expect(page.getByTestId("roles-view")).toBeVisible();
    const viewport = page.viewportSize();
    await expect
      .poll(async () => {
        const box = await drawer.boundingBox();
        return Math.abs(
          (box?.x ?? 0) + (box?.width ?? 0) - (viewport?.width ?? 0),
        );
      })
      .toBeLessThan(2);
    const drawerBox = await drawer.boundingBox();
    expect(drawerBox).not.toBeNull();
    expect(drawerBox?.width ?? 0).toBeGreaterThan(300);
    await page.keyboard.press("Escape");
    await expect(drawer).toHaveCount(0);
    await expect(page.getByTestId("role-search")).toHaveValue("officer");
    const namesAfter = await filteredRows.evaluateAll((filtered) =>
      filtered.map((row) => row.getAttribute("data-role-name")),
    );
    expect(namesAfter).toEqual(namesBefore);

    // Narrow viewports keep the menu inside the viewport.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByTestId("role-search").fill("");
    await triggers.first().click();
    await expect(page.getByRole("menu")).toBeVisible();
    const menuBox = await page.getByRole("menu").boundingBox();
    expect(menuBox).not.toBeNull();
    expect(menuBox?.x ?? -1).toBeGreaterThanOrEqual(0);
    expect(menuBox?.y ?? -1).toBeGreaterThanOrEqual(0);
    expect((menuBox?.x ?? 0) + (menuBox?.width ?? 0)).toBeLessThanOrEqual(391);
    expect((menuBox?.y ?? 0) + (menuBox?.height ?? 0)).toBeLessThanOrEqual(845);
    const narrowOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(narrowOverflow).toBe(false);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toHaveCount(0);
  });

  test("creates a role with category permissions and updates directory, details and staff assignment", async ({
    page,
  }) => {
    await openWorkspace(page, "/user-management/roles");
    await expect(page.getByTestId("roles-count")).toHaveText("10 roles");
    const createButton = page.getByTestId("create-role-button");
    await expect(createButton).toBeVisible();
    await expect(createButton).toHaveText("Create Role");
    await createButton.click();
    await expect(page).toHaveURL(/\/user-management\/roles$/);

    const drawer = page.getByTestId("create-role-drawer");
    await expect(drawer).toBeVisible();
    await expect(
      drawer.getByRole("heading", { name: "Create Role", exact: true }),
    ).toBeVisible();
    await expect(page.getByTestId("create-role-information")).toBeVisible();
    await expect(page.getByTestId("create-role-permissions")).toBeVisible();
    const nameInput = page.getByTestId("create-role-name");
    const descriptionInput = page.getByTestId("create-role-description");
    const submit = page.getByTestId("confirm-create-role");
    await expect(submit).toBeDisabled();

    // Empty and whitespace-only names are rejected inline.
    await nameInput.focus();
    await page.getByTestId("create-role-permission-search").focus();
    await expect(page.getByTestId("create-role-name-error")).toHaveText(
      "Enter a role name.",
    );
    await nameInput.fill("   ");
    await expect(page.getByTestId("create-role-name-error")).toHaveText(
      "Enter a role name.",
    );
    await expect(submit).toBeDisabled();

    // Existing role names are rejected case-insensitively after trimming.
    await nameInput.fill("  banking operations manager  ");
    await expect(page.getByTestId("create-role-name-error")).toHaveText(
      "A role with this name already exists.",
    );
    await expect(submit).toBeDisabled();

    await nameInput.fill("  Branch Operations Lead  ");
    await descriptionInput.fill("  Oversees branch operations and approvals.  ");
    await expect(page.getByTestId("create-role-name-error")).toHaveCount(0);
    await expect(submit).toBeEnabled();
    await expect(page.getByTestId("role-permission-selected-count")).toHaveText(
      "0 of 285 selected",
    );
    await expect(page.getByTestId("create-role-selected-count")).toHaveAttribute(
      "data-selected-count",
      "0",
    );
    await expect(page.getByTestId("create-role-no-permissions")).toBeVisible();

    // Categories expand/collapse and individual or category selection update counts.
    const txToggle = page.getByTestId(
      "permission-category-toggle-cat_transaction_management",
    );
    await expect(txToggle).toHaveAttribute("aria-expanded", "false");
    await txToggle.click();
    await expect(txToggle).toHaveAttribute("aria-expanded", "true");
    await txToggle.click();
    await expect(txToggle).toHaveAttribute("aria-expanded", "false");
    await txToggle.click();
    const txCategory = page.getByTestId(
      "permission-category-cat_transaction_management",
    );
    const txPermissions = txCategory.locator(
      '[data-testid^="permission-checkbox-"]',
    );
    const txCount = await txPermissions.count();
    expect(txCount).toBeGreaterThan(2);
    await txPermissions.nth(0).click();
    await txPermissions.nth(1).click();
    await expect(page.getByTestId("role-permission-selected-count")).toHaveText(
      `2 of 285 selected`,
    );
    await page
      .getByTestId("permission-category-checkbox-cat_transaction_management")
      .click();
    await expect(page.getByTestId("role-permission-selected-count")).toHaveText(
      `${txCount} of 285 selected`,
    );
    await page
      .getByTestId("permission-category-checkbox-cat_transaction_management")
      .click();
    await expect(page.getByTestId("role-permission-selected-count")).toHaveText(
      "0 of 285 selected",
    );

    // Search finds permissions across categories.
    const search = page.getByTestId("create-role-permission-search");
    await search.fill("view_transactions");
    await expect(page.getByTestId("permission-row-perm_001")).toBeVisible();
    await page.getByTestId("permission-checkbox-perm_001").click();
    await search.fill("view_account_details");
    await expect(page.getByTestId("permission-row-perm_009")).toBeVisible();
    await page.getByTestId("permission-checkbox-perm_009").click();
    await expect(page.getByTestId("role-permission-selected-count")).toHaveText(
      "2 of 285 selected",
    );
    await search.fill("");

    // Loan Management category selection does not touch its duplicate category.
    await page
      .getByTestId("permission-category-checkbox-cat_loan_management")
      .click();
    await expect(page.getByTestId("role-permission-selected-count")).toHaveText(
      "10 of 285 selected",
    );
    await expect(
      page.getByTestId(
        "permission-category-checkbox-cat_loan_management_duplicate",
      ),
    ).toHaveAttribute("data-state", "unchecked");
    await page
      .getByTestId("permission-category-checkbox-cat_loan_management")
      .click();
    await expect(page.getByTestId("role-permission-selected-count")).toHaveText(
      "2 of 285 selected",
    );

    await submit.click();
    await expect(drawer).toHaveCount(0);
    await expect(page.getByTestId("user-management-toast")).toContainText(
      "Branch Operations Lead created.",
    );
    await expect(page.getByTestId("roles-count")).toHaveText("11 roles");

    const newRow = page.locator(
      '[data-testid^="role-row-"][data-role-name="Branch Operations Lead"]',
    );
    await expect(newRow).toBeVisible();
    await expect(newRow).toHaveAttribute("data-permission-count", "2");
    await expect(newRow).toHaveAttribute("data-staff-count", "0");
    await expect(newRow).toContainText(
      "Oversees branch operations and approvals.",
    );
    const newRowTestId = await newRow.getAttribute("data-testid");
    const newRoleId = newRowTestId?.replace("role-row-", "") ?? "";

    // New role is searchable and opens its details drawer.
    await page.getByTestId("role-search").fill("Branch Operations Lead");
    await expect(rowsForRole(page, "Branch Operations Lead")).toHaveCount(1);
    await page.getByTestId("role-search").fill("");
    await openRoleActionsMenu(page, newRoleId);
    await page.getByTestId(`view-role-${newRoleId}`).click();
    const detailDrawer = page.getByTestId("role-detail-drawer");
    await expect(detailDrawer).toBeVisible();
    await expect(
      detailDrawer.getByRole("heading", {
        name: "Branch Operations Lead",
        exact: true,
      }),
    ).toBeVisible();
    await expect(page.getByTestId("role-permission-total")).toHaveText("2");
    await expect(page.getByTestId("role-detail-overview")).toContainText(
      "Oversees branch operations and approvals.",
    );
    await expect(page.getByTestId("role-detail-permissions")).toContainText(
      "View transactions",
    );
    await expect(page.getByTestId("role-detail-permissions")).toContainText(
      "View account details",
    );
    await page.keyboard.press("Escape");
    await expect(detailDrawer).toHaveCount(0);

    // Subsequent permission configuration works with the new role.
    await openRoleActionsMenu(page, newRoleId);
    await page.getByTestId(`configure-role-${newRoleId}`).click();
    const permissionDialog = page.getByTestId("role-permission-dialog");
    await expect(permissionDialog).toBeVisible();
    await expect(page.getByTestId("role-permission-selected-count")).toHaveText(
      "2 of 285 selected",
    );
    await page
      .getByTestId("permission-category-toggle-cat_system_configuration")
      .click();
    await page.getByTestId("permission-checkbox-perm_089").click();
    await expect(page.getByTestId("role-permission-selected-count")).toHaveText(
      "3 of 285 selected",
    );
    await page.getByTestId("review-role-permissions").click();
    await page.getByTestId("save-role-permissions").click();
    await expect(permissionDialog).toHaveCount(0);
    await expect(page.getByTestId(newRowTestId ?? "")).toHaveAttribute(
      "data-permission-count",
      "3",
    );

    // Subsequent editing works and preserves the created role id.
    const createdRow = page.getByTestId(newRowTestId ?? "");
    await openRoleActionsMenu(page, newRoleId);
    await page.getByTestId(`edit-role-${newRoleId}`).click();
    const editDialog = page.getByTestId("edit-role-dialog");
    await expect(editDialog).toBeVisible();
    await page
      .getByTestId("edit-role-name")
      .fill("Branch Operations Supervisor");
    await page.getByTestId("confirm-edit-role").click();
    await expect(editDialog).toHaveCount(0);
    await expect(createdRow).toHaveAttribute(
      "data-role-name",
      "Branch Operations Supervisor",
    );

    // New role is available in staff role assignment.
    await navigateUserManagement(page, "Staff");
    await expect(page.getByTestId("staff-directory")).toBeVisible();
    await page.getByTestId("staff-search").fill("Amaka Nwosu");
    await page.getByTestId("staff-row-staff_006").click();
    await page.getByTestId("staff-action-roles").click();
    const manageRoles = page.getByTestId("manage-roles-dialog");
    await expect(manageRoles).toBeVisible();
    const assignSelect = page.getByTestId("assign-role-select");
    const optionLabels = await assignSelect.locator("option").allTextContents();
    expect(optionLabels).toContain("Branch Operations Supervisor (3)");
    await assignSelect.selectOption({
      label: "Branch Operations Supervisor (3)",
    });
    await page.getByTestId("assign-role-button").click();
    await expect(
      manageRoles.getByTestId(`assigned-role-row-${newRoleId}`),
    ).toContainText("Branch Operations Supervisor");
    await page.getByTestId("manage-roles-close").click();
    await expect(manageRoles).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("staff-detail-drawer")).toHaveCount(0);
  });

  test("creates a role with zero permissions and rejects duplicates", async ({
    page,
  }) => {
    await openWorkspace(page, "/user-management/roles");
    await page.getByTestId("create-role-button").click();
    const drawer = page.getByTestId("create-role-drawer");
    await expect(drawer).toBeVisible();
    await page.getByTestId("create-role-name").fill("Audit Liaison");
    await expect(page.getByTestId("confirm-create-role")).toBeEnabled();
    await expect(page.getByTestId("role-permission-selected-count")).toHaveText(
      "0 of 285 selected",
    );
    await expect(page.getByTestId("create-role-no-permissions")).toBeVisible();
    await page.getByTestId("confirm-create-role").click();
    await expect(drawer).toHaveCount(0);
    await expect(page.getByTestId("user-management-toast")).toContainText(
      "Audit Liaison created.",
    );
    await expect(page.getByTestId("roles-count")).toHaveText("11 roles");

    const row = page.locator(
      '[data-testid^="role-row-"][data-role-name="Audit Liaison"]',
    );
    await expect(row).toBeVisible();
    await expect(row).toHaveAttribute("data-permission-count", "0");
    await expect(row).toHaveAttribute("data-staff-count", "0");
    const rowTestId = await row.getAttribute("data-testid");
    const roleId = rowTestId?.replace("role-row-", "") ?? "";

    await openRoleActionsMenu(page, roleId);
    await page.getByTestId(`view-role-${roleId}`).click();
    const detailDrawer = page.getByTestId("role-detail-drawer");
    await expect(detailDrawer).toBeVisible();
    await expect(
      detailDrawer.getByRole("heading", { name: "Audit Liaison", exact: true }),
    ).toBeVisible();
    await expect(page.getByTestId("role-permission-total")).toHaveText("0");
    await expect(page.getByTestId("role-detail-permissions")).toContainText(
      "No permissions assigned",
    );
    await page.keyboard.press("Escape");
    await expect(detailDrawer).toHaveCount(0);

    // Duplicate role names remain blocked after creation.
    await page.getByTestId("create-role-button").click();
    await page.getByTestId("create-role-name").fill("  audit liaison  ");
    await expect(page.getByTestId("create-role-name-error")).toHaveText(
      "A role with this name already exists.",
    );
    await expect(page.getByTestId("confirm-create-role")).toBeDisabled();
    await page.getByTestId("create-role-cancel").click();
    await expect(drawer).toHaveCount(0);

    // Created roles with optional blank descriptions remain editable.
    await openRoleActionsMenu(page, roleId);
    await page.getByTestId(`edit-role-${roleId}`).click();
    const editDialog = page.getByTestId("edit-role-dialog");
    await expect(editDialog).toBeVisible();
    await page.getByTestId("edit-role-name").fill("Audit Liaison Officer");
    await page.getByTestId("confirm-edit-role").click();
    await expect(editDialog).toHaveCount(0);
    await expect(page.getByTestId(rowTestId ?? "")).toHaveAttribute(
      "data-role-name",
      "Audit Liaison Officer",
    );
    await expect(page.getByTestId(rowTestId ?? "")).toHaveAttribute(
      "data-permission-count",
      "0",
    );
  });

  test("permission category accordions use a compact responsive permission grid", async ({
    page,
  }) => {
    await openWorkspace(page, "/user-management/roles");
    await openRoleActionsMenu(page, "role_operations_officer");
    await page.getByTestId("configure-role-role_operations_officer").click();
    const dialog = page.getByTestId("role-permission-dialog");
    await expect(dialog).toBeVisible();
    await page
      .getByTestId("permission-category-toggle-cat_system_configuration")
      .click();
    const category = page.getByTestId(
      "permission-category-cat_system_configuration",
    );
    const rows = category.locator('[data-testid^="permission-row-"]');
    await expect(rows).toHaveCount(8);
    const list = category.locator("ul");
    await expect(list).toHaveClass(/grid/);
    await expect
      .poll(() => permissionGridColumns(list))
      .toBe(3);
    expect(await permissionGridRows(list)).toBeLessThanOrEqual(3);
    const firstRow = rows.first();
    await expect(firstRow).toContainText("View system");
    await expect(firstRow).toContainText("view_system");
    await expect(firstRow).toHaveAttribute("data-selected", "false");
    const structure = await firstRow.evaluate((row) => ({
      checkboxes: row.querySelectorAll('[data-slot="checkbox"]').length,
      paragraphs: row.querySelectorAll("p").length,
    }));
    expect(structure).toEqual({ checkboxes: 1, paragraphs: 2 });
    const firstCheckbox = firstRow.locator(
      '[data-testid^="permission-checkbox-"]',
    );
    await expect(firstCheckbox).toBeVisible();
    await expect(page.getByTestId("role-permission-selected-count")).toHaveText(
      "54 of 285 selected",
    );

    // Individual and category selection stay immediate and visually distinct.
    await firstCheckbox.click();
    await expect(firstRow).toHaveAttribute("data-selected", "true");
    await expect(page.getByTestId("role-permission-selected-count")).toHaveText(
      "55 of 285 selected",
    );
    await firstCheckbox.click();
    await expect(firstRow).toHaveAttribute("data-selected", "false");
    await expect(page.getByTestId("role-permission-selected-count")).toHaveText(
      "54 of 285 selected",
    );
    const categoryCheckbox = page.getByTestId(
      "permission-category-checkbox-cat_system_configuration",
    );
    await categoryCheckbox.click();
    await expect(page.getByTestId("role-permission-selected-count")).toHaveText(
      "62 of 285 selected",
    );
    const allSelected = await rows.evaluateAll((items) =>
      items.every((item) => item.getAttribute("data-selected") === "true"),
    );
    expect(allSelected).toBe(true);
    await categoryCheckbox.click();
    await expect(page.getByTestId("role-permission-selected-count")).toHaveText(
      "54 of 285 selected",
    );

    // Search keeps the category grouping and renders compact grid cells.
    await page.getByTestId("permission-matrix-search").fill("view_system");
    await expect(
      category.getByTestId("permission-row-perm_089"),
    ).toBeVisible();
    await expect(category).toContainText("0 of 8 selected");

    // Container-width grid: 3 on wide, 2 on medium, 1 on narrow.
    await page.getByTestId("permission-matrix-search").fill("");
    await page.setViewportSize({ width: 640, height: 900 });
    await expect.poll(() => permissionGridColumns(list)).toBe(2);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect.poll(() => permissionGridColumns(list)).toBe(1);
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      ),
    ).toBe(false);
    await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(dialog).toHaveCount(0);

    // Create Role drawer uses the same responsive compact grid.
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.getByTestId("create-role-button").click();
    const drawer = page.getByTestId("create-role-drawer");
    await expect(drawer).toBeVisible();
    await page
      .getByTestId("permission-category-toggle-cat_user_management")
      .click();
    const drawerCategory = page.getByTestId(
      "permission-category-cat_user_management",
    );
    const drawerRows = drawerCategory.locator(
      '[data-testid^="permission-row-"]',
    );
    await expect(drawerRows.first()).toBeVisible();
    const drawerList = drawerCategory.locator("ul");
    await expect
      .poll(() => permissionGridColumns(drawerList))
      .toBe(3);
    expect(await permissionGridRows(drawerList)).toBeLessThanOrEqual(3);
    await page.setViewportSize({ width: 768, height: 900 });
    await expect
      .poll(() => permissionGridColumns(drawerList))
      .toBe(2);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect
      .poll(() => permissionGridColumns(drawerList))
      .toBe(1);
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      ),
    ).toBe(false);
    await page.getByTestId("create-role-cancel").click();
    await expect(drawer).toHaveCount(0);
  });

  test("selecting a category checkbox auto-expands its accordion in both permission matrices", async ({
    page,
  }) => {
    await openWorkspace(page, "/user-management/roles");
    await openRoleActionsMenu(page, "role_operations_officer");
    await page.getByTestId("configure-role-role_operations_officer").click();
    const dialog = page.getByTestId("role-permission-dialog");
    await expect(dialog).toBeVisible();
    const configCategory = page.getByTestId(
      "permission-category-cat_system_configuration",
    );
    const configToggle = page.getByTestId(
      "permission-category-toggle-cat_system_configuration",
    );
    const configCheckbox = page.getByTestId(
      "permission-category-checkbox-cat_system_configuration",
    );
    await expect(configToggle).toHaveAttribute("aria-expanded", "false");
    await expect(configCategory.locator("ul")).toHaveCount(0);

    // Checking a collapsed category selects its permissions and expands it.
    await configCheckbox.click();
    await expect(configToggle).toHaveAttribute("aria-expanded", "true");
    const configRows = configCategory.locator(
      '[data-testid^="permission-row-"]',
    );
    await expect(configRows).toHaveCount(8);
    await expect(configRows.first()).toBeVisible();
    expect(
      await configRows.evaluateAll((items) =>
        items.every((item) => item.getAttribute("data-selected") === "true"),
      ),
    ).toBe(true);
    await expect(page.getByTestId("role-permission-selected-count")).toHaveText(
      "62 of 285 selected",
    );

    // The accordion header still collapses and expands independently.
    await configToggle.click();
    await expect(configToggle).toHaveAttribute("aria-expanded", "false");
    await expect(configCategory.locator("ul")).toHaveCount(0);
    await expect(configCheckbox).toHaveAttribute("data-state", "checked");
    await expect(page.getByTestId("role-permission-selected-count")).toHaveText(
      "62 of 285 selected",
    );
    await configToggle.click();
    await expect(configToggle).toHaveAttribute("aria-expanded", "true");
    await expect(configRows).toHaveCount(8);

    // Deselecting from the category checkbox keeps the accordion expanded.
    await configCheckbox.click();
    await expect(configToggle).toHaveAttribute("aria-expanded", "true");
    await expect(configRows.first()).toBeVisible();
    expect(
      await configRows.evaluateAll((items) =>
        items.every((item) => item.getAttribute("data-selected") === "false"),
      ),
    ).toBe(true);
    await expect(page.getByTestId("role-permission-selected-count")).toHaveText(
      "54 of 285 selected",
    );
    await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(dialog).toHaveCount(0);

    // Create Role drawer applies identical auto-expand behavior.
    await page.getByTestId("create-role-button").click();
    const drawer = page.getByTestId("create-role-drawer");
    await expect(drawer).toBeVisible();
    const createCategory = page.getByTestId(
      "permission-category-cat_system_configuration",
    );
    const createToggle = page.getByTestId(
      "permission-category-toggle-cat_system_configuration",
    );
    const createCheckbox = page.getByTestId(
      "permission-category-checkbox-cat_system_configuration",
    );
    await expect(createToggle).toHaveAttribute("aria-expanded", "false");
    await createCheckbox.click();
    await expect(createToggle).toHaveAttribute("aria-expanded", "true");
    const createRows = createCategory.locator(
      '[data-testid^="permission-row-"]',
    );
    await expect(createRows).toHaveCount(8);
    expect(
      await createRows.evaluateAll((items) =>
        items.every((item) => item.getAttribute("data-selected") === "true"),
      ),
    ).toBe(true);
    await expect(page.getByTestId("role-permission-selected-count")).toHaveText(
      "8 of 285 selected",
    );

    await createToggle.click();
    await expect(createToggle).toHaveAttribute("aria-expanded", "false");
    await expect(page.getByTestId("role-permission-selected-count")).toHaveText(
      "8 of 285 selected",
    );
    await createToggle.click();
    await expect(createToggle).toHaveAttribute("aria-expanded", "true");
    await createCheckbox.click();
    await expect(createToggle).toHaveAttribute("aria-expanded", "true");
    await expect(createRows.first()).toBeVisible();
    expect(
      await createRows.evaluateAll((items) =>
        items.every((item) => item.getAttribute("data-selected") === "false"),
      ),
    ).toBe(true);
    await expect(page.getByTestId("role-permission-selected-count")).toHaveText(
      "0 of 285 selected",
    );
    await page.getByTestId("create-role-cancel").click();
    await expect(drawer).toHaveCount(0);
  });

  test("permission categories Actions use an icon-only More Options dropdown menu", async ({
    page,
  }) => {
    await openWorkspace(page, "/user-management/permission-categories");
    await expect(page.getByTestId("permission-categories-view")).toBeVisible();
    const table = page.getByTestId("categories-table");
    const rows = page.locator('[data-testid^="category-row-"]');
    await expect(rows).toHaveCount(8);

    for (const label of ["View", "Edit", "Delete"]) {
      await expect(
        table.getByRole("button", { name: label, exact: true }),
      ).toHaveCount(0);
    }

    const triggers = page.locator('[data-testid^="category-actions-"]');
    await expect(triggers).toHaveCount(8);
    for (let index = 0; index < 8; index += 1) {
      const trigger = triggers.nth(index);
      await expect(trigger).toBeVisible();
      await expect(trigger).toHaveAttribute(
        "aria-label",
        /^Actions for category /,
      );
      await expect(trigger).toHaveText("");
      await expect(trigger.locator("svg")).toHaveCount(1);
      const box = await trigger.boundingBox();
      expect(Math.round(box?.width ?? 0)).toBe(32);
      expect(Math.round(box?.height ?? 0)).toBe(32);
    }

    const firstRowTestId = await rows.first().getAttribute("data-testid");
    const firstCategoryId =
      firstRowTestId?.replace("category-row-", "") ?? "";
    const secondRowTestId = await rows.nth(1).getAttribute("data-testid");
    const secondCategoryId =
      secondRowTestId?.replace("category-row-", "") ?? "";
    const secondCategoryName = await rows
      .nth(1)
      .getAttribute("data-category-name");

    await triggers.first().click();
    const menu = page.getByRole("menu");
    await expect(menu).toBeVisible();
    await expect(menu.getByRole("menuitem")).toHaveCount(3);
    const labels = await menu
      .getByRole("menuitem")
      .evaluateAll((items) =>
        items.map((item) => (item.textContent ?? "").trim()),
      );
    expect(labels).toEqual(["View", "Edit", "Delete"]);
    const iconCounts = await menu
      .getByRole("menuitem")
      .evaluateAll((items) =>
        items.map((item) => item.querySelectorAll("svg").length),
      );
    expect(iconCounts).toEqual([1, 1, 1]);
    await expect(
      menu.locator('[data-slot="dropdown-menu-separator"]'),
    ).toHaveCount(1);
    const deleteItem = menu.getByRole("menuitem", { name: "Delete" });
    await expect(deleteItem).toHaveClass(/text-destructive/);
    await expect(deleteItem).not.toHaveClass(/text-muted-foreground/);
    await expect(menu.getByTestId(`view-category-${firstCategoryId}`)).toBeVisible();

    // Escape dismisses the menu.
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toHaveCount(0);

    // Outside click dismisses the menu.
    await triggers.nth(1).click();
    await expect(page.getByRole("menu")).toBeVisible();
    await page.mouse.click(5, 5);
    await expect(page.getByRole("menu")).toHaveCount(0);

    // Each row has an independent menu targeting its own category.
    await triggers.first().click();
    await expect(triggers.first()).toHaveAttribute("data-state", "open");
    await expect(triggers.nth(1)).toHaveAttribute("data-state", "closed");
    await page.keyboard.press("Escape");
    await triggers.nth(1).click();
    await expect(triggers.nth(1)).toHaveAttribute("data-state", "open");
    await expect(
      page.getByTestId(`edit-category-${secondCategoryId}`),
    ).toBeVisible();
    await expect(
      page.getByTestId(`delete-category-${secondCategoryId}`),
    ).toBeVisible();
    await page.getByTestId(`view-category-${secondCategoryId}`).click();
    await expect(page.getByRole("menu")).toHaveCount(0);
    const drawer = page.getByTestId("category-detail-drawer");
    await expect(drawer).toBeVisible();
    await expect(
      drawer.getByRole("heading", { name: secondCategoryName ?? "" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Close details" }).click();
    await expect(drawer).toHaveCount(0);

    // Edit opens the existing dialog; cancel dismisses it cleanly.
    await openCategoryActionsMenu(page, firstCategoryId);
    await page.getByTestId(`edit-category-${firstCategoryId}`).click();
    const editDialog = page.getByTestId("edit-category-dialog");
    await expect(editDialog).toBeVisible();
    await editDialog.getByRole("button", { name: "Cancel" }).click();
    await expect(editDialog).toHaveCount(0);

    // Delete opens the existing confirmation dialog; cancel keeps the row.
    await openCategoryActionsMenu(page, firstCategoryId);
    await page.getByTestId(`delete-category-${firstCategoryId}`).click();
    const deleteDialog = page.getByTestId("delete-category-dialog");
    await expect(deleteDialog).toBeVisible();
    await deleteDialog.getByRole("button", { name: "Cancel" }).click();
    await expect(deleteDialog).toHaveCount(0);
    await expect(
      page.getByTestId(`category-row-${firstCategoryId}`),
    ).toBeVisible();

    // Narrow viewports keep the menu inside the viewport.
    await page.setViewportSize({ width: 390, height: 844 });
    await triggers.first().click();
    await expect(page.getByRole("menu")).toBeVisible();
    const menuBox = await page.getByRole("menu").boundingBox();
    expect(menuBox).not.toBeNull();
    expect(menuBox?.x ?? -1).toBeGreaterThanOrEqual(0);
    expect(menuBox?.y ?? -1).toBeGreaterThanOrEqual(0);
    expect((menuBox?.x ?? 0) + (menuBox?.width ?? 0)).toBeLessThanOrEqual(391);
    expect((menuBox?.y ?? 0) + (menuBox?.height ?? 0)).toBeLessThanOrEqual(845);
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toHaveCount(0);
  });

  test("staff directory supports search, filters, sorting and pagination", async ({
    page,
  }) => {
    await openStaffList(page);
    const rows = page.locator('[data-testid^="staff-row-"]');

    await page.getByTestId("staff-search").fill("Amaka");
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText("Amaka Nwosu");
    await page.getByTestId("staff-search").fill("");

    await page.getByTestId("staff-status-filter").selectOption("inactive");
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText("Grace Ominyi");
    await expect(page.getByTestId("staff-count")).toHaveText("1 staff");
    await page.getByTestId("staff-status-filter").selectOption("all");

    await page
      .getByTestId("staff-role-filter")
      .selectOption("role_super_administrator");
    await expect(rows).toHaveCount(2);
    await expect(rows.nth(0)).toContainText("Demo Operator");
    await expect(rows.nth(1)).toContainText("System Administrator");
    await page.getByTestId("staff-role-filter").selectOption("all");

    await page.getByTestId("staff-role-filter").selectOption("unassigned");
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText("Abdulrahman Sani");
    await expect(rows.first()).toContainText("No roles assigned");
    await page.getByTestId("staff-role-filter").selectOption("all");

    await page.getByTestId("staff-2fa-filter").selectOption("not-enabled");
    await expect(page.getByTestId("staff-count")).toHaveText("11 staff");
    await expect(rows).toHaveCount(8);
    for (let index = 0; index < 8; index += 1) {
      await expect(rows.nth(index)).toContainText("Not enabled");
    }
    await page.getByTestId("staff-clear-filters").click();
    await expect(page.getByTestId("staff-count")).toHaveText("34 staff");

    await expect(page.getByTestId("provider-page-label")).toHaveCount(0);
    await expect(rows.first()).toHaveAttribute(
      "data-staff-name",
      "Abdulrahman Sani",
    );
    await page.getByRole("button", { name: "Staff", exact: true }).click();
    await expect(rows.first()).toHaveAttribute(
      "data-staff-name",
      "Zainab Ibrahim",
    );

    await page.getByRole("button", { name: "Next page" }).click();
    await expect(page.getByText("Page 2 of 5")).toBeVisible();
    await page.getByRole("button", { name: "Previous page" }).click();
    await expect(page.getByText("Page 1 of 5")).toBeVisible();

    await page.getByTestId("staff-search").fill("no-such-staff");
    await expect(rows).toHaveCount(0);
    await expect(
      page.getByText("No staff match the current filters."),
    ).toBeVisible();
  });

  test("staff Actions use an icon-only More Options dropdown and open existing workflows", async ({
    page,
  }) => {
    await openStaffList(page);
    const table = page.getByTestId("staff-table");
    const rows = page.locator('[data-testid^="staff-row-"]');
    await expect(rows).toHaveCount(8);

    for (const label of ["View", "View details", "Edit staff", "Manage roles"]) {
      await expect(
        table.getByRole("button", { name: label, exact: true }),
      ).toHaveCount(0);
    }
    const triggers = page.locator('[data-testid^="staff-actions-"]');
    await expect(triggers).toHaveCount(8);
    for (let index = 0; index < 8; index += 1) {
      const trigger = triggers.nth(index);
      await expect(trigger).toBeVisible();
      await expect(trigger).toHaveAttribute(
        "aria-label",
        /^Actions for staff member /,
      );
      await expect(trigger).toHaveText("");
      await expect(trigger.locator("svg")).toHaveCount(1);
      const box = await trigger.boundingBox();
      expect(Math.round(box?.width ?? 0)).toBe(32);
      expect(Math.round(box?.height ?? 0)).toBe(32);
    }

    const firstRowId =
      (await rows.first().getAttribute("data-testid"))?.replace(
        "staff-row-",
        "",
      ) ?? "";
    await triggers.first().click();
    const menu = page.getByRole("menu");
    await expect(menu).toBeVisible();
    await expect(menu.getByRole("menuitem")).toHaveCount(6);
    const itemLabels = await menu
      .getByRole("menuitem")
      .evaluateAll((items) =>
        items.map((item) => (item.textContent ?? "").trim()),
      );
    expect(itemLabels).toEqual([
      "View details",
      "Edit staff",
      "Manage roles",
      "Reset password",
      "Set up authenticator",
      "Deactivate staff",
    ]);
    const iconCounts = await menu
      .getByRole("menuitem")
      .evaluateAll((items) =>
        items.map((item) => item.querySelectorAll("svg").length),
      );
    expect(iconCounts).toEqual([1, 1, 1, 1, 1, 1]);
    await expect(
      menu.locator('[data-slot="dropdown-menu-separator"]'),
    ).toHaveCount(2);
    const deactivateItem = menu.getByRole("menuitem", {
      name: "Deactivate staff",
    });
    await expect(deactivateItem).toHaveClass(/text-destructive/);
    await expect(deactivateItem).not.toHaveClass(/text-muted-foreground/);
    await expect(page.getByTestId(`view-staff-${firstRowId}`)).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toHaveCount(0);

    await triggers.nth(1).click();
    await expect(page.getByRole("menu")).toBeVisible();
    await page.mouse.click(5, 5);
    await expect(page.getByRole("menu")).toHaveCount(0);

    // Menus are independent per staff row.
    await triggers.first().click();
    await expect(triggers.first()).toHaveAttribute("data-state", "open");
    await expect(triggers.nth(1)).toHaveAttribute("data-state", "closed");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toHaveCount(0);

    // Each menu action opens the existing staff drawer workflow.
    await page.getByTestId("staff-search").fill("Amaka Nwosu");
    await expect(rows).toHaveCount(1);
    const staffTrigger = page.getByTestId("staff-actions-staff_006");
    const drawer = page.getByTestId("staff-detail-drawer");

    const openDrawerAction = async (actionTestId: string) => {
      await staffTrigger.click();
      await expect(page.getByRole("menu")).toBeVisible();
      await page.getByTestId(actionTestId).click();
      await expect(page.getByRole("menu")).toHaveCount(0);
      await expect(drawer).toBeVisible();
      await expect(drawer).toContainText("Amaka Nwosu");
    };

    await openDrawerAction("edit-staff-staff_006");
    await expect(page.getByTestId("edit-staff-dialog")).toBeVisible();
    await page
      .getByTestId("edit-staff-dialog")
      .getByRole("button", { name: "Cancel" })
      .click();
    await expect(page.getByTestId("edit-staff-dialog")).toHaveCount(0);
    await page.getByRole("button", { name: "Close details" }).click();
    await expect(drawer).toHaveCount(0);

    await openDrawerAction("manage-roles-staff-staff_006");
    await expect(page.getByTestId("manage-roles-dialog")).toBeVisible();
    await page.getByTestId("manage-roles-close").click();
    await expect(page.getByTestId("manage-roles-dialog")).toHaveCount(0);
    await page.getByRole("button", { name: "Close details" }).click();
    await expect(drawer).toHaveCount(0);

    await openDrawerAction("reset-password-staff-staff_006");
    await expect(page.getByTestId("reset-password-dialog")).toBeVisible();
    await page
      .getByTestId("reset-password-dialog")
      .getByRole("button", { name: "Cancel" })
      .click();
    await expect(page.getByTestId("reset-password-dialog")).toHaveCount(0);
    await page.getByRole("button", { name: "Close details" }).click();
    await expect(drawer).toHaveCount(0);

    await openDrawerAction("setup-authenticator-staff-staff_006");
    await expect(page.getByTestId("authenticator-dialog")).toBeVisible();
    await page
      .getByTestId("authenticator-dialog")
      .getByRole("button", { name: "Cancel" })
      .click();
    await expect(page.getByTestId("authenticator-dialog")).toHaveCount(0);
    await page.getByRole("button", { name: "Close details" }).click();
    await expect(drawer).toHaveCount(0);

    await openDrawerAction("deactivate-staff-staff_006");
    await expect(page.getByTestId("deactivate-staff-dialog")).toBeVisible();
    await page
      .getByTestId("deactivate-staff-dialog")
      .getByRole("button", { name: "Cancel" })
      .click();
    await expect(page.getByTestId("deactivate-staff-dialog")).toHaveCount(0);
    await page.getByRole("button", { name: "Close details" }).click();
    await expect(drawer).toHaveCount(0);

    // Inactive staff show Activate staff instead of Deactivate staff.
    await page.getByTestId("staff-search").fill("Grace Ominyi");
    await expect(rows).toHaveCount(1);
    const inactiveId =
      (await rows.first().getAttribute("data-testid"))?.replace(
        "staff-row-",
        "",
      ) ?? "";
    await page.getByTestId(`staff-actions-${inactiveId}`).click();
    await expect(menu.getByRole("menuitem")).toHaveCount(6);
    await expect(
      menu.getByRole("menuitem", { name: "Activate staff" }),
    ).toBeVisible();
    await expect(
      menu.getByRole("menuitem", { name: "Deactivate staff" }),
    ).toHaveCount(0);
    await page.getByTestId(`activate-staff-${inactiveId}`).click();
    await expect(drawer).toBeVisible();
    await expect(page.getByTestId("activate-staff-dialog")).toBeVisible();
    await page.getByTestId("activate-staff-dialog-confirm").click();
    await expect(page.getByTestId("activate-staff-dialog")).toHaveCount(0);
    await expect(page.getByTestId("staff-overview")).toContainText("Active");
    await page.getByRole("button", { name: "Close details" }).click();
    await expect(drawer).toHaveCount(0);
    await expect(page.getByTestId(`staff-row-${inactiveId}`)).toHaveAttribute(
      "data-staff-status",
      "active",
    );

    // Narrow viewports keep the menu inside the viewport.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByTestId("staff-search").fill("");
    await page.locator('[data-testid^="staff-actions-"]').first().click();
    await expect(menu).toBeVisible();
    const menuBox = await menu.boundingBox();
    expect(menuBox).not.toBeNull();
    expect(menuBox?.x ?? -1).toBeGreaterThanOrEqual(0);
    expect(menuBox?.y ?? -1).toBeGreaterThanOrEqual(0);
    expect((menuBox?.x ?? 0) + (menuBox?.width ?? 0)).toBeLessThanOrEqual(391);
    expect((menuBox?.y ?? 0) + (menuBox?.height ?? 0)).toBeLessThanOrEqual(845);
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toHaveCount(0);
  });

  test("staff directory shows deterministic initials avatars beside staff names", async ({
    page,
  }) => {
    await openStaffList(page);
    const rows = page.locator('[data-testid^="staff-row-"]');

    for (const [name, initials] of [
      ["Abdulrahman Sani", "AS"],
      ["Adaeze Obi", "AO"],
      ["Aisha Mohammed", "AM"],
      ["Amaka Nwosu", "AN"],
    ] as const) {
      await page.getByTestId("staff-search").fill(name);
      await expect(rows).toHaveCount(1);
      const row = rows.first();
      const avatar = row.locator('[data-testid^="staff-avatar-"]');
      await expect(avatar).toBeVisible();
      await expect(avatar).toHaveText(initials);
      await expect(avatar).toHaveAttribute("data-avatar-initials", initials);
      await expect(avatar).toHaveClass(/size-7/);
      await expect(avatar).toHaveClass(/rounded-full/);
      await expect(avatar).toHaveClass(/uppercase/);
      const box = await avatar.boundingBox();
      expect(box).not.toBeNull();
      expect(Math.round(box?.width ?? 0)).toBe(28);
      expect(Math.round(box?.height ?? 0)).toBe(28);
      await expect(row.locator("td").first()).toContainText(name);
      await expect(row.locator("td").first()).toContainText("@payrep.ng");
    }

    // Avatar colour is deterministic for the same staff record across reloads.
    await page.getByTestId("staff-search").fill("");
    await expect(rows).toHaveCount(8);
    const tonesBeforeReload = await page
      .locator('[data-testid^="staff-avatar-"]')
      .evaluateAll((avatars) =>
        Object.fromEntries(
          avatars.map((avatar) => [
            avatar.getAttribute("data-testid"),
            avatar.getAttribute("data-avatar-tone"),
          ]),
        ),
      );
    expect(Object.keys(tonesBeforeReload).length).toBe(8);
    await page.reload();
    await expect(page.getByTestId("staff-directory")).toBeVisible();
    await expect(rows).toHaveCount(8);
    const tonesAfterReload = await page
      .locator('[data-testid^="staff-avatar-"]')
      .evaluateAll((avatars) =>
        Object.fromEntries(
          avatars.map((avatar) => [
            avatar.getAttribute("data-testid"),
            avatar.getAttribute("data-avatar-tone"),
          ]),
        ),
      );
    expect(tonesAfterReload).toEqual(tonesBeforeReload);

    // Single-word names degrade to two-letter initials and keep the staff tone.
    await page.getByTestId("staff-search").fill("Amaka Nwosu");
    const toneBeforeEdit = await page
      .getByTestId("staff-avatar-staff_006")
      .getAttribute("data-avatar-tone");
    await openStaffDetailsFromRow(page, rows.first());
    await page.getByTestId("staff-action-edit").click();
    await page.getByTestId("edit-staff-name").fill("Amaka");
    await page.getByTestId("confirm-edit-staff").click();
    await page.getByRole("button", { name: "Close details" }).click();
    await page.getByTestId("staff-search").fill("Amaka");
    await expect(rows).toHaveCount(1);
    const editedAvatar = page.getByTestId("staff-avatar-staff_006");
    await expect(editedAvatar).toHaveText("AM");
    await expect(editedAvatar).toHaveAttribute("data-avatar-tone", toneBeforeEdit ?? "");
  });

  test("staff details open in a drawer and support edit, password reset, authenticator setup and confirmed deactivation", async ({
    page,
  }) => {
    await openWorkspace(page, "/user-management/staff");
    await page.getByTestId("staff-search").fill("Amaka Nwosu");
    await page.getByTestId("staff-row-staff_006").click();
    await expect(page).toHaveURL(/\/user-management\/staff$/);
    await expect(page.getByTestId("staff-detail-drawer")).toBeVisible();
    await expect(page.getByTestId("staff-directory")).toBeVisible();

    const detail = page.getByTestId("staff-detail");
    await expect(detail.getByRole("heading", { name: "Amaka Nwosu" })).toBeVisible();
    await expect(page.getByTestId("staff-overview")).toContainText(
      "amaka.nwosu@payrep.ng",
    );
    await expect(page.getByTestId("staff-assigned-role-role_customer_service")).toBeVisible();
    await expect(page.getByTestId("staff-effective-count")).toContainText("44");
    await expect(page.getByTestId("staff-effective-categories")).toContainText("6");
    await expect(page.getByTestId("staff-security")).toContainText("Not enabled");
    await expect(page.getByTestId("staff-activity")).toContainText(
      "Staff role assigned",
    );

    // Edit staff.
    await page.getByTestId("staff-action-edit").click();
    const editDialog = page.getByTestId("edit-staff-dialog");
    await expect(editDialog).toBeVisible();
    await page.getByTestId("edit-staff-name").fill("Amaka N. Nwosu");
    await page.getByTestId("edit-staff-phone").fill("+234 809 555 0106");
    await page.getByTestId("confirm-edit-staff").click();
    await expect(editDialog).toHaveCount(0);
    await expect(detail.getByRole("heading", { name: "Amaka N. Nwosu" })).toBeVisible();
    await expect(page.getByTestId("staff-overview")).toContainText(
      "+234 809 555 0106",
    );

    // Reset password with confirmation.
    await page.getByTestId("staff-action-reset-password").click();
    const resetDialog = page.getByTestId("reset-password-dialog");
    await expect(resetDialog).toContainText("Initiate a password reset");
    await resetDialog.getByRole("button", { name: "Cancel" }).click();
    await expect(resetDialog).toHaveCount(0);
    await expect(page.getByTestId("staff-security")).toContainText("No");
    await page.getByTestId("staff-action-reset-password").click();
    await page.getByTestId("reset-password-dialog-confirm").click();
    await expect(page.getByTestId("staff-security")).toContainText("Yes");
    await expect(page.getByTestId("staff-activity")).toContainText(
      "Password reset initiated",
    );

    // Set up authenticator.
    await page.getByTestId("staff-action-authenticator").click();
    await page.getByTestId("authenticator-dialog-confirm").click();
    await expect(page.getByTestId("staff-security")).toContainText("Enabled");
    await expect(page.getByTestId("staff-security")).toContainText("Configured");
    await expect(page.getByTestId("staff-activity")).toContainText(
      "Authentication settings changed",
    );

    // Deactivation requires confirmation and preserves record + activity.
    await page.getByTestId("staff-action-deactivate").click();
    const deactivateDialog = page.getByTestId("deactivate-staff-dialog");
    await expect(deactivateDialog).toContainText("preserved");
    await deactivateDialog.getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByTestId("staff-action-activate")).toHaveCount(0);
    await page.getByTestId("staff-action-deactivate").click();
    await page.getByTestId("deactivate-staff-dialog-confirm").click();
    await expect(page.getByTestId("staff-action-activate")).toBeVisible();
    await expect(page.getByTestId("staff-activity")).toContainText(
      "Staff deactivated",
    );
    await expect(page.getByTestId("staff-activity")).toContainText(
      "Password reset initiated",
    );

    // Closing returns to the unchanged directory state.
    await expect(page.getByTestId("staff-search")).toHaveValue("Amaka Nwosu");
    await page.getByRole("button", { name: "Close details" }).click();
    await expect(page.getByTestId("staff-detail-drawer")).toHaveCount(0);
    await expect(page.getByTestId("staff-search")).toHaveValue("Amaka Nwosu");

    await navigateUserManagement(page, "Staff");
    await expect(page.getByTestId("staff-metric-active")).toContainText("32");
    await expect(page.getByTestId("staff-metric-inactive")).toContainText("2");
    await page.getByTestId("staff-search").fill("Amaka N. Nwosu");
    await expect(page.getByTestId("staff-row-staff_006")).toContainText(
      "Inactive",
    );

    await navigateUserManagement(page, "Access Activity");
    const firstActivity = page.locator('[data-testid^="activity-row-"]').first();
    await expect(firstActivity).toContainText("Staff deactivated");
    await expect(firstActivity).toContainText("Amaka N. Nwosu");
    await expect(firstActivity).toContainText("Demo Operator");
  });

  test("removing and assigning roles keeps account active and recalculates effective permissions across views", async ({
    page,
  }) => {
    await openWorkspace(page, "/user-management/staff/staff_005");
    const detail = page.getByTestId("staff-detail");
    await expect(detail.getByRole("heading", { name: "Chinedu Okafor" })).toBeVisible();
    await expect(page.getByTestId("staff-effective-count")).toContainText("54");
    await expect(page.getByTestId("staff-effective-categories")).toContainText("7");

    await page.getByTestId("staff-action-roles").click();
    let dialog = page.getByTestId("manage-roles-dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("Account status Active");
    await expect(page.getByTestId("assigned-role-row-role_operations_officer")).toBeVisible();
    await page.getByTestId("remove-role-role_operations_officer").click();
    await expect(page.getByTestId("manage-roles-empty")).toContainText(
      "No roles assigned",
    );
    await expect(page.getByTestId("manage-roles-effective-count")).toContainText(
      "0 permissions",
    );
    await page.getByTestId("manage-roles-close").click();
    await expect(dialog).toHaveCount(0);

    await expect(detail.getByRole("heading", { name: "Chinedu Okafor" })).toBeVisible();
    await expect(page.getByTestId("staff-no-roles")).toContainText(
      "No roles assigned",
    );
    await expect(page.getByTestId("staff-effective-count")).toContainText("0");
    await expect(page.getByTestId("staff-effective-categories")).toContainText("0");
    await expect(page.getByTestId("staff-overview")).toContainText("Active");
    await expect(page.getByTestId("staff-activity")).toContainText(
      "Staff role removed",
    );

    await page.getByTestId("staff-action-roles").click();
    dialog = page.getByTestId("manage-roles-dialog");
    await page.getByTestId("assign-role-select").selectOption("role_compliance_officer");
    await page.getByTestId("assign-role-button").click();
    await expect(page.getByTestId("assigned-role-row-role_compliance_officer")).toBeVisible();
    await expect(page.getByTestId("manage-roles-effective-count")).toContainText(
      "44 permissions",
    );
    const optionsAfterCompliance = await page
      .getByTestId("assign-role-select")
      .locator("option")
      .allTextContents();
    expect(
      optionsAfterCompliance.some((label) =>
        label.includes("Compliance Officer"),
      ),
    ).toBe(false);

    await page.getByTestId("assign-role-select").selectOption("role_internal_auditor");
    await page.getByTestId("assign-role-button").click();
    await expect(page.getByTestId("assigned-role-row-role_internal_auditor")).toBeVisible();
    await expect(page.getByTestId("manage-roles-effective-count")).toContainText(
      "53 permissions",
    );
    await expect(page.getByTestId("manage-roles-effective-count")).toContainText(
      "9 categories",
    );

    await page.getByTestId("remove-role-role_compliance_officer").click();
    await expect(page.getByTestId("assigned-role-row-role_compliance_officer")).toHaveCount(0);
    await expect(page.getByTestId("manage-roles-effective-count")).toContainText(
      "31 permissions",
    );
    await expect(page.getByTestId("manage-roles-effective-count")).toContainText(
      "6 categories",
    );
    await page.getByTestId("manage-roles-close").click();
    await expect(page.getByTestId("manage-roles-dialog")).toHaveCount(0);

    await expect(page.getByTestId("staff-overview")).toContainText("Active");
    await expect(page.getByTestId("staff-assigned-role-role_internal_auditor")).toBeVisible();
    await expect(page.getByTestId("staff-assigned-role-role_operations_officer")).toHaveCount(0);
    await expect(page.getByTestId("staff-effective-count")).toContainText("31");
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("staff-detail-drawer")).toHaveCount(0);

    await navigateUserManagement(page, "Roles");
    await expect(page.getByTestId("roles-view")).toBeVisible();
    await page.getByTestId("role-search").fill("Banking Operations Officer");
    const operationsRow = page.getByTestId("role-row-role_operations_officer");
    await expect(operationsRow).toHaveAttribute("data-staff-count", "8");
    await page.getByTestId("role-search").fill("Internal Auditor");
    await expect(page.getByTestId("role-row-role_internal_auditor")).toHaveAttribute(
      "data-staff-count",
      "4",
    );
  });

  test("configures role permissions by category with review and updates staff, role and activity views", async ({
    page,
  }) => {
    await openWorkspace(page, "/user-management/roles");
    const row = page.getByTestId("role-row-role_operations_officer");
    await expect(row).toHaveAttribute("data-permission-count", "54");
    await expect(row).toHaveAttribute("data-staff-count", "9");
    await openRoleActionsMenu(page, "role_operations_officer");
    await page.getByTestId("configure-role-role_operations_officer").click();

    const dialog = page.getByTestId("role-permission-dialog");
    await expect(dialog).toBeVisible();
    await expect(page.getByTestId("role-permission-selected-count")).toHaveText(
      "54 of 285 selected",
    );

    const systemCategory = page.getByTestId(
      "permission-category-cat_system_configuration",
    );
    await page.getByTestId("permission-category-toggle-cat_system_configuration").click();
    await page.getByTestId("permission-category-checkbox-cat_system_configuration").click();
    await expect(page.getByTestId("role-permission-selected-count")).toHaveText(
      "62 of 285 selected",
    );
    const systemPermissions = systemCategory.locator(
      '[data-testid^="permission-checkbox-"]',
    );
    await expect(systemPermissions).toHaveCount(8);
    await systemPermissions.last().click();
    await expect(page.getByTestId("role-permission-selected-count")).toHaveText(
      "61 of 285 selected",
    );

    await page.getByTestId("permission-category-toggle-cat_teller_operations").click();
    const tellerCategory = page.getByTestId(
      "permission-category-cat_teller_operations",
    );
    await tellerCategory
      .locator('[data-testid^="permission-checkbox-"]')
      .first()
      .click();
    await expect(page.getByTestId("role-permission-selected-count")).toHaveText(
      "60 of 285 selected",
    );

    // Search across all permissions.
    await page.getByTestId("permission-matrix-search").fill("view_system");
    await expect(page.getByTestId("permission-row-perm_089")).toContainText(
      "View system configuration",
    );
    await expect(page.getByTestId("permission-row-perm_089")).toContainText(
      "view_system",
    );
    await page.getByTestId("permission-matrix-search").fill("view_teller");
    await expect(page.getByTestId("permission-row-perm_188")).toContainText(
      "View teller operations",
    );
    await page.getByTestId("permission-matrix-search").fill("");

    await page.getByTestId("review-role-permissions").click();
    await expect(page.getByTestId("role-permission-review")).toBeVisible();
    await expect(page.getByTestId("review-added-permissions")).toContainText(
      "View system configuration",
    );
    await expect(page.getByTestId("review-removed-permissions")).toContainText(
      "View teller operations",
    );
    await expect(page.getByTestId("review-affected-staff")).toContainText(
      "Chinedu Okafor",
    );
    await expect(page.getByTestId("review-affected-staff")).toContainText("9");

    await page.getByTestId("back-role-permissions").click();
    await expect(page.getByTestId("permission-matrix")).toBeVisible();
    await expect(page.getByTestId("role-permission-selected-count")).toHaveText(
      "60 of 285 selected",
    );
    await page.getByTestId("review-role-permissions").click();
    await page.getByTestId("save-role-permissions").click();
    await expect(dialog).toHaveCount(0);

    await expect(row).toHaveAttribute("data-permission-count", "60");

    await openStaffViaNav(page, "Chinedu Okafor", "staff_005");
    await expect(page.getByTestId("staff-effective-count")).toContainText("60");
    await expect(page.getByTestId("staff-effective-permissions")).toContainText(
      "View system configuration",
    );
    await expect(page.getByTestId("staff-effective-permissions")).not.toContainText(
      "View teller operations",
    );
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("staff-detail-drawer")).toHaveCount(0);

    await navigateUserManagement(page, "Access Activity");
    const firstRow = page.locator('[data-testid^="activity-row-"]').first();
    await expect(firstRow).toContainText("Role permissions updated");
    await expect(firstRow).toContainText("Demo Operator");
    await expect(firstRow).toContainText("Banking Operations Officer");
    await expect(firstRow).toHaveAttribute("data-outcome", "success");
  });

  test("edits and deletes roles consistently with staff assignments", async ({
    page,
  }) => {
    await openWorkspace(page, "/user-management/roles");
    await page.getByTestId("role-search").fill("Customer Service Officer");
    const row = page.getByTestId("role-row-role_customer_service");
    await expect(row).toHaveAttribute("data-staff-count", "8");
    await openRoleActionsMenu(page, "role_customer_service");
    await page.getByTestId("edit-role-role_customer_service").click();
    const editDialog = page.getByTestId("edit-role-dialog");
    await page.getByTestId("edit-role-name").fill("Customer Support Officer");
    await page.getByTestId("edit-role-description").fill(
      "Supports customer maintenance and service requests.",
    );
    await page.getByTestId("confirm-edit-role").click();
    await expect(editDialog).toHaveCount(0);
    await page.getByTestId("role-search").fill("Customer Support Officer");
    await expect(page.getByTestId("role-row-role_customer_service")).toContainText(
      "Customer Support Officer",
    );
    await openRoleActionsMenu(page, "role_customer_service");
    await page.getByTestId("view-role-role_customer_service").click();
    await expect(page).toHaveURL(/\/user-management\/roles$/);
    await expect(page.getByTestId("role-detail-drawer")).toBeVisible();
    await expect(page.getByTestId("role-detail")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Customer Support Officer" }),
    ).toBeVisible();
    await expect(page.getByTestId("role-permission-total")).toHaveText("44");
    await expect(page.getByTestId("role-staff-total")).toHaveText("8");
    await expect(page.getByTestId("role-detail-staff")).toContainText(
      "Amaka Nwosu",
    );
    await expect(page.getByTestId("role-detail-permissions")).toContainText(
      "Customer Management",
    );

    await page.getByTestId("role-detail-delete").click();
    const deleteDialog = page.getByTestId("delete-role-dialog");
    await expect(deleteDialog).toContainText("8 staff members");
    await page.getByTestId("confirm-delete-role").click();
    await expect(page).toHaveURL(/\/user-management\/roles$/);
    await expect(page.getByTestId("roles-view")).toBeVisible();
    await page.getByTestId("role-search").fill("");
    await expect(page.getByTestId("roles-count")).toHaveText("9 roles");

    await openStaffViaNav(page, "Amaka Nwosu", "staff_006");
    await expect(page.getByTestId("staff-overview")).toContainText("Active");
    await expect(page.getByTestId("staff-no-roles")).toContainText(
      "No roles assigned",
    );
    await expect(page.getByTestId("staff-effective-count")).toContainText("0");
  });

  test("manages permission categories including duplicate Loan Management records", async ({
    page,
  }) => {
    await openWorkspace(page, "/user-management/permission-categories");
    await expect(page.getByTestId("categories-count")).toHaveText(
      "39 categories",
    );
    await page.getByTestId("category-search").fill("Loan Management");
    await expect(page.locator('[data-testid^="category-row-"]')).toHaveCount(2);
    await expect(
      page.getByTestId("category-row-cat_loan_management"),
    ).toContainText("8");
    await expect(
      page.getByTestId("category-row-cat_loan_management_duplicate"),
    ).toContainText("8");

    await openCategoryActionsMenu(page, "cat_loan_management_duplicate");
    await page
      .getByTestId("view-category-cat_loan_management_duplicate")
      .click();
    await expect(page.getByRole("menu")).toHaveCount(0);
    const drawer = page.getByTestId("category-detail-drawer");
    await expect(drawer).toBeVisible();
    await expect(drawer).toContainText("Legacy loan administration");
    await expect(drawer.getByTestId("category-permissions")).toContainText(
      "View legacy loans",
    );
    await expect(
      drawer.locator('[data-testid^="category-permission-"]'),
    ).toHaveCount(8);
    await page.getByRole("button", { name: "Close details" }).click();
    await expect(drawer).toHaveCount(0);

    await openCategoryActionsMenu(page, "cat_loan_management_duplicate");
    await page
      .getByTestId("edit-category-cat_loan_management_duplicate")
      .click();
    const editDialog = page.getByTestId("edit-category-dialog");
    await page
      .getByTestId("edit-category-description")
      .fill("Legacy loan permissions retained for audit.");
    await page.getByTestId("confirm-edit-category").click();
    await expect(editDialog).toHaveCount(0);
    await expect(
      page.getByTestId("category-row-cat_loan_management_duplicate"),
    ).toContainText("Legacy loan permissions retained for audit.");

    await page.getByTestId("category-search").fill("Campaign Management");
    await expect(page.locator('[data-testid^="category-row-"]')).toHaveCount(1);
    await openCategoryActionsMenu(page, "cat_campaign_management");
    await page.getByTestId("delete-category-cat_campaign_management").click();
    const deleteDialog = page.getByTestId("delete-category-dialog");
    await expect(deleteDialog).toContainText("7 permissions");
    await page.getByTestId("confirm-delete-category").click();
    await expect(deleteDialog).toHaveCount(0);
    await expect(page.locator('[data-testid^="category-row-"]')).toHaveCount(0);

    await page.getByTestId("category-search").fill("");
    await expect(page.getByTestId("categories-count")).toHaveText(
      "38 categories",
    );
    await navigateUserManagement(page, "Permissions");
    await expect(page.getByTestId("permissions-view")).toBeVisible();
    await expect(page.getByTestId("permissions-count")).toHaveText(
      "278 permissions",
    );
  });

  test("creates a category and updates directory, details and permission forms", async ({
    page,
  }) => {
    await openWorkspace(page, "/user-management/permission-categories");
    await expect(page.getByTestId("categories-count")).toHaveText(
      "39 categories",
    );
    const createButton = page.getByTestId("create-category-button");
    await expect(createButton).toBeVisible();
    await expect(createButton).toHaveText("Create Category");
    await createButton.click();
    await expect(page).toHaveURL(/\/user-management\/permission-categories$/);

    const drawer = page.getByTestId("create-category-drawer");
    await expect(drawer).toBeVisible();
    await expect(
      drawer.getByRole("heading", { name: "Create Category", exact: true }),
    ).toBeVisible();
    const nameInput = page.getByTestId("create-category-name");
    const descriptionInput = page.getByTestId("create-category-description");
    const submit = page.getByTestId("confirm-create-category");
    await expect(nameInput).toHaveAttribute(
      "placeholder",
      "e.g. Loan Management",
    );
    await expect(descriptionInput).toHaveAttribute(
      "placeholder",
      "Briefly describe the permissions grouped under this category.",
    );
    await expect(submit).toBeDisabled();

    await nameInput.focus();
    await descriptionInput.focus();
    await expect(page.getByTestId("create-category-name-error")).toHaveText(
      "Enter a category name.",
    );
    await nameInput.fill("   ");
    await expect(page.getByTestId("create-category-name-error")).toHaveText(
      "Enter a category name.",
    );
    await expect(submit).toBeDisabled();

    await nameInput.fill("  loan management  ");
    await expect(page.getByTestId("create-category-name-error")).toHaveText(
      "A category with this name already exists.",
    );
    await expect(submit).toBeDisabled();

    await nameInput.fill("  Treasury Operations Review  ");
    await descriptionInput.fill(
      "  Reviews treasury operations and controls.  ",
    );
    await expect(page.getByTestId("create-category-name-error")).toHaveCount(0);
    await expect(submit).toBeEnabled();
    await submit.click();
    await expect(drawer).toHaveCount(0);
    await expect(page.getByTestId("user-management-toast")).toContainText(
      "Treasury Operations Review created.",
    );
    await expect(page.getByTestId("categories-count")).toHaveText(
      "40 categories",
    );

    const newRow = page.locator(
      '[data-testid^="category-row-"][data-category-name="Treasury Operations Review"]',
    );
    await expect(newRow).toBeVisible();
    await expect(newRow.locator("td").nth(1)).toHaveText(
      "Reviews treasury operations and controls.",
    );
    await expect(newRow.locator("td").nth(2)).toHaveText("0");
    const rowTestId = await newRow.getAttribute("data-testid");
    const newCategoryId = rowTestId?.replace("category-row-", "") ?? "";

    // New category is searchable/sortable and opens in the details drawer.
    await page
      .getByTestId("category-search")
      .fill("Treasury Operations Review");
    await expect(page.locator('[data-testid^="category-row-"]')).toHaveCount(1);
    await page
      .getByRole("columnheader", { name: /Category/i })
      .getByRole("button")
      .click();
    await expect(newRow).toBeVisible();
    await openCategoryActionsMenu(page, newCategoryId);
    await page.getByTestId(`view-category-${newCategoryId}`).click();
    const detailDrawer = page.getByTestId("category-detail-drawer");
    await expect(detailDrawer).toBeVisible();
    await expect(
      detailDrawer.getByRole("heading", {
        name: "Treasury Operations Review",
        exact: true,
      }),
    ).toBeVisible();
    await expect(page.getByTestId("category-overview")).toContainText(
      "Reviews treasury operations and controls.",
    );
    await expect(page.getByTestId("category-permissions")).toContainText(
      "No permissions in this category",
    );
    await page.getByRole("button", { name: "Close details" }).click();
    await expect(detailDrawer).toHaveCount(0);

    // Existing duplicate Loan Management categories remain untouched.
    await page.getByTestId("category-search").fill("Loan Management");
    await expect(page.locator('[data-testid^="category-row-"]')).toHaveCount(2);
    await page.getByTestId("category-search").fill("");

    // New category is available in the Permissions directory filter.
    await navigateUserManagement(page, "Permissions");
    const categoryFilter = page.getByTestId("permissions-category-filter");
    await expect(
      categoryFilter.locator(`option[value="${newCategoryId}"]`),
    ).toHaveText("Treasury Operations Review");

    // New category is available when creating a permission and counts update.
    await page.getByTestId("create-permission-button").click();
    const permissionDialog = page.getByTestId("create-permission-dialog");
    await expect(permissionDialog).toBeVisible();
    const permissionCategory = page.getByTestId("create-permission-category");
    await expect(
      permissionCategory.locator(`option[value="${newCategoryId}"]`),
    ).toHaveText("Treasury Operations Review");
    await page
      .getByTestId("create-permission-name")
      .fill("Review treasury reports");
    await page
      .getByTestId("create-permission-codename")
      .fill("review_treasury_reports");
    await permissionCategory.selectOption(newCategoryId);
    await page.getByTestId("confirm-create-permission").click();
    await expect(permissionDialog).toHaveCount(0);
    const createdPermissionRow = page.locator(
      '[data-testid^="permission-table-row-"][data-permission-key="review_treasury_reports"]',
    );
    await expect(createdPermissionRow).toContainText(
      "Treasury Operations Review",
    );
    await categoryFilter.selectOption(newCategoryId);
    await expect(
      page.locator('[data-testid^="permission-table-row-"]'),
    ).toHaveCount(1);
    await expect(
      page.locator('[data-testid^="permission-table-row-"]').first(),
    ).toContainText("Review treasury reports");

    await navigateUserManagement(page, "Permission Categories");
    await page
      .getByTestId("category-search")
      .fill("Treasury Operations Review");
    const updatedRow = page.getByTestId(rowTestId ?? "");
    await expect(updatedRow.locator("td").nth(2)).toHaveText("1");
  });

  test("permissions catalogue supports search, filtering, pagination, details and edit", async ({
    page,
  }) => {
    await openWorkspace(page, "/user-management/permissions");
    await expect(page.getByTestId("permissions-count")).toHaveText(
      "285 permissions",
    );
    await expect(
      page.locator('[data-testid^="permission-table-row-"]'),
    ).toHaveCount(12);
    await expect(page.getByText("Page 1 of 24")).toBeVisible();
    await page.getByRole("button", { name: "Next page" }).click();
    await expect(page.getByText("Page 2 of 24")).toBeVisible();
    await page.getByRole("button", { name: "Previous page" }).click();
    await expect(page.getByText("Page 1 of 24")).toBeVisible();

    await page.getByTestId("permissions-search").fill("view_transactions");
    const row = page.getByTestId("permission-table-row-perm_001");
    await expect(row).toContainText("View transactions");
    await expect(row).toContainText("view_transactions");
    await expect(row).toContainText("Transaction Management");
    await page.getByTestId("view-permission-perm_001").click();
    const drawer = page.getByTestId("permission-detail-drawer");
    await expect(drawer).toBeVisible();
    await expect(drawer).toContainText("Super Administrator");
    await page.getByRole("button", { name: "Close details" }).click();
    await expect(drawer).toHaveCount(0);

    await page.getByTestId("edit-permission-perm_001").click();
    const editDialog = page.getByTestId("edit-permission-dialog");
    await expect(page.getByTestId("edit-permission-key")).toHaveValue(
      "view_transactions",
    );
    await expect(page.getByTestId("edit-permission-key")).toBeDisabled();
    await page.getByTestId("edit-permission-name").fill("View all transactions");
    await page.getByTestId("confirm-edit-permission").click();
    await expect(editDialog).toHaveCount(0);
    await expect(row).toContainText("View all transactions");
    await expect(row).toContainText("view_transactions");

    await page.getByTestId("permissions-search").fill("");
    await page
      .getByTestId("permissions-category-filter")
      .selectOption("cat_transaction_management");
    await expect(page.getByTestId("permissions-count")).toHaveText(
      "8 permissions",
    );
    await expect(
      page.locator('[data-testid^="permission-table-row-"]'),
    ).toHaveCount(8);
    await page.getByTestId("permissions-search").fill("view_account_details");
    await expect(page.locator('[data-testid^="permission-table-row-"]')).toHaveCount(0);
    await page
      .getByTestId("permissions-category-filter")
      .selectOption("cat_account_management");
    await expect(
      page.getByTestId("permission-table-row-perm_009"),
    ).toContainText("View account details");
  });

  test("creates permissions with validation and updates directory, categories and role matrices", async ({
    page,
  }) => {
    await openWorkspace(page, "/user-management/permission-categories");
    await page.getByTestId("category-search").fill("Approval Workflow");
    const categoryRow = page.getByTestId("category-row-cat_approval_workflow");
    await expect(categoryRow).toBeVisible();
    const categoryCountBefore = Number(
      await categoryRow.locator("td").nth(2).innerText(),
    );
    expect(categoryCountBefore).toBeGreaterThan(0);

    await navigateUserManagement(page, "Permissions");
    await expect(page.getByTestId("permissions-view")).toBeVisible();
    await expect(page.getByTestId("permissions-count")).toHaveText(
      "285 permissions",
    );
    const createButton = page.getByTestId("create-permission-button");
    await expect(createButton).toBeVisible();
    await expect(createButton).toHaveText("Create Permission");
    await createButton.click();

    const dialog = page.getByTestId("create-permission-dialog");
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole("heading", { name: "Create Permission", exact: true }),
    ).toBeVisible();
    await expect(dialog.locator("label")).toHaveText([
      "Name",
      "Codename",
      "Category",
    ]);
    await expect(page.getByTestId("create-permission-name")).toHaveAttribute(
      "placeholder",
      "e.g. Approve Loans",
    );
    await expect(
      page.getByTestId("create-permission-codename"),
    ).toHaveAttribute("placeholder", "e.g. approve_loans");
    const categorySelect = page.getByTestId("create-permission-category");
    await expect(categorySelect.locator("option")).toHaveCount(40);
    await expect(
      categorySelect.locator('option[value="cat_approval_workflow"]'),
    ).toHaveText("Approval Workflow");

    // All fields are required.
    await page.getByTestId("confirm-create-permission").click();
    await expect(dialog).toBeVisible();
    await expect(
      page.getByTestId("create-permission-name-error"),
    ).toHaveText("Enter a permission name.");
    await expect(
      page.getByTestId("create-permission-codename-error"),
    ).toHaveText("Enter a permission codename.");
    await expect(
      page.getByTestId("create-permission-category-error"),
    ).toHaveText("Select a permission category.");

    await page.getByTestId("create-permission-name").fill("   ");
    await page.getByTestId("create-permission-codename").fill("   ");
    await expect(
      page.getByTestId("create-permission-name-error"),
    ).toHaveText("Enter a permission name.");
    await expect(
      page.getByTestId("create-permission-codename-error"),
    ).toHaveText("Enter a permission codename.");

    // Codename format accepts lowercase letters and underscores only.
    for (const invalid of [
      "Approve_Loans",
      "approve-loans",
      "approve loans",
      "approve_loan_requests2",
      "approve__loans",
      "_approve_loan_requests",
    ]) {
      await page.getByTestId("create-permission-codename").fill(invalid);
      await expect(
        page.getByTestId("create-permission-codename-error"),
      ).toHaveText("Use lowercase letters and underscores only.");
    }

    await page.getByTestId("create-permission-name").fill("Approve Loans");
    await page.getByTestId("create-permission-codename").fill("view_transactions");
    await expect(
      page.getByTestId("create-permission-codename-error"),
    ).toHaveText("A permission with this codename already exists.");
    await categorySelect.selectOption("cat_approval_workflow");
    await expect(
      page.getByTestId("create-permission-category-error"),
    ).toHaveCount(0);
    await page.getByTestId("confirm-create-permission").click();
    await expect(dialog).toBeVisible();

    await page.getByTestId("create-permission-name").fill("  Approve Loans  ");
    await page
      .getByTestId("create-permission-codename")
      .fill("approve_loan_requests");
    await expect(
      page.getByTestId("create-permission-codename-error"),
    ).toHaveCount(0);
    await expect(page.getByTestId("create-permission-codename")).toHaveValue(
      "approve_loan_requests",
    );
    await page.getByTestId("confirm-create-permission").click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByTestId("user-management-toast")).toContainText(
      "Approve Loans created.",
    );
    await expect(page.getByTestId("permissions-count")).toHaveText(
      "286 permissions",
    );

    const newRow = page.locator(
      '[data-testid^="permission-table-row-"][data-permission-key="approve_loan_requests"]',
    );
    await expect(newRow).toBeVisible();
    await expect(newRow).toContainText("Approve Loans");
    await expect(newRow).toContainText("approve_loan_requests");
    await expect(newRow).toContainText("Approval Workflow");
    await expect(newRow.locator("td").nth(3)).toHaveText("0");
    const rowTestId = await newRow.getAttribute("data-testid");
    const permissionId = rowTestId?.replace("permission-table-row-", "") ?? "";

    // Search and sort include the newly created permission.
    await page.getByTestId("permissions-search").fill("approve_loan_requests");
    await expect(
      page.locator('[data-testid^="permission-table-row-"]'),
    ).toHaveCount(1);
    await page
      .getByRole("columnheader", { name: /Permission key/i })
      .getByRole("button")
      .click();
    await expect(newRow).toBeVisible();

    // New permission opens its details drawer and retains its fixed codename.
    await page.getByTestId(`view-permission-${permissionId}`).click();
    const drawer = page.getByTestId("permission-detail-drawer");
    await expect(drawer).toBeVisible();
    await expect(drawer).toContainText("Approve Loans");
    await expect(drawer).toContainText("approve_loan_requests");
    await expect(drawer).toContainText("Approval Workflow");
    await expect(drawer).toContainText("No roles use this permission");
    await page.getByRole("button", { name: "Close details" }).click();
    await expect(drawer).toHaveCount(0);
    await page.getByTestId(`edit-permission-${permissionId}`).click();
    const editDialog = page.getByTestId("edit-permission-dialog");
    await expect(editDialog).toBeVisible();
    await expect(page.getByTestId("edit-permission-key")).toHaveValue(
      "approve_loan_requests",
    );
    await expect(page.getByTestId("edit-permission-key")).toBeDisabled();
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(editDialog).toHaveCount(0);

    // Duplicate codenames remain blocked after creation.
    await createButton.click();
    await page.getByTestId("create-permission-name").fill("Another Loan Permission");
    await page
      .getByTestId("create-permission-codename")
      .fill("approve_loan_requests");
    await expect(
      page.getByTestId("create-permission-codename-error"),
    ).toHaveText("A permission with this codename already exists.");
    await page.getByTestId("create-permission-cancel").click();
    await expect(dialog).toHaveCount(0);

    // Category permission count updates consistently.
    await navigateUserManagement(page, "Permission Categories");
    await page.getByTestId("category-search").fill("Approval Workflow");
    const updatedCategoryRow = page.getByTestId(
      "category-row-cat_approval_workflow",
    );
    await expect(updatedCategoryRow.locator("td").nth(2)).toHaveText(
      String(categoryCountBefore + 1),
    );

    // New permission is selectable in existing-role configuration.
    await navigateUserManagement(page, "Roles");
    await openRoleActionsMenu(page, "role_operations_officer");
    await page.getByTestId("configure-role-role_operations_officer").click();
    const permissionDialog = page.getByTestId("role-permission-dialog");
    await expect(permissionDialog).toBeVisible();
    await expect(page.getByTestId("permission-matrix")).toBeVisible();
    await page.getByTestId("permission-matrix-search").fill("approve_loan_requests");
    await expect(page.getByTestId(`permission-row-${permissionId}`)).toContainText(
      "Approve Loans",
    );
    await expect(
      page.getByTestId(`permission-checkbox-${permissionId}`),
    ).toBeVisible();
    await page.getByTestId(`permission-checkbox-${permissionId}`).click();
    await expect(page.getByTestId("role-permission-selected-count")).toHaveText(
      "55 of 286 selected",
    );
    await permissionDialog.getByRole("button", { name: "Cancel" }).click();
    await expect(permissionDialog).toHaveCount(0);

    // New permission is selectable when creating a role.
    await page.getByTestId("create-role-button").click();
    const createRoleDrawer = page.getByTestId("create-role-drawer");
    await expect(createRoleDrawer).toBeVisible();
    await page
      .getByTestId("create-role-permission-search")
      .fill("approve_loan_requests");
    await expect(
      createRoleDrawer.getByTestId(`permission-row-${permissionId}`),
    ).toContainText("Approve Loans");
    await createRoleDrawer
      .getByTestId(`permission-checkbox-${permissionId}`)
      .click();
    await expect(page.getByTestId("role-permission-selected-count")).toHaveText(
      "1 of 286 selected",
    );
    await page.getByTestId("create-role-cancel").click();
    await expect(createRoleDrawer).toHaveCount(0);
  });

  test("access activity supports filters and simulated audit disclosure", async ({
    page,
  }) => {
    await openWorkspace(page, "/user-management/access-activity");
    await expect(page.getByText("Simulated audit data")).toBeVisible();
    await expect(page.getByTestId("access-activity-view")).toContainText(
      "Production audit-log support is not connected.",
    );
    const headers = page.getByTestId("access-activity-table").getByRole("columnheader");
    for (const label of [
      "Activity",
      "Performed by",
      "Affected record",
      "Date",
      "Outcome",
    ]) {
      await expect(headers.getByText(label, { exact: true })).toBeVisible();
    }

    const rows = page.locator('[data-testid^="activity-row-"]');
    await expect(rows.first()).toContainText("Authentication settings changed");

    await page
      .getByTestId("activity-type-filter")
      .selectOption("Staff role assigned");
    await expect(rows.first()).toHaveAttribute(
      "data-activity-type",
      "Staff role assigned",
    );
    await page.getByTestId("activity-admin-filter").selectOption("Demo Operator");
    const adminFiltered = await rows.evaluateAll((elements) =>
      elements.every((element) =>
        (element.textContent ?? "").includes("Demo Operator"),
      ),
    );
    expect(adminFiltered).toBe(true);
    await page
      .getByTestId("activity-affected-filter")
      .selectOption("staff:staff_006");
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText("Amaka Nwosu");

    await page.getByTestId("activity-clear-filters").click();
    await page.getByTestId("activity-date-from").fill("2026-12-18");
    await page.getByTestId("activity-date-to").fill("2026-12-18");
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText("Authentication settings changed");

    await page.getByTestId("activity-clear-filters").click();
    await page
      .getByTestId("activity-affected-filter")
      .selectOption("staff:staff_034");
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toHaveAttribute("data-outcome", "failure");
    await expect(rows.first()).toContainText("Password reset initiated");

    await page.getByTestId("activity-clear-filters").click();
    await page.getByTestId("activity-search").fill("Role permissions updated");
    expect(await rows.count()).toBeGreaterThanOrEqual(2);
    const searchFiltered = await rows.evaluateAll((elements) =>
      elements.every((element) =>
        (element.textContent ?? "").includes("Role permissions updated"),
      ),
    );
    expect(searchFiltered).toBe(true);
  });

  test("staff details open in a right-side drawer and preserve directory state", async ({
    page,
  }) => {
    await openStaffList(page);
    const rows = page.locator('[data-testid^="staff-row-"]');

    // Preserve search, filters, sorting and pagination across open/close.
    await page.getByTestId("staff-2fa-filter").selectOption("not-enabled");
    await expect(page.getByTestId("staff-count")).toHaveText("11 staff");
    await page.getByRole("button", { name: "Staff", exact: true }).click();
    await page.getByRole("button", { name: "Next page" }).click();
    await expect(page.getByText("Page 2 of 2")).toBeVisible();
    const page2First = await rows.first().getAttribute("data-staff-name");
    const page2Second = await rows.nth(1).getAttribute("data-staff-name");
    expect(page2First).toBeTruthy();
    expect(page2Second).toBeTruthy();

    await openStaffDetailsFromRow(page, rows.first());
    await expect(page).toHaveURL(/\/user-management\/staff$/);
    const drawer = page.getByTestId("staff-detail-drawer");
    await expect(drawer).toBeVisible();
    await expect(
      drawer.getByRole("heading", { name: page2First ?? "", exact: true }),
    ).toBeVisible();
    await expect(page.getByTestId("staff-directory")).toBeVisible();

    const viewport = page.viewportSize();
    await expect
      .poll(async () => {
        const box = await drawer.boundingBox();
        return Math.abs(
          (box?.x ?? 0) + (box?.width ?? 0) - (viewport?.width ?? 0),
        );
      })
      .toBeLessThan(2);
    const drawerBox = await drawer.boundingBox();
    expect(drawerBox).not.toBeNull();
    expect(drawerBox?.width ?? 0).toBeGreaterThan(300);

    await page.getByRole("button", { name: "Close details" }).click();
    await expect(drawer).toHaveCount(0);
    await expect(page.getByTestId("staff-2fa-filter")).toHaveValue(
      "not-enabled",
    );
    await expect(page.getByText("Page 2 of 2")).toBeVisible();
    await expect(rows.first()).toHaveAttribute(
      "data-staff-name",
      page2First ?? "",
    );

    // Another staff member's View action updates the drawer content.
    await openStaffDetailsFromRow(page, rows.nth(1));
    await expect(drawer).toBeVisible();
    await expect(
      drawer.getByRole("heading", { name: page2Second ?? "", exact: true }),
    ).toBeVisible();
    await expect(drawer.getByTestId("staff-overview")).toContainText(
      page2Second ?? "",
    );
    await expect(drawer.getByTestId("staff-roles-access")).toBeVisible();
    await expect(drawer.getByTestId("staff-security")).toBeVisible();
    await expect(drawer.getByTestId("staff-activity")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(drawer).toHaveCount(0);
    await expect(rows.first()).toHaveAttribute(
      "data-staff-name",
      page2First ?? "",
    );

    // Search state is also preserved when the drawer closes.
    await page.getByTestId("staff-clear-filters").click();
    await page.getByTestId("staff-search").fill("Grace");
    await expect(rows).toHaveCount(1);
    await openStaffDetailsFromRow(page, rows.first());
    await expect(
      drawer.getByRole("heading", { name: "Grace Ominyi", exact: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Close details" }).click();
    await expect(drawer).toHaveCount(0);
    await expect(page.getByTestId("staff-search")).toHaveValue("Grace");
    await expect(rows).toHaveCount(1);

    // Switching between staff members refreshes the drawer details and state.
    await page.getByTestId("staff-search").fill("Amaka");
    await openStaffDetailsFromRow(page, rows.first());
    await expect(
      drawer.getByRole("heading", { name: "Amaka Nwosu", exact: true }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await page.getByTestId("staff-search").fill("Chinedu");
    await openStaffDetailsFromRow(page, rows.first());
    await expect(
      drawer.getByRole("heading", { name: "Chinedu Okafor", exact: true }),
    ).toBeVisible();
    await expect(drawer.getByTestId("staff-effective-count")).toContainText(
      "54",
    );
    await page.keyboard.press("Escape");
    await expect(drawer).toHaveCount(0);

    // Mobile drawer uses the full available width without overflow.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByTestId("staff-search").fill("Amaka");
    await openStaffDetailsFromRow(page, rows.first());
    await expect(drawer).toBeVisible();
    await expect
      .poll(async () => {
        const box = await drawer.boundingBox();
        return `${Math.round(box?.width ?? 0)}:${Math.round(box?.x ?? -1)}`;
      })
      .toBe("390:0");
    const mobileBox = await drawer.boundingBox();
    expect(Math.round(mobileBox?.width ?? 0)).toBe(390);
    expect(Math.round(mobileBox?.x ?? -1)).toBe(0);
    const mobileOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(mobileOverflow).toBe(false);
    await page.keyboard.press("Escape");
    await expect(drawer).toHaveCount(0);
  });

  test("stays inside narrow viewports across User Management pages", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await openWorkspace(page, "/user-management/staff");
    await expect(page.getByTestId("staff-directory")).toBeVisible();

    const routes = [
      "/user-management/staff",
      "/user-management/staff/staff_001",
      "/user-management/roles",
      "/user-management/roles/role_operations_officer",
      "/user-management/permission-categories",
      "/user-management/permissions",
      "/user-management/access-activity",
    ];

    for (const path of routes) {
      await page.goto(path);
      await expect(page.getByRole("banner")).toBeVisible();
      const hasOverflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      );
      expect(hasOverflow, `overflow at ${path}`).toBe(false);
    }
  });
});
