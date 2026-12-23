import { expect, test, type Page } from "@playwright/test";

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

async function openStaffViaNav(page: Page, name: string, id: string) {
  await navigateUserManagement(page, "Staff");
  await expect(page.getByTestId("staff-directory")).toBeVisible();
  await page.getByTestId("staff-search").fill(name);
  await page.getByTestId(`staff-row-${id}`).click();
  await expect(page.getByTestId("staff-detail")).toBeVisible();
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
    const drawerBox = await drawer.boundingBox();
    const viewport = page.viewportSize();
    expect(drawerBox).not.toBeNull();
    expect(
      Math.abs(
        (drawerBox?.x ?? 0) +
          (drawerBox?.width ?? 0) -
          (viewport?.width ?? 0),
      ),
    ).toBeLessThan(2);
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
    await rows.first().getByRole("button", { name: "View" }).click();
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

    await page.getByTestId("view-category-cat_loan_management_duplicate").click();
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

    await rows.first().getByRole("button", { name: "View" }).click();
    await expect(page).toHaveURL(/\/user-management\/staff$/);
    const drawer = page.getByTestId("staff-detail-drawer");
    await expect(drawer).toBeVisible();
    await expect(
      drawer.getByRole("heading", { name: page2First ?? "", exact: true }),
    ).toBeVisible();
    await expect(page.getByTestId("staff-directory")).toBeVisible();

    const viewport = page.viewportSize();
    const drawerBox = await drawer.boundingBox();
    expect(drawerBox).not.toBeNull();
    expect(
      Math.abs(
        (drawerBox?.x ?? 0) +
          (drawerBox?.width ?? 0) -
          (viewport?.width ?? 0),
      ),
    ).toBeLessThan(2);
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
    await rows.nth(1).getByRole("button", { name: "View" }).click();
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
    await rows.first().getByRole("button", { name: "View" }).click();
    await expect(
      drawer.getByRole("heading", { name: "Grace Ominyi", exact: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Close details" }).click();
    await expect(drawer).toHaveCount(0);
    await expect(page.getByTestId("staff-search")).toHaveValue("Grace");
    await expect(rows).toHaveCount(1);

    // Switching between staff members refreshes the drawer details and state.
    await page.getByTestId("staff-search").fill("Amaka");
    await rows.first().getByRole("button", { name: "View" }).click();
    await expect(
      drawer.getByRole("heading", { name: "Amaka Nwosu", exact: true }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await page.getByTestId("staff-search").fill("Chinedu");
    await rows.first().getByRole("button", { name: "View" }).click();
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
    await rows.first().getByRole("button", { name: "View" }).click();
    await expect(drawer).toBeVisible();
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
