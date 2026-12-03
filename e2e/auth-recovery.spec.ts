import { expect, test } from "@playwright/test";

import {
  DEMO_EXPIRED_RECOVERY_TOKEN,
  DEMO_RECOVERY_TOKEN,
  reachResetPassword,
} from "./helpers";

const VALID_PASSWORD = "Cba-New-Password-2026!";

test.describe("Password recovery", () => {
  test("validates empty and malformed email addresses", async ({ page }) => {
    await page.goto("/forgot-password");
    await expect(
      page.getByRole("heading", { name: "Forgot your password?" }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Send recovery instructions" }).click();
    await expect(page.getByText("Enter your work email.")).toBeVisible();
    await expect(page.getByLabel("Work email")).toBeFocused();

    await page.getByLabel("Work email").fill("not-an-email");
    await page.getByRole("button", { name: "Send recovery instructions" }).click();
    await expect(page.getByText("Enter a valid email address.")).toBeVisible();
  });

  test("shows a neutral confirmation for an unknown email", async ({ page }) => {
    await page.goto("/forgot-password");
    await page.getByLabel("Work email").fill("unknown@payrep.ng");

    await page.getByRole("button", { name: "Send recovery instructions" }).click();

    await expect(
      page.getByRole("heading", { name: "Check your email" }),
    ).toBeVisible({ timeout: 5000 });
    await expect(page.getByText(/u•+@payrep\.ng/)).toBeVisible();
    await expect(
      page.getByText(/we do not confirm whether an email address is registered/i),
    ).toBeVisible();
  });

  test("resends recovery instructions and confirms the action", async ({
    page,
  }) => {
    await page.goto("/forgot-password");
    await page.getByLabel("Work email").fill("operations@payrep.ng");
    await page.getByRole("button", { name: "Send recovery instructions" }).click();
    await expect(
      page.getByRole("heading", { name: "Check your email" }),
    ).toBeVisible({ timeout: 5000 });

    await page.getByRole("button", { name: "Resend recovery email" }).click();
    const resending = page.getByRole("button", { name: "Resending…" });
    await expect(resending).toBeVisible();
    await expect(resending).toBeDisabled();

    await expect(
      page.getByText("Recovery instructions have been sent again."),
    ).toBeVisible({ timeout: 5000 });
  });

  test("shows a network error without leaving the form", async ({ page }) => {
    await page.goto("/forgot-password");
    await page.getByLabel("Work email").fill("offline@payrep.ng");
    await page.getByRole("button", { name: "Send recovery instructions" }).click();

    await expect(
      page.getByRole("alert").filter({ hasText: "Service unavailable" }),
    ).toBeVisible({ timeout: 5000 });
    await expect(
      page.getByRole("heading", { name: "Forgot your password?" }),
    ).toBeVisible();
  });

  test("opens a valid recovery link and enforces the documented policy", async ({
    page,
  }) => {
    await reachResetPassword(page, DEMO_RECOVERY_TOKEN);

    await expect(
      page.getByText(/Resetting access for o•+@payrep\.ng/),
    ).toBeVisible();
    await expect(page.getByText("At least 12 characters")).toBeVisible();

    await page.getByLabel("New password", { exact: true }).fill("short");
    await page.getByLabel("Confirm new password").fill("short");
    await page.getByRole("button", { name: "Update password" }).click();

    await expect(page.getByText("Use at least 12 characters.")).toBeVisible();
    await expect(page.getByLabel("New password", { exact: true })).toBeFocused();

    await page.getByLabel("New password", { exact: true }).fill(VALID_PASSWORD);
    await page
      .getByLabel("Confirm new password")
      .fill("Cba-New-Password-2027!");
    await page.getByRole("button", { name: "Update password" }).click();

    await expect(page.getByText("Passwords do not match.")).toBeVisible();
    await expect(page).toHaveURL(/\/reset-password/);
  });

  test("updates the password after the reset service confirms", async ({
    page,
  }) => {
    await reachResetPassword(page, DEMO_RECOVERY_TOKEN);

    await page.getByLabel("New password", { exact: true }).fill(VALID_PASSWORD);
    await page.getByLabel("Confirm new password").fill(VALID_PASSWORD);

    await expect(
      page.locator("li", { hasText: "At least 12 characters" }),
    ).toHaveClass(/text-success/);

    await page.getByRole("button", { name: "Update password" }).click();

    const updating = page.getByRole("button", { name: "Updating password…" });
    await expect(updating).toBeVisible();
    await expect(updating).toBeDisabled();

    const heading = page.getByRole("heading", { name: "Password updated" });
    await expect(heading).toBeVisible({ timeout: 5000 });
    await expect(heading).toBeFocused();

    await page.getByRole("link", { name: "Return to sign in" }).click();
    await expect(page).toHaveURL(/\/sign-in$/);
  });

  test("toggles both new-password visibility controls", async ({ page }) => {
    await reachResetPassword(page, DEMO_RECOVERY_TOKEN);

    const password = page.getByLabel("New password", { exact: true });
    const confirmation = page.getByLabel("Confirm new password");

    await password.fill("visible-secret");
    await page.getByRole("button", { name: "Show new password" }).click();
    await expect(password).toHaveAttribute("type", "text");

    await page
      .getByRole("button", { name: "Show password confirmation" })
      .click();
    await expect(confirmation).toHaveAttribute("type", "text");
  });

  test("handles an expired recovery link", async ({ page }) => {
    await page.goto(
      `/reset-password?token=${DEMO_EXPIRED_RECOVERY_TOKEN}`,
    );

    await expect(
      page.getByRole("heading", { name: "Recovery link expired" }),
    ).toBeVisible({ timeout: 5000 });

    await page
      .getByRole("link", { name: "Request a new recovery email" })
      .click();
    await expect(page).toHaveURL(/\/forgot-password$/);
  });

  test("handles an invalid or missing recovery token", async ({ page }) => {
    await page.goto("/reset-password?token=not-a-real-token");
    await expect(
      page.getByRole("heading", { name: "Recovery link is invalid" }),
    ).toBeVisible({ timeout: 5000 });

    await page.goto("/reset-password");
    await expect(
      page.getByRole("heading", { name: "Recovery link is invalid" }),
    ).toBeVisible();
  });

  test("returns to sign in from the recovery request", async ({ page }) => {
    await page.goto("/forgot-password");
    await page.getByRole("link", { name: "Back to sign in" }).click();
    await expect(page).toHaveURL(/\/sign-in$/);
  });
});

test.describe("Password recovery on a narrow viewport", () => {
  test.use({ viewport: { width: 320, height: 720 } });

  test("keeps the request and reset forms usable", async ({ page }) => {
    await page.goto("/forgot-password");
    await expect(page.getByLabel("Work email")).toBeVisible();

    await reachResetPassword(page, DEMO_RECOVERY_TOKEN);
    await expect(page.getByLabel("New password", { exact: true })).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(hasHorizontalOverflow).toBe(false);
  });
});
