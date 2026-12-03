import { expect, type Page } from "@playwright/test";

export const DEMO_EMAIL = "operations@payrep.ng";
export const DEMO_PASSWORD = "Cba-demo-2026";
export const DEMO_TOTP_CODE = "123456";
export const DEMO_RECOVERY_TOKEN = "demo-recovery-token";
export const DEMO_EXPIRED_RECOVERY_TOKEN = "expired-recovery-token";

/** Prototype mock instrumentation; see mock-auth-adapter.ts. */
const VERIFY_ATTEMPTS_KEY = "cba.prototype.mock.verify-attempts";

export async function openSignIn(page: Page) {
  await page.goto("/sign-in");
  await expect(
    page.getByRole("heading", { name: "Sign in to CBA" }),
  ).toBeVisible();
}

export async function fillDemoCredentials(page: Page) {
  await page.getByRole("button", { name: "Use demo credentials" }).click();
  await expect(page.getByLabel("Work email")).toHaveValue(DEMO_EMAIL);
  await expect(page.getByLabel("Password", { exact: true })).toHaveValue(
    DEMO_PASSWORD,
  );
}

export async function submitSignIn(page: Page) {
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}

export async function reachTwoFactor(page: Page) {
  await openSignIn(page);
  await fillDemoCredentials(page);
  await submitSignIn(page);

  await expect(page).toHaveURL(/\/two-factor$/, { timeout: 5000 });
  await expect(
    page.getByRole("heading", { name: "Verify your identity" }),
  ).toBeVisible();
}

export async function enterOtp(page: Page, code: string) {
  await page.getByLabel("Digit 1 of 6").fill(code);
}

export async function expectOtpValues(page: Page, code: string) {
  for (const [index, digit] of Array.from(code).entries()) {
    await expect(page.getByLabel(`Digit ${index + 1} of 6`)).toHaveValue(
      digit,
    );
  }
}

/** Enters a valid code; auto-verification should reach the workspace. */
export async function verifyOtp(page: Page, code = DEMO_TOTP_CODE) {
  await enterOtp(page, code);
  await expect(page).toHaveURL(/\/overview$/, { timeout: 5000 });
}

/**
 * Seeds the prototype session before navigation so shell tests do not need to
 * repeat the full sign-in flow. The sign-in/2FA specs still cover that flow.
 */
export async function seedMockSession(page: Page) {
  await page.addInitScript(() => {
    const issuedAt = Date.now();
    window.sessionStorage.setItem(
      "cba.prototype.session.v1",
      JSON.stringify({
        user: {
          id: "usr_mock_operations_01",
          email: "operations@payrep.ng",
          displayName: "Demo Operator",
          role: "Banking Operations",
        },
        token: "mock_shell_test",
        issuedAt: new Date(issuedAt).toISOString(),
        expiresAt: new Date(issuedAt + 12 * 60 * 60 * 1000).toISOString(),
      }),
    );
  });
}

export async function openWorkspace(page: Page, path = "/overview") {
  await seedMockSession(page);
  await page.goto(path);
}

export async function readVerifyAttempts(page: Page) {
  return page.evaluate(
    (key) => Number(window.sessionStorage.getItem(key) ?? "0"),
    VERIFY_ATTEMPTS_KEY,
  );
}

export async function reachResetPassword(page: Page, token: string) {
  await page.goto(`/reset-password?token=${token}`);
  await expect(
    page.getByRole("heading", { name: "Set a new password" }),
  ).toBeVisible({ timeout: 5000 });
}

export async function setThemeFromAccountMenu(
  page: Page,
  label: "Light" | "Dark" | "System",
) {
  await page
    .getByRole("button", { name: "Account menu for Demo Operator" })
    .click();
  const option = page.getByRole("menuitemradio", { name: label });
  await option.focus();
  await page.keyboard.press("Enter");
}
