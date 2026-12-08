import { expect, test } from "@playwright/test";

import {
  DEMO_PASSWORD,
  fillDemoCredentials,
  openSignIn,
  submitSignIn,
  verifyOtp,
} from "./helpers";

test.describe("Sign in", () => {
  test.beforeEach(async ({ page }) => {
    await openSignIn(page);
  });

  test("renders accessible controls and starts with Sign in disabled", async ({
    page,
  }) => {
    await expect(
      page.getByRole("heading", { name: "Sign in to CBA" }),
    ).toBeVisible();
    await expect(page.getByLabel("Work email")).toBeVisible();
    await expect(page.getByLabel("Password", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Sign in" })).toBeDisabled();
    await expect(
      page.getByRole("link", { name: "Forgot password?" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Use demo credentials" }),
    ).toBeVisible();
  });

  test("enables Sign in only when the email and password are valid", async ({
    page,
  }) => {
    const submit = page.getByRole("button", { name: "Sign in", exact: true });
    const email = page.getByLabel("Work email");
    const password = page.getByLabel("Password", { exact: true });

    await expect(submit).toBeDisabled();

    await email.fill("not-an-email");
    await password.fill("long-enough-password");
    await expect(submit).toBeDisabled();

    await email.fill("operator@payrep.ng");
    await password.fill("short");
    await expect(submit).toBeDisabled();

    await password.fill("long-enough-password");
    await expect(submit).toBeEnabled();

    await email.fill("");
    await expect(submit).toBeDisabled();
  });

  test("shows validation only after the user leaves the field", async ({
    page,
  }) => {
    const email = page.getByLabel("Work email");
    const password = page.getByLabel("Password", { exact: true });

    await expect(
      page.getByText("Enter a valid email address."),
    ).toHaveCount(0);
    await expect(
      page.getByText("Use at least 8 characters."),
    ).toHaveCount(0);

    await email.fill("not-an-email");
    await expect(
      page.getByText("Enter a valid email address."),
    ).toHaveCount(0);

    await password.click();
    await expect(
      page.getByText("Enter a valid email address."),
    ).toBeVisible();

    await password.fill("short");
    await email.click();
    await expect(
      page.getByText("Use at least 8 characters."),
    ).toBeVisible();
  });

  test("toggles password visibility", async ({ page }) => {
    const password = page.getByLabel("Password", { exact: true });
    await password.fill("prototype-secret");

    await expect(password).toHaveAttribute("type", "password");

    await page.getByRole("button", { name: "Show password" }).click();
    await expect(password).toHaveAttribute("type", "text");
    await expect(password).toHaveValue("prototype-secret");

    await page.getByRole("button", { name: "Hide password" }).click();
    await expect(password).toHaveAttribute("type", "password");
  });

  test("shows a loading state and then an invalid credentials error", async ({
    page,
  }) => {
    await page.getByLabel("Work email").fill("unknown@payrep.ng");
    await page
      .getByLabel("Password", { exact: true })
      .fill("incorrect-password");

    await expect(
      page.getByRole("button", { name: "Sign in", exact: true }),
    ).toBeEnabled();
    await submitSignIn(page);

    const submit = page.getByRole("button", { name: "Signing in…" });
    await expect(submit).toBeVisible();
    await expect(submit).toBeDisabled();

    const alert = page
      .getByRole("alert")
      .filter({ hasText: "Unable to sign in" });
    await expect(alert).toBeVisible();
    await expect(alert).toBeFocused();
    await expect(page).toHaveURL(/\/sign-in$/);

    await page.getByRole("button", { name: "Dismiss error" }).click();
    await expect(alert).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Sign in" })).toBeFocused();
  });

  test("reports a locked account distinctly", async ({ page }) => {
    await page.getByLabel("Work email").fill("locked@payrep.ng");
    await page.getByLabel("Password", { exact: true }).fill(DEMO_PASSWORD);

    await submitSignIn(page);

    await expect(
      page.getByRole("alert").filter({ hasText: "Account locked" }),
    ).toBeVisible();
  });

  test("completes the full sign-in and auto-verified 2FA journey, then signs out", async ({
    page,
  }) => {
    await fillDemoCredentials(page);

    const submit = page.getByRole("button", { name: "Sign in", exact: true });
    await expect(submit).toBeEnabled();
    await submitSignIn(page);

    await expect(page.getByRole("button", { name: "Signing in…" })).toBeDisabled();
    await expect(page).toHaveURL(/\/two-factor$/, { timeout: 5000 });
    await expect(
      page.getByRole("heading", { name: "Verify your identity" }),
    ).toBeVisible();

    await verifyOtp(page);

    await expect(
      page.getByRole("heading", { name: "Dashboard" }),
    ).toBeVisible();
    await expect(page.getByTestId("dashboard-kpi-transactions")).toBeVisible();

    await page
      .getByRole("button", { name: "Account menu for Demo Operator" })
      .click();
    await page.getByRole("menuitem", { name: "Sign Out" }).click();
    await expect(page).toHaveURL(/\/sign-in$/);
    await expect(
      page.getByRole("heading", { name: "Sign in to CBA" }),
    ).toBeVisible();
  });

  test("persists the session after 2FA when 'keep me signed in' is selected", async ({
    page,
  }) => {
    await page
      .getByRole("checkbox", { name: "Keep me signed in on this device" })
      .click();
    await fillDemoCredentials(page);
    await submitSignIn(page);

    await expect(page).toHaveURL(/\/two-factor$/, { timeout: 5000 });
    await verifyOtp(page);

    const stored = await page.evaluate(() =>
      window.localStorage.getItem("cba.prototype.session.v1"),
    );
    expect(stored).not.toBeNull();
  });
});

test.describe("Sign in on a narrow viewport", () => {
  test.use({ viewport: { width: 320, height: 720 } });

  test("does not overflow horizontally and keeps the form usable", async ({
    page,
  }) => {
    await page.goto("/sign-in");

    await expect(page.getByLabel("Work email")).toBeVisible();
    await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Sign in" })).toBeDisabled();

    const hasHorizontalOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(hasHorizontalOverflow).toBe(false);
  });
});
