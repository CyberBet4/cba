import { expect, test } from "@playwright/test";

import { openWorkspace, setThemeFromAccountMenu } from "./helpers";

test.describe("Application shell and navigation", () => {
  test.beforeEach(async ({ page }) => {
    await openWorkspace(page, "/overview");
    await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
  });

  test("renders the sidebar hierarchy, breadcrumbs and module shortcuts", async ({
    page,
  }) => {
    const primaryNav = page.getByRole("navigation", { name: "Primary" });

    await expect(primaryNav).toBeVisible();
    for (const label of [
      "Workspace",
      "Operations",
      "Financial Operations",
      "Insights",
      "Configuration",
    ]) {
      await expect(primaryNav.getByText(label, { exact: true })).toBeVisible();
    }

    for (const label of [
      "Customer Management",
      "Device Management",
      "Accounting",
      "Reports",
      "System",
    ]) {
      await expect(
        primaryNav.getByRole("button", { name: label }),
      ).toBeVisible();
    }

    await expect(
      primaryNav.getByRole("link", { name: "Overview" }),
    ).toHaveAttribute("aria-current", "page");

    const breadcrumb = page.getByRole("navigation", { name: "Breadcrumb" });
    await expect(breadcrumb).toContainText("Workspace");
    await expect(breadcrumb).toContainText("Overview");

    const modules = page.getByRole("region", { name: "Application modules" });
    await expect(modules).toBeVisible();
    await expect(
      modules.getByRole("link", { name: /Customer Management/ }),
    ).toBeVisible();
    await expect(
      modules.getByRole("link", { name: /Device Management/ }),
    ).toBeVisible();
    await expect(modules.getByRole("link", { name: /Accounting/ })).toBeVisible();
    await expect(modules.getByRole("link", { name: /Reports/ })).toBeVisible();
    await expect(modules.getByRole("link", { name: /System/ })).toBeVisible();
    await expect(modules.getByText("Access pending QA")).toHaveCount(2);

    await expect(
      page.getByRole("button", { name: "Open navigation" }),
    ).toBeHidden();
    await expect(
      page.getByRole("button", { name: "Collapse sidebar" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Dark theme" }),
    ).toHaveCount(0);
  });

  test("expands nested menus and tracks active parent and child routes", async ({
    page,
  }) => {
    const group = page.getByRole("button", { name: "Customer Management" });
    await expect(group).toHaveAttribute("aria-expanded", "false");
    await expect(
      page.getByRole("navigation", { name: "Primary" }).getByRole("link", {
        name: "Customers",
      }),
    ).toHaveCount(0);

    await group.click();
    await expect(group).toHaveAttribute("aria-expanded", "true");

    const customersLink = page
      .getByRole("navigation", { name: "Primary" })
      .getByRole("link", { name: "Customers" });
    await expect(customersLink).toBeVisible();
    await customersLink.click();

    await expect(page).toHaveURL(/\/customers$/);
    await expect(
      page.getByRole("heading", { name: "Customers" }),
    ).toBeVisible();
    await expect(group).toHaveAttribute("aria-expanded", "true");
    await expect(customersLink).toHaveAttribute("aria-current", "page");
    await expect(
      page.getByRole("navigation", { name: "Breadcrumb" }),
    ).toContainText("Customer Management");

    await group.click();
    await expect(group).toHaveAttribute("aria-expanded", "false");
  });

  test("supports collapsed and expanded sidebar modes", async ({ page }) => {
    const sidebar = page.locator("#app-sidebar");

    await expect(sidebar).toHaveAttribute("data-collapsed", "false");
    await expect(
      sidebar.getByText("Workspace", { exact: true }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Collapse sidebar" }).click();
    await expect(page.getByRole("button", { name: "Expand sidebar" })).toBeVisible();
    await expect(sidebar).toHaveAttribute("data-collapsed", "true");
    await expect(
      page.locator("#app-sidebar").getByText("Workspace", { exact: true }),
    ).toHaveCount(0);

    await page
      .getByRole("navigation", { name: "Primary" })
      .getByRole("button", { name: "Accounting" })
      .click();
    await expect(page.getByRole("button", { name: "Collapse sidebar" })).toBeVisible();
    await expect(sidebar).toHaveAttribute("data-collapsed", "false");
    await expect(
      page
        .getByRole("navigation", { name: "Primary" })
        .getByRole("link", { name: "Postings" }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Collapse sidebar" }).click();
    await page.getByRole("button", { name: "Expand sidebar" }).click();
    await expect(sidebar).toHaveAttribute("data-collapsed", "false");
  });

  test("uses the account menu for profile access and sign out", async ({
    page,
  }) => {
    const trigger = page.getByRole("button", {
      name: "Account menu for Demo Operator",
    });

    await trigger.click();
    await expect(page.getByRole("menuitem", { name: "My Profile" })).toBeVisible();
    await expect(page.getByRole("menuitem", { name: "Sign Out" })).toBeVisible();
    await page.getByRole("menuitem", { name: "My Profile" }).click();

    await expect(page).toHaveURL(/\/profile$/);
    await expect(
      page.getByRole("heading", { name: "Staff Profile" }),
    ).toBeVisible();

    await page
      .getByRole("button", { name: "Account menu for Demo Operator" })
      .click();
    await page.getByRole("menuitem", { name: "Sign Out" }).click();

    await expect(page).toHaveURL(/\/sign-in$/);
    await expect(
      page.getByRole("heading", { name: "Sign in to CBA" }),
    ).toBeVisible();
    expect(
      await page.evaluate(() =>
        window.sessionStorage.getItem("cba.prototype.session.v1"),
      ),
    ).toBeNull();
  });

  test("redirects the legacy dashboard path to the overview", async ({
    page,
  }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/overview$/);
    await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
  });

  test("keeps theme selection in the account menu and persists it", async ({
    page,
  }) => {
    const html = page.locator("html");

    await expect(
      page.getByRole("button", { name: "Dark theme" }),
    ).toHaveCount(0);

    await setThemeFromAccountMenu(page, "Dark");
    await expect(html).toHaveClass(/dark/);

    await page.reload();
    await expect(html).toHaveClass(/dark/);
    await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();

    await page
      .getByRole("button", { name: "Account menu for Demo Operator" })
      .click();
    await expect(
      page.getByRole("menuitemradio", { name: "Dark" }),
    ).toHaveAttribute("aria-checked", "true");

    const lightOption = page.getByRole("menuitemradio", { name: "Light" });
    await lightOption.focus();
    await page.keyboard.press("Enter");
    await expect(html).not.toHaveClass(/dark/);

    await page
      .getByRole("button", { name: "Account menu for Demo Operator" })
      .click();
    await expect(
      page.getByRole("menuitemradio", { name: "Light" }),
    ).toHaveAttribute("aria-checked", "true");
    const systemOption = page.getByRole("menuitemradio", { name: "System" });
    await systemOption.focus();
    await page.keyboard.press("Enter");

    await expect(html).not.toHaveClass(/dark/);
  });

  test("keeps a solid header fixed above scrolling content and aligned with the sidebar", async ({
    page,
  }) => {
    const header = page.getByRole("banner");
    const heading = page.getByRole("heading", { name: "Overview" });

    await expect(header).toBeVisible();
    await expect(header).toHaveCSS("background-color", "rgb(255, 255, 255)");

    const headerBox = await header.boundingBox();
    const headingBox = await heading.boundingBox();
    expect(headerBox).not.toBeNull();
    expect(headingBox).not.toBeNull();
    if (headerBox && headingBox) {
      expect(headerBox.x).toBeCloseTo(256, 0);
      expect(headingBox.y).toBeGreaterThanOrEqual(
        headerBox.y + headerBox.height,
      );
    }

    await page.setViewportSize({ width: 1280, height: 500 });
    await page.evaluate(() => window.scrollTo(0, 420));
    await expect
      .poll(async () => (await header.boundingBox())?.y)
      .toBe(0);

    await page.getByRole("button", { name: "Collapse sidebar" }).click();
    await expect
      .poll(async () => (await header.boundingBox())?.x)
      .toBeCloseTo(76, 0);

    await setThemeFromAccountMenu(page, "Dark");
    await expect(page.locator("html")).toHaveClass(/dark/);
    await expect(header).toHaveCSS("background-color", "rgb(14, 24, 36)");
  });
});

test.describe("Application shell on mobile", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test.beforeEach(async ({ page }) => {
    await openWorkspace(page, "/overview");
    await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
  });

  test("opens the navigation drawer, navigates and closes it", async ({
    page,
  }) => {
    await expect(
      page.getByRole("button", { name: "Open navigation" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Collapse sidebar" }),
    ).toBeHidden();

    await page.getByRole("button", { name: "Open navigation" }).click();
    const dialog = page.getByRole("dialog", { name: "Navigation" });
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole("link", { name: "Overview", exact: true }),
    ).toHaveAttribute("aria-current", "page");

    await dialog.getByRole("button", { name: "Customer Management" }).click();
    await dialog.getByRole("link", { name: "Customers" }).click();

    await expect(page).toHaveURL(/\/customers$/);
    await expect(dialog).toBeHidden();
    await expect(
      page.getByRole("heading", { name: "Customers" }),
    ).toBeVisible();
  });

  test("closes the drawer with Escape and its close control", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Open navigation" }).click();
    const dialog = page.getByRole("dialog", { name: "Navigation" });
    await expect(dialog).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();

    await page.getByRole("button", { name: "Open navigation" }).click();
    await expect(dialog).toBeVisible();
    await page.getByRole("button", { name: "Close navigation" }).click();
    await expect(dialog).toBeHidden();
  });

  test("switches theme from the mobile account menu", async ({ page }) => {
    await setThemeFromAccountMenu(page, "Dark");
    await expect(page.locator("html")).toHaveClass(/dark/);

    await page.getByRole("button", { name: "Notifications, 2 unread" }).click();
    await expect(
      page.getByRole("heading", { name: "Notifications" }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(
      page.getByRole("heading", { name: "Notifications" }),
    ).toBeHidden();
  });
});

test.describe("Staff profile", () => {
  test.beforeEach(async ({ page }) => {
    await openWorkspace(page, "/profile");
    await expect(
      page.getByRole("heading", { name: "Staff Profile" }),
    ).toBeVisible();
  });

  test("shows the observed staff profile structure with labelled mock data", async ({
    page,
  }) => {
    await expect(
      page.getByRole("heading", { name: "Demo Operator" }),
    ).toBeVisible();
    await expect(page.getByText("operations@payrep.ng")).toBeVisible();
    await expect(page.getByText("Staff account", { exact: true })).toBeVisible();
    await expect(page.getByText("Prototype data")).toBeVisible();

    const progress = page.getByRole("progressbar", {
      name: "Profile completion",
    });
    await expect(progress).toHaveAttribute("aria-valuenow", "72");

    await expect(page.getByText("Total tickets")).toBeVisible();
    await expect(page.getByText("Today's tickets")).toBeVisible();
    await expect(
      page.getByText(/Profile completion and ticket counts are placeholder/),
    ).toBeVisible();

    await expect(page.getByRole("tab", { name: "Tickets" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(page.getByRole("tab", { name: "Activity Logs" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Loans" })).toBeVisible();
    await expect(
      page.getByText("Ticket list is not connected"),
    ).toBeVisible();

    await page.getByRole("tab", { name: "Activity Logs" }).click();
    await expect(
      page.getByText("Activity logs are not connected"),
    ).toBeVisible();

    const loansTab = page.getByRole("tab", { name: "Loans" });
    await loansTab.focus();
    await page.keyboard.press("ArrowLeft");
    await expect(page.getByRole("tab", { name: "Activity Logs" })).toBeFocused();
    await expect(
      page.getByRole("tab", { name: "Activity Logs" }),
    ).toHaveAttribute("aria-selected", "true");
  });

  test("keeps profile editing on a separate placeholder route", async ({
    page,
  }) => {
    await page.getByRole("link", { name: "Edit profile" }).click();

    await expect(page).toHaveURL(/\/profile\/edit$/);
    await expect(
      page.getByRole("heading", { name: "Edit Profile" }),
    ).toBeVisible();
    await expect(
      page.getByText("Profile editing awaits validation"),
    ).toBeVisible();
    await expect(
      page.getByRole("navigation", { name: "Breadcrumb" }),
    ).toContainText("Staff Profile");

    await page.getByRole("link", { name: "Back to staff profile" }).click();
    await expect(page).toHaveURL(/\/profile$/);
  });
});

test.describe("Module route foundations", () => {
  test.beforeEach(async ({ page }) => {
    await openWorkspace(page, "/overview");
    await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
  });

  test("all proposed module routes render a structural placeholder", async ({
    page,
  }) => {
    const routes = [
      { path: "/customers", title: "Customers", accessPending: true },
      { path: "/devices", title: "Devices", accessPending: false },
      { path: "/devices/models", title: "Device Models", accessPending: false },
      { path: "/accounting/postings", title: "Postings", accessPending: false },
      {
        path: "/accounting/unaccounted-transactions",
        title: "Unaccounted Transactions",
        accessPending: false,
      },
      { path: "/system/branding", title: "Branding", accessPending: false },
    ];

    for (const route of routes) {
      await page.goto(route.path);
      await expect(
        page.getByRole("heading", { name: route.title }),
      ).toBeVisible();
      await expect(page.getByText("Module foundation only")).toBeVisible();
      await expect(
        page.getByRole("link", { name: "Back to overview" }),
      ).toBeVisible();

      if (route.accessPending) {
        await expect(
          page.getByText("Access is awaiting validation"),
        ).toBeVisible();
      } else {
        await expect(
          page.getByText("Access is awaiting validation"),
        ).toHaveCount(0);
      }
    }

    await page.goto("/devices/models");
    await expect(
      page.getByRole("navigation", { name: "Primary" }).getByText(
        "Device Models",
      ),
    ).toHaveCount(0);
  });

  test("renders the Transaction Reports prototype instead of a placeholder", async ({
    page,
  }) => {
    await page.goto("/reports/transactions");

    await expect(
      page.getByRole("heading", { name: "Transaction Reports" }),
    ).toBeVisible();
    await expect(
      page.getByText("Illustrative data", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByTestId("transaction-overview"),
    ).toBeVisible({ timeout: 8000 });
    await expect(page.getByText("Module foundation only")).toHaveCount(0);
  });

  test("shows the full breadcrumb and active nested route", async ({ page }) => {
    await page.goto("/accounting/postings");

    const breadcrumb = page.getByRole("navigation", { name: "Breadcrumb" });
    await expect(breadcrumb).toContainText("Financial Operations");
    await expect(breadcrumb).toContainText("Accounting");
    await expect(breadcrumb).toContainText("Postings");

    const primary = page.getByRole("navigation", { name: "Primary" });
    await expect(
      primary.getByRole("button", { name: "Accounting" }),
    ).toHaveAttribute("aria-expanded", "true");
    await expect(
      primary.getByRole("link", { name: "Postings" }),
    ).toHaveAttribute("aria-current", "page");
  });
});

test.describe("Unauthenticated access", () => {
  test("redirects a protected route to sign in", async ({ page }) => {
    await page.goto("/overview");
    await expect(page).toHaveURL(/\/sign-in$/, { timeout: 5000 });
    await expect(
      page.getByRole("heading", { name: "Sign in to CBA" }),
    ).toBeVisible();
  });
});

test.describe("Application shell responsiveness", () => {
  test("keeps the shell inside the viewport at mobile and tablet widths", async ({
    page,
  }) => {
    await openWorkspace(page, "/overview");
    await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();

    for (const width of [320, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.waitForTimeout(150);

      const hasHorizontalOverflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      );
      expect(hasHorizontalOverflow, `overflow at ${width}px`).toBe(false);
    }

    await page.setViewportSize({ width: 768, height: 900 });
    await expect(
      page.getByRole("button", { name: "Collapse sidebar" }),
    ).toBeVisible();
    await expect(page.locator("#app-sidebar")).toBeVisible();

    await page.setViewportSize({ width: 320, height: 720 });
    await expect(
      page.getByRole("button", { name: "Open navigation" }),
    ).toBeVisible();
    await expect(page.locator("#app-sidebar")).toBeHidden();
  });

  test("keeps profile and module routes inside a 320px viewport", async ({
    page,
  }) => {
    await openWorkspace(page, "/overview");
    await page.setViewportSize({ width: 320, height: 720 });

    const routes = [
      "/profile",
      "/profile/edit",
      "/customers",
      "/devices",
      "/devices/models",
      "/accounting/postings",
      "/accounting/unaccounted-transactions",
      "/reports/transactions",
      "/system/branding",
    ];

    for (const path of routes) {
      await page.goto(path);
      await expect(page.getByRole("banner")).toBeVisible();

      const hasHorizontalOverflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      );
      expect(hasHorizontalOverflow, `overflow at ${path}`).toBe(false);
    }
  });
});
