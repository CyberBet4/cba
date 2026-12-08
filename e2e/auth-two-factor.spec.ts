import { expect, test } from "@playwright/test";

import {
  enterOtp,
  expectOtpValues,
  reachTwoFactor,
  readVerifyAttempts,
  verifyOtp,
} from "./helpers";

test.describe("Two-factor verification", () => {
  test("replaces sign-in with the verification view and illustration", async ({
    page,
  }) => {
    await reachTwoFactor(page);

    await expect(
      page.getByTestId("authenticator-illustration"),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Verify your identity" }),
    ).toBeVisible();
    await expect(
      page.getByText(
        "Open Google Authenticator on your registered device and enter the six-digit verification code to continue.",
      ),
    ).toBeVisible();
    await expect(page.getByLabel("Digit 1 of 6")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Verify code" }),
    ).toBeDisabled();
  });

  test("redirects direct access back to sign in", async ({ page }) => {
    await page.goto("/two-factor");
    await expect(page).toHaveURL(/\/sign-in$/, { timeout: 5000 });
  });

  test("auto-advances and verifies automatically after the sixth digit", async ({
    page,
  }) => {
    await reachTwoFactor(page);

    const first = page.getByLabel("Digit 1 of 6");
    await first.click();
    await page.keyboard.type("12345");

    await expectOtpValues(page, "12345");
    await expect(page.getByLabel("Digit 6 of 6")).toBeFocused();
    await expect(
      page.getByRole("button", { name: "Verify code" }),
    ).toBeDisabled();

    await page.keyboard.type("6");

    const submitting = page.getByRole("button", { name: "Verifying…" });
    await expect(submitting).toBeVisible();
    await expect(submitting).toBeDisabled();
    await expect(page).toHaveURL(/\/overview$/, { timeout: 5000 });
  });

  test("verifies automatically when a complete code is pasted", async ({
    page,
  }) => {
    await reachTwoFactor(page);

    await page.getByLabel("Digit 1 of 6").click();
    await page.evaluate(() => {
      const input = document.querySelector<HTMLInputElement>(
        'input[aria-label="Digit 1 of 6"]',
      );
      const data = new DataTransfer();
      data.setData("text/plain", "123456");
      input?.dispatchEvent(
        new ClipboardEvent("paste", {
          clipboardData: data,
          bubbles: true,
          cancelable: true,
        }),
      );
    });

    await expect(page.getByRole("button", { name: "Verifying…" })).toBeVisible();
    await expect(page).toHaveURL(/\/overview$/, { timeout: 5000 });
    expect(await readVerifyAttempts(page)).toBe(1);
  });

  test("supports auto-advance, backspace, and individual correction", async ({
    page,
  }) => {
    await reachTwoFactor(page);

    const first = page.getByLabel("Digit 1 of 6");
    await first.click();
    await page.keyboard.type("12345");
    await expectOtpValues(page, "12345");
    await expect(page.getByLabel("Digit 6 of 6")).toBeFocused();

    await page.keyboard.press("Backspace");
    await expect(page.getByLabel("Digit 5 of 6")).toHaveValue("");

    await page.keyboard.type("5");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.type("9");

    await expect(page.getByLabel("Digit 5 of 6")).toHaveValue("9");
    await expect(page.getByLabel("Digit 6 of 6")).toHaveValue("");
    await expect(
      page.getByRole("button", { name: "Verify code" }),
    ).toBeDisabled();
    await expect(page).toHaveURL(/\/two-factor$/);
  });

  test("rejects an invalid code, then allows correction and manual retry", async ({
    page,
  }) => {
    await reachTwoFactor(page);
    await enterOtp(page, "999999");

    const alert = page
      .getByRole("alert")
      .filter({ hasText: "Verification failed" });
    await expect(alert).toBeVisible({ timeout: 5000 });
    await expect(alert).toBeFocused();
    expect(await readVerifyAttempts(page)).toBe(1);

    // Editing one digit of a rejected complete code must not auto-submit.
    for (const [index, digit] of Array.from("123456").entries()) {
      await page.getByLabel(`Digit ${index + 1} of 6`).fill(digit);
    }
    await expect(page).toHaveURL(/\/two-factor$/);
    await expect(
      page.getByRole("button", { name: "Verify code" }),
    ).toBeEnabled();

    await page.getByRole("button", { name: "Verify code" }).click();
    await expect(page.getByRole("button", { name: "Verifying…" })).toBeDisabled();
    await expect(page).toHaveURL(/\/overview$/, { timeout: 5000 });
    expect(await readVerifyAttempts(page)).toBe(2);
  });

  test("does not issue a duplicate request while auto-verification is running", async ({
    page,
  }) => {
    await reachTwoFactor(page);
    await enterOtp(page, "999999");

    await expect(page.getByRole("button", { name: "Verifying…" })).toBeVisible();

    await page.evaluate(() => {
      const form = document.querySelector("form");
      form?.requestSubmit();
      form?.requestSubmit();
    });

    await expect(
      page.getByRole("alert").filter({ hasText: "Verification failed" }),
    ).toBeVisible({ timeout: 5000 });
    expect(await readVerifyAttempts(page)).toBe(1);
  });

  test("reports an expired authenticator code", async ({ page }) => {
    await reachTwoFactor(page);
    await enterOtp(page, "000000");

    await expect(
      page.getByRole("alert").filter({ hasText: "Code expired" }),
    ).toBeVisible({ timeout: 5000 });
    await expect(page).toHaveURL(/\/two-factor$/);
  });

  test("offers a back-to-sign-in path", async ({ page }) => {
    await reachTwoFactor(page);

    await page.getByRole("button", { name: "Back to sign in" }).click();
    await expect(page).toHaveURL(/\/sign-in$/);

    await page.goto("/two-factor");
    await expect(page).toHaveURL(/\/sign-in$/, { timeout: 5000 });
  });

  test("verifies successfully and lands in the workspace", async ({ page }) => {
    await reachTwoFactor(page);
    await verifyOtp(page);

    await expect(
      page.getByRole("heading", { name: "Dashboard" }),
    ).toBeVisible();
  });
});

test.describe("Two-factor verification on a narrow viewport", () => {
  test.use({ viewport: { width: 320, height: 720 } });

  test("keeps all six code inputs usable without overflow", async ({ page }) => {
    await reachTwoFactor(page);

    await expect(page.getByLabel("Digit 6 of 6")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Verify code" }),
    ).toBeDisabled();

    const hasHorizontalOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(hasHorizontalOverflow).toBe(false);
  });
});
