import { expect, test, type Page } from "@playwright/test";

import {
  enterOtp,
  fillDemoCredentials,
  submitSignIn,
} from "./helpers";

const html = (page: Page) => page.locator("html");

test.describe("Theme preferences", () => {
  test.use({ colorScheme: "light" });

  test("defaults to System and follows operating system changes", async ({
    page,
  }) => {
    await page.goto("/sign-in");

    await expect(
      page.getByRole("button", { name: "System theme" }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(html(page)).not.toHaveClass(/dark/);

    await page.emulateMedia({ colorScheme: "dark" });
    await expect(html(page)).toHaveClass(/dark/);

    await page.emulateMedia({ colorScheme: "light" });
    await expect(html(page)).not.toHaveClass(/dark/);
  });

  test("manual dark persists and ignores later system changes", async ({
    page,
  }) => {
    await page.goto("/sign-in");
    await page.getByRole("button", { name: "Dark theme" }).click();

    await expect(html(page)).toHaveClass(/dark/);
    await expect(
      page.getByRole("button", { name: "Dark theme" }),
    ).toHaveAttribute("aria-pressed", "true");

    await page.emulateMedia({ colorScheme: "light" });
    await expect(html(page)).toHaveClass(/dark/);

    await page.reload();
    await expect(html(page)).toHaveClass(/dark/);
  });

  test("manual light overrides a dark system and survives navigation", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/sign-in");

    await expect(html(page)).toHaveClass(/dark/);

    await page.getByRole("button", { name: "Light theme" }).click();
    await expect(html(page)).not.toHaveClass(/dark/);

    await page.emulateMedia({ colorScheme: "light" });
    await expect(html(page)).not.toHaveClass(/dark/);
    await page.emulateMedia({ colorScheme: "dark" });
    await expect(html(page)).not.toHaveClass(/dark/);

    await page.getByRole("link", { name: "Forgot password?" }).click();
    await expect(page).toHaveURL(/\/forgot-password$/);
    await expect(html(page)).not.toHaveClass(/dark/);

    await page.reload();
    await expect(html(page)).not.toHaveClass(/dark/);
    await expect(
      page.getByRole("button", { name: "Light theme" }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  test("can return from a manual choice to System", async ({ page }) => {
    await page.goto("/sign-in");
    await page.getByRole("button", { name: "Dark theme" }).click();
    await expect(html(page)).toHaveClass(/dark/);

    await page.getByRole("button", { name: "System theme" }).click();
    await expect(
      page.getByRole("button", { name: "System theme" }),
    ).toHaveAttribute("aria-pressed", "true");

    // The emulated system preference is light, so System resolves to light.
    await expect(html(page)).not.toHaveClass(/dark/);
  });

  test("keeps sign-in and OTP disabled states and verification working in dark theme", async ({
    page,
  }) => {
    await page.goto("/sign-in");
    await page.getByRole("button", { name: "Dark theme" }).click();
    await expect(html(page)).toHaveClass(/dark/);

    const submit = page.getByRole("button", { name: "Sign in", exact: true });
    await expect(submit).toBeDisabled();

    await fillDemoCredentials(page);
    await expect(submit).toBeEnabled();
    await submitSignIn(page);

    await expect(page).toHaveURL(/\/two-factor$/, { timeout: 5000 });
    await expect(
      page.getByRole("button", { name: "Verify code" }),
    ).toBeDisabled();

    await enterOtp(page, "123456");
    await expect(page.getByRole("button", { name: "Verifying…" })).toBeVisible();
    await expect(page).toHaveURL(/\/overview$/, { timeout: 5000 });

    await page
      .getByRole("button", { name: "Account menu for Demo Operator" })
      .click();
    await page.getByRole("menuitem", { name: "Sign Out" }).click();
    await expect(page).toHaveURL(/\/sign-in$/);
    await expect(html(page)).toHaveClass(/dark/);
  });
});
