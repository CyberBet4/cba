import { expect, test } from "@playwright/test";

import { openWorkspace, setThemeFromAccountMenu } from "./helpers";

test.describe("Notification centre", () => {
  test.beforeEach(async ({ page }) => {
    await openWorkspace(page, "/overview");
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  });

  test("shows unread state and mock notification content", async ({ page }) => {
    const trigger = page.getByRole("button", {
      name: "Notifications, 2 unread",
    });
    await expect(trigger).toBeVisible();

    await trigger.click();

    await expect(
      page.getByRole("heading", { name: "Notifications" }),
    ).toBeVisible();
    await expect(page.getByText("2 unread", { exact: true })).toBeVisible();
    await expect(
      page.getByRole("button", { name: /CBA workspace ready/ }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Staff profile uses prototype data/ }),
    ).toBeVisible();
    await expect(
      page.getByText(/Prototype notifications — mock data/),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /view all/i }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: /chat/i }),
    ).toHaveCount(0);
  });

  test("marks an individual notification as read", async ({ page }) => {
    await page.getByRole("button", { name: "Notifications, 2 unread" }).click();
    await page
      .getByRole("button", { name: /CBA workspace ready/ })
      .click();

    await expect(page.getByText("1 unread", { exact: true })).toBeVisible();
    await expect(
      page.getByRole("button", { name: /CBA workspace ready/ }),
    ).toHaveAttribute("data-read", "true");
    await expect(
      page.getByRole("button", { name: "Notifications, 1 unread" }),
    ).toBeVisible();
  });

  test("marks all notifications as read and updates the trigger", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Notifications, 2 unread" }).click();

    await page.getByRole("button", { name: "Mark all as read" }).click();

    await expect(page.getByText("All caught up")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Mark all as read" }),
    ).toBeDisabled();
    await expect(
      page.getByRole("button", { name: "Notifications" }),
    ).toBeVisible();

    const items = page.locator("[data-notification-id]");
    await expect(items).toHaveCount(4);
    for (let index = 0; index < 4; index += 1) {
      await expect(items.nth(index)).toHaveAttribute("data-read", "true");
    }
  });

  test("retains read state during interaction and after reload", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Notifications, 2 unread" }).click();
    await page.getByRole("button", { name: "Mark all as read" }).click();
    await expect(page.getByText("All caught up")).toBeVisible();

    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Notifications" }).click();
    await expect(page.getByText("All caught up")).toBeVisible();

    await page.reload();
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Notifications" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Notifications" }).click();
    await expect(page.getByText("All caught up")).toBeVisible();
  });

  test("supports keyboard open/close and outside-click dismissal", async ({
    page,
  }) => {
    const trigger = page.getByRole("button", { name: "Notifications, 2 unread" });
    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(
      page.getByRole("heading", { name: "Notifications" }),
    ).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(
      page.getByRole("heading", { name: "Notifications" }),
    ).toBeHidden();

    await trigger.click();
    await expect(
      page.getByRole("heading", { name: "Notifications" }),
    ).toBeVisible();
    await page.getByRole("heading", { name: "Dashboard" }).click();
    await expect(
      page.getByRole("heading", { name: "Notifications" }),
    ).toBeHidden();
  });

  test("renders correctly in dark theme", async ({ page }) => {
    await setThemeFromAccountMenu(page, "Dark");
    await expect(page.locator("html")).toHaveClass(/dark/);

    await page.getByRole("button", { name: "Notifications, 2 unread" }).click();
    await expect(
      page.getByRole("heading", { name: "Notifications" }),
    ).toBeVisible();
    await expect(page.getByText("2 unread", { exact: true })).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Mark all as read" }),
    ).toBeEnabled();
  });
});
