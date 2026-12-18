import { expect, test, type Page } from "@playwright/test";

import { openWorkspace } from "./helpers";

async function openKyc(page: Page, customerId = "cus_1001") {
  await openWorkspace(page, `/customers/${customerId}`);
  await expect(page.getByTestId("customer-profile")).toBeVisible({
    timeout: 10000,
  });
  await page.getByTestId("customer-tab-kyc").click();
  await expect(page.getByTestId("kyc-tab")).toBeVisible();
}

test.describe("Customer Details — BVN/NIN update and manual verification lookup", () => {
  test("shows visible Update/Add buttons and preserves existing Actions dropdown", async ({
    page,
  }) => {
    await openKyc(page, "cus_1001");

    const updateBvn = page.getByTestId("kyc-update-bvn");
    const updateNin = page.getByTestId("kyc-update-nin");
    await expect(updateBvn).toBeVisible();
    await expect(updateBvn).toHaveText("Update BVN");
    await expect(updateNin).toBeVisible();
    await expect(updateNin).toHaveText("Update NIN");
    await expect(page.getByTestId("kyc-actions-bvn")).toBeVisible();

    // Existing actions remain in the dropdown.
    await page.getByTestId("kyc-actions-bvn").click();
    await expect(
      page.getByRole("menuitem", { name: "View Verification Details" }),
    ).toBeVisible();
    await expect(
      page.getByRole("menuitem", { name: "View Lookup History" }),
    ).toBeVisible();
    await expect(
      page.getByRole("menuitem", { name: "View Reset History" }),
    ).toBeVisible();
    await expect(
      page.getByRole("menuitem", { name: "Reset Verification Limit" }),
    ).toBeVisible();
    await page.keyboard.press("Escape");

    // Missing identifiers show Add actions.
    await openKyc(page, "cus_1004");
    const addBvn = page.getByTestId("kyc-update-bvn");
    const addNin = page.getByTestId("kyc-update-nin");
    await expect(addBvn).toBeVisible();
    await expect(addBvn).toHaveText("Add BVN");
    await expect(addNin).toHaveText("Add NIN");
    await expect(page.getByTestId("kyc-masked-bvn")).toHaveText("Not provided");
    await expect(page.getByTestId("kyc-masked-nin")).toHaveText("Not provided");

    await addBvn.click();
    const dialog = page.getByTestId("kyc-verify-dialog");
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole("heading", { name: "Add BVN" }),
    ).toBeVisible();
    await expect(page.getByTestId("kyc-verify-customer")).toContainText(
      "Tunde Ibrahim",
    );
    await expect(page.getByTestId("kyc-verify-customer")).toContainText(
      "cus_1004",
    );
    await expect(dialog).toContainText(
      "Enter the customer's identifier and verify.",
    );
    await expect(page.getByTestId("kyc-verify-attempts")).toHaveText(
      "0 of 3 attempts used · 3 remaining",
    );
    await expect(page.getByTestId("kyc-verify-identifier")).toHaveValue("");
    await expect(page.getByTestId("kyc-verify-submit")).toHaveText("Verify");
    await page.getByTestId("kyc-verify-cancel").click();
    await expect(dialog).toHaveCount(0);

    await addNin.click();
    await expect(
      page
        .getByTestId("kyc-verify-dialog")
        .getByRole("heading", { name: "Add NIN" }),
    ).toBeVisible();
    await expect(page.getByTestId("kyc-verify-identifier")).toHaveValue("");
    await page.getByTestId("kyc-verify-cancel").click();
  });

  test("updates BVN with validation, loading, success attribution and preserved history", async ({
    page,
  }) => {
    await openKyc(page, "cus_1001");

    await page.getByTestId("kyc-update-bvn").click();
    const dialog = page.getByTestId("kyc-verify-dialog");
    await expect(
      dialog.getByRole("heading", { name: "Update BVN" }),
    ).toBeVisible();
    await expect(page.getByTestId("kyc-verify-customer")).toContainText(
      "Adaeze Okafor",
    );
    await expect(page.getByTestId("kyc-verify-identifier")).toHaveValue(
      "22200000901",
    );
    await expect(page.getByTestId("kyc-verify-attempts")).toHaveText(
      "2 of 3 attempts used · 1 remaining",
    );
    await expect(dialog).not.toContainText("Simulated verification");
    await expect(dialog).not.toContainText("identifier masked for privacy");

    // Invalid identifier format is rejected before any lookup or attempt count.
    await page.getByTestId("kyc-verify-identifier").fill("12345");
    await page.getByTestId("kyc-verify-submit").click();
    await expect(page.getByTestId("kyc-verify-validation-error")).toHaveText(
      "Enter a valid BVN.",
    );
    await expect(page.getByTestId("kyc-verify-loading")).toHaveCount(0);
    await expect(page.getByTestId("kyc-record-bvn")).toContainText("2 / 3");

    // Entering a new identifier does not trigger verification until Verify is clicked.
    await page.getByTestId("kyc-verify-identifier").fill("22200000555");
    await expect(page.getByTestId("kyc-verify-loading")).toHaveCount(0);
    await expect(dialog).toBeVisible();

    await page.getByTestId("kyc-verify-submit").click();
    await expect(page.getByTestId("kyc-verify-loading")).toContainText(
      "Verifying BVN",
    );

    const success = page.getByTestId("kyc-verify-success");
    await expect(success).toBeVisible();
    await expect(
      dialog.getByRole("heading", { name: "BVN verified successfully" }),
    ).toBeVisible();
    await expect(success).toContainText(
      "The customer's verification information has been confirmed.",
    );
    await expect(
      page.getByTestId("kyc-verify-success-identifier"),
    ).toHaveText("Masked BVN identifier: 222••••••555");
    const successIcon = success.locator("svg").first();
    const iconBox = await successIcon.boundingBox();
    expect(iconBox?.width ?? 0).toBeGreaterThanOrEqual(60);
    expect(iconBox?.height ?? 0).toBeGreaterThanOrEqual(60);
    await expect(
      dialog.getByRole("button", { name: "Close dialog" }),
    ).toBeVisible();
    await expect(dialog).not.toContainText("Simulated verification result");
    await page.getByTestId("kyc-verify-done").click();
    await expect(dialog).toHaveCount(0);

    const bvnCard = page.getByTestId("kyc-record-bvn");
    await expect(page.getByTestId("kyc-masked-bvn")).toHaveText("222••••••555");
    await expect(bvnCard).toContainText("Verified");
    await expect(bvnCard).toContainText("3 / 3");
    await expect(page.getByTestId("kyc-update-bvn")).toHaveText("Update BVN");

    // Lookup history preserves old entries and adds attributed attempt 3.
    await page.getByTestId("kyc-actions-bvn").click();
    await page.getByRole("menuitem", { name: "View Lookup History" }).click();
    const lookupDrawer = page.getByTestId("kyc-lookup-history-drawer");
    const lookupRows = lookupDrawer.locator(
      '[data-testid^="kyc-lookup-row-"]',
    );
    await expect(lookupRows).toHaveCount(3);
    await expect(lookupRows.nth(0)).toContainText("Demo Operator");
    await expect(lookupRows.nth(0)).toContainText("ADM-1001");
    await expect(lookupRows.nth(0)).toContainText("222••••••555");
    await expect(lookupRows.nth(0)).toContainText("3");
    await expect(lookupRows.nth(0)).toContainText("Successful");
    await expect(lookupRows.nth(1)).toContainText("Demo Operator");
    await expect(lookupRows.nth(1)).toContainText("Failed");
    await expect(lookupRows.nth(2)).toContainText("Triumph Anazia");
    await expect(lookupRows.nth(2)).toContainText("ADM-1002");
    await page.keyboard.press("Escape");

    // Previous identifier reset history is preserved but reset allowance is per identifier.
    await expect(bvnCard).toContainText("Normal reset allowance: 0 of 2 used");
    await page.getByTestId("kyc-actions-bvn").click();
    await page.getByRole("menuitem", { name: "View Reset History" }).click();
    const resetDrawer = page.getByTestId("kyc-reset-history-drawer");
    await expect(resetDrawer).toContainText("RST-BVN-2026-0018");
    await expect(
      page.getByTestId("kyc-previous-identifier-history-note"),
    ).toContainText("previous reset counts are not transferred");
    await page.keyboard.press("Escape");

    // Activity log remains masked and records the successful lookup.
    await page.getByTestId("customer-tab-activity").click();
    const log = page.getByTestId("activity-log-section");
    await expect(log).toContainText("Verification lookup performed");
    await expect(log).toContainText("222••••••555");
    await expect(log).not.toContainText("22200000555");
  });

  test("failed BVN replacement preserves existing verified record and counts the attempt", async ({
    page,
  }) => {
    await openKyc(page, "cus_1002");
    await page.getByTestId("kyc-update-bvn").click();
    await expect(page.getByTestId("kyc-verify-identifier")).toHaveValue(
      "22200000901",
    );
    await page.getByTestId("kyc-verify-identifier").fill("22200000999");
    await page.getByTestId("kyc-verify-submit").click();
    await expect(page.getByTestId("kyc-verify-loading")).toBeVisible();

    const failure = page.getByTestId("kyc-verify-failure");
    await expect(failure).toBeVisible();
    await expect(failure).toContainText(
      "Verification failed. Check the details and try again.",
    );
    await expect(page.getByTestId("kyc-verify-failure-reason")).toHaveCount(0);
    await expect(page.getByTestId("kyc-verify-preserved-note")).toHaveCount(0);
    await expect(page.getByTestId("kyc-verify-retry")).toBeEnabled();
    await page.getByTestId("kyc-verify-close").click();
    await expect(page.getByTestId("kyc-verify-dialog")).toHaveCount(0);

    // Existing verified identifier remains intact; attempt counter increments.
    await expect(page.getByTestId("kyc-masked-bvn")).toHaveText("222••••••901");
    const bvnCard = page.getByTestId("kyc-record-bvn");
    await expect(bvnCard).toContainText("Verified");
    await expect(bvnCard).toContainText("2 / 3");

    await page.getByTestId("kyc-actions-bvn").click();
    await page.getByRole("menuitem", { name: "View Lookup History" }).click();
    const lookupRows = page
      .getByTestId("kyc-lookup-history-drawer")
      .locator('[data-testid^="kyc-lookup-row-"]');
    await expect(lookupRows).toHaveCount(2);
    await expect(lookupRows.nth(0)).toContainText("Demo Operator");
    await expect(lookupRows.nth(0)).toContainText("ADM-1001");
    await expect(lookupRows.nth(0)).toContainText("222••••••999");
    await expect(lookupRows.nth(0)).toContainText("2");
    await expect(lookupRows.nth(0)).toContainText("Failed");
    await expect(lookupRows.nth(0)).toContainText("Identifier not found.");
    await expect(lookupRows.nth(1)).toContainText("Demo Operator");
    await expect(lookupRows.nth(1)).toContainText("ADM-1001");
    await expect(lookupRows.nth(1)).toContainText("Successful");
    await page.keyboard.press("Escape");

    await page.getByTestId("customer-tab-activity").click();
    const log = page.getByTestId("activity-log-section");
    await expect(log).toContainText("Verification lookup failed");
    await expect(log).toContainText("Identifier not found.");
    await expect(log).toContainText("222••••••999");
    await expect(log).not.toContainText("22200000999");
  });

  test("simulates provider unavailable, details mismatch, retry and attempt exhaustion", async ({
    page,
  }) => {
    await openKyc(page, "cus_1003");
    await page.getByTestId("kyc-update-bvn").click();
    const dialog = page.getByTestId("kyc-verify-dialog");
    await page.getByTestId("kyc-verify-identifier").fill("22212345000");
    await page.getByTestId("kyc-verify-submit").click();
    await expect(page.getByTestId("kyc-verify-failure")).toContainText(
      "Verification failed. Check the details and try again.",
    );

    // Try Again returns to the form without another lookup.
    await page.getByTestId("kyc-verify-retry").click();
    await expect(page.getByTestId("kyc-verify-submit")).toBeVisible();
    await expect(page.getByTestId("kyc-verify-loading")).toHaveCount(0);

    await page.getByTestId("kyc-verify-identifier").fill("22212345888");
    await page.getByTestId("kyc-verify-submit").click();
    await expect(page.getByTestId("kyc-verify-failure")).toContainText(
      "Verification limit reached. Contact a System Administrator.",
    );
    await expect(page.getByTestId("kyc-verify-retry")).toHaveCount(0);
    await page.getByTestId("kyc-verify-close").click();
    await expect(dialog).toHaveCount(0);

    // Existing identifier stays verified; two failed attempts recorded.
    await expect(page.getByTestId("kyc-masked-bvn")).toHaveText("222••••••921");
    const bvnCard = page.getByTestId("kyc-record-bvn");
    await expect(bvnCard).toContainText("Verified");
    await expect(bvnCard).toContainText("3 / 3");
    await expect(bvnCard).toContainText("Normal reset allowance: 0 of 2 used");

    await page.getByTestId("kyc-actions-bvn").click();
    await page.getByRole("menuitem", { name: "View Lookup History" }).click();
    const rows = page
      .getByTestId("kyc-lookup-history-drawer")
      .locator('[data-testid^="kyc-lookup-row-"]');
    await expect(rows).toHaveCount(3);
    await expect(rows.nth(0)).toContainText("Details do not match.");
    await expect(rows.nth(1)).toContainText(
      "Verification provider unavailable.",
    );
    await expect(rows.nth(2)).toContainText("Successful");
    await page.keyboard.press("Escape");
  });

  test("attempt limit exhausted blocks Verify before any lookup is recorded", async ({
    page,
  }) => {
    await openKyc(page, "cus_1001");
    await page.getByTestId("kyc-update-nin").click();
    const dialog = page.getByTestId("kyc-verify-dialog");
    await expect(
      dialog.getByRole("heading", { name: "Update NIN" }),
    ).toBeVisible();
    await expect(page.getByTestId("kyc-verify-identifier")).toHaveValue(
      "55600000217",
    );
    await expect(page.getByTestId("kyc-verify-limit-blocked")).toContainText(
      "Verification limit reached. Contact a System Administrator.",
    );
    await expect(page.getByTestId("kyc-verify-attempts")).toHaveText(
      "3 of 3 attempts used · 0 remaining",
    );
    await expect(page.getByTestId("kyc-verify-submit")).toBeDisabled();
    await page.getByTestId("kyc-verify-cancel").click();

    await expect(page.getByTestId("kyc-record-nin")).toContainText("3 / 3");
    await page.getByTestId("kyc-actions-nin").click();
    await page.getByRole("menuitem", { name: "View Lookup History" }).click();
    await expect(
      page
        .getByTestId("kyc-lookup-history-drawer")
        .locator('[data-testid^="kyc-lookup-row-"]'),
    ).toHaveCount(3);
  });

  test("adds missing BVN and NIN identifiers with successful verification", async ({
    page,
  }) => {
    await openKyc(page, "cus_1004");

    // Add BVN.
    await page.getByTestId("kyc-update-bvn").click();
    let dialog = page.getByTestId("kyc-verify-dialog");
    await expect(
      dialog.getByRole("heading", { name: "Add BVN" }),
    ).toBeVisible();
    await expect(page.getByTestId("kyc-verify-identifier")).toHaveValue("");
    await page.getByTestId("kyc-verify-identifier").fill("22212345677");
    await page.getByTestId("kyc-verify-submit").click();
    await expect(page.getByTestId("kyc-verify-loading")).toBeVisible();
    await expect(page.getByTestId("kyc-verify-success")).toBeVisible();
    await expect(
      dialog.getByRole("heading", { name: "BVN verified successfully" }),
    ).toBeVisible();
    await expect(page.getByTestId("kyc-verify-success")).toContainText(
      "222••••••677",
    );
    await page.getByTestId("kyc-verify-done").click();
    await expect(dialog).toHaveCount(0);

    await expect(page.getByTestId("kyc-masked-bvn")).toHaveText("222••••••677");
    await expect(page.getByTestId("kyc-record-bvn")).toContainText("Verified");
    await expect(page.getByTestId("kyc-record-bvn")).toContainText("1 / 3");
    await expect(page.getByTestId("kyc-update-bvn")).toHaveText("Update BVN");
    await expect(page.getByTestId("kyc-masked-nin")).toHaveText("Not provided");

    // Add NIN.
    await page.getByTestId("kyc-update-nin").click();
    dialog = page.getByTestId("kyc-verify-dialog");
    await expect(
      dialog.getByRole("heading", { name: "Add NIN" }),
    ).toBeVisible();
    await page.getByTestId("kyc-verify-identifier").fill("55612345678");
    await page.getByTestId("kyc-verify-submit").click();
    await expect(page.getByTestId("kyc-verify-success")).toBeVisible();
    await expect(
      dialog.getByRole("heading", { name: "NIN verified successfully" }),
    ).toBeVisible();
    await expect(page.getByTestId("kyc-verify-success")).toContainText(
      "556••••••678",
    );
    await page.getByTestId("kyc-verify-done").click();

    await expect(page.getByTestId("kyc-masked-nin")).toHaveText("556••••••678");
    const ninCard = page.getByTestId("kyc-record-nin");
    await expect(ninCard).toContainText("Verified");
    await expect(ninCard).toContainText("1 / 3");
    await expect(ninCard).toContainText("Normal reset allowance: 0 of 2 used");
    await expect(page.getByTestId("kyc-update-nin")).toHaveText("Update NIN");

    await page.getByTestId("kyc-actions-nin").click();
    await page.getByRole("menuitem", { name: "View Lookup History" }).click();
    const ninRows = page
      .getByTestId("kyc-lookup-history-drawer")
      .locator('[data-testid^="kyc-lookup-row-"]');
    await expect(ninRows).toHaveCount(1);
    await expect(ninRows.nth(0)).toContainText("Demo Operator");
    await expect(ninRows.nth(0)).toContainText("ADM-1001");
    await expect(ninRows.nth(0)).toContainText("556••••••678");
    await expect(ninRows.nth(0)).toContainText("1");
    await expect(ninRows.nth(0)).toContainText("Successful");
    await page.keyboard.press("Escape");

    // No full identifiers are exposed in activity log.
    await page.getByTestId("customer-tab-activity").click();
    const log = page.getByTestId("activity-log-section");
    await expect(log).toContainText("Verification lookup performed");
    await expect(log).toContainText("222••••••677");
    await expect(log).toContainText("556••••••678");
    await expect(log).not.toContainText("22212345677");
    await expect(log).not.toContainText("55612345678");
  });

  test("updates an existing NIN and records successful NIN lookup", async ({
    page,
  }) => {
    await openKyc(page, "cus_1003");
    await page.getByTestId("kyc-update-nin").click();
    const dialog = page.getByTestId("kyc-verify-dialog");
    await expect(
      dialog.getByRole("heading", { name: "Update NIN" }),
    ).toBeVisible();
    await expect(page.getByTestId("kyc-verify-identifier")).toHaveValue(
      "55601003921",
    );
    await page.getByTestId("kyc-verify-identifier").fill("55612345678");
    await page.getByTestId("kyc-verify-submit").click();
    await expect(page.getByTestId("kyc-verify-success")).toBeVisible();
    await expect(
      dialog.getByRole("heading", { name: "NIN verified successfully" }),
    ).toBeVisible();
    await page.getByTestId("kyc-verify-done").click();

    await expect(page.getByTestId("kyc-masked-nin")).toHaveText("556••••••678");
    await expect(page.getByTestId("kyc-record-nin")).toContainText("Verified");
    await expect(page.getByTestId("kyc-record-nin")).toContainText("1 / 3");
    // Lookup attempts and reset counts remain separate.
    await expect(page.getByTestId("kyc-record-nin")).toContainText(
      "Normal reset allowance: 0 of 2 used",
    );
  });

  test("verifying the unchanged existing identifier keeps its reset history attached", async ({
    page,
  }) => {
    await openKyc(page, "cus_1001");
    await page.getByTestId("kyc-update-bvn").click();
    await expect(page.getByTestId("kyc-verify-identifier")).toHaveValue(
      "22200000901",
    );
    await page.getByTestId("kyc-verify-submit").click();
    await expect(page.getByTestId("kyc-verify-success")).toBeVisible();
    await page.getByTestId("kyc-verify-done").click();

    const bvnCard = page.getByTestId("kyc-record-bvn");
    await expect(bvnCard).toContainText("3 / 3");
    // Original reset history stays attached to the same underlying identifier.
    await page.getByTestId("kyc-actions-bvn").click();
    await page.getByRole("menuitem", { name: "View Reset History" }).click();
    await expect(page.getByTestId("kyc-reset-history-drawer")).toContainText(
      "RST-BVN-2026-0018",
    );
    await expect(
      page.getByTestId("kyc-previous-identifier-history-note"),
    ).toHaveCount(0);
    await page.keyboard.press("Escape");
  });

  test("verification modal fits inside a narrow viewport", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openKyc(page, "cus_1001");
    await page.getByTestId("kyc-update-bvn").click();
    await expect(page.getByTestId("kyc-verify-dialog")).toBeVisible();
    let hasOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(hasOverflow).toBe(false);
    await page.getByTestId("kyc-verify-submit").click();
    await expect(page.getByTestId("kyc-verify-success")).toBeVisible();
    hasOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(hasOverflow).toBe(false);
  });

  test("permissions gate update buttons and lookup workflow separately from view access", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const issuedAt = Date.now();
      window.sessionStorage.setItem(
        "cba.prototype.session.v1",
        JSON.stringify({
          user: {
            id: "usr_mock_compliance_01",
            email: "compliance@payrep.ng",
            displayName: "Demo Operator",
            role: "Compliance Officer",
          },
          token: "mock_shell_test",
          issuedAt: new Date(issuedAt).toISOString(),
          expiresAt: new Date(issuedAt + 12 * 60 * 60 * 1000).toISOString(),
        }),
      );
    });
    await page.goto("/customers/cus_1001");
    await expect(page.getByTestId("customer-profile")).toBeVisible();
    await page.getByTestId("customer-tab-kyc").click();

    await expect(page.getByTestId("kyc-update-bvn")).toBeVisible();
    await expect(page.getByTestId("kyc-update-bvn")).toBeDisabled();
    await expect(page.getByTestId("kyc-update-nin")).toBeDisabled();

    // Viewing existing details remains allowed for a view-only role.
    await page.getByTestId("kyc-actions-bvn").click();
    await expect(
      page.getByRole("menuitem", { name: "View Verification Details" }),
    ).toBeEnabled();
    await page.getByRole("menuitem", { name: "View Verification Details" }).click();
    await expect(page.getByTestId("kyc-details-drawer")).toBeVisible();
    await page.keyboard.press("Escape");
  });
});
