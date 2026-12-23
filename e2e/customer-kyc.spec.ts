import { expect, test, type Page } from "@playwright/test";

import { openWorkspace } from "./helpers";

const NEW_TAB_IDS = [
  "overview",
  "accounts",
  "transactions",
  "savings",
  "kyc",
  "documents",
  "security",
  "notifications",
  "bonuses",
  "activity",
  "addresses",
];

async function openCustomerTab(page: Page, tab: string, customerId = "cus_1001") {
  await openWorkspace(page, `/customers/${customerId}`);
  await expect(page.getByTestId("customer-profile")).toBeVisible({
    timeout: 10000,
  });
  await page.getByTestId(`customer-tab-${tab}`).click();
}

async function openActions(page: Page, type: "bvn" | "nin") {
  await page.getByTestId(`kyc-actions-${type}`).click();
}

async function openKycResetDialog(page: Page, type: "bvn" | "nin") {
  await openActions(page, type);
  await page.getByRole("menuitem", { name: "Reset Verification Limit" }).click();
  await expect(page.getByTestId("kyc-reset-dialog")).toBeVisible();
}

async function switchRole(
  page: Page,
  role: "banking-operations" | "system-administrator",
) {
  const label =
    role === "system-administrator" ? "System Administrator" : "Demo Operator";
  await page.getByRole("button", { name: /Account menu for/ }).click();
  await page.getByTestId(`prototype-role-${role}`).click();
  await expect(
    page.getByRole("button", { name: `Account menu for ${label}` }),
  ).toBeVisible();
}

async function openCustomerViaSidebar(page: Page, customerId: string) {
  const nav = page.getByRole("navigation", { name: "Primary" });
  const customerGroup = nav.getByRole("button", {
    name: "Customer Management",
  });
  if ((await customerGroup.getAttribute("aria-expanded")) !== "true") {
    await customerGroup.click();
  }
  await nav.getByRole("link", { name: "Customers", exact: true }).click();
  await expect(page).toHaveURL(/\/customers$/);
  await page.getByTestId(`open-customer-${customerId}`).click();
  await expect(page.getByTestId("customer-profile")).toBeVisible();
}

async function openVerificationManagementViaSidebar(page: Page) {
  const nav = page.getByRole("navigation", { name: "Primary" });
  const systemButton = nav.getByRole("button", { name: "System" });
  if ((await systemButton.getAttribute("aria-expanded")) !== "true") {
    await systemButton.click();
  }
  await nav.getByRole("link", { name: "Verification Management" }).click();
  await expect(page.getByTestId("verification-management")).toBeVisible();
}

test.describe("Customer Details — KYC and additional management sections", () => {
  test("adds the new tabs in order while preserving existing customer tabs", async ({
    page,
  }) => {
    await openCustomerTab(page, "kyc");

    const tabIds = await page
      .getByRole("tab")
      .evaluateAll((elements) => elements.map((element) => element.id));
    expect(tabIds).toEqual(NEW_TAB_IDS.map((id) => `customer-tab-${id}`));

    const labels = await page
      .getByRole("tab")
      .evaluateAll((elements) =>
        elements.map((element) =>
          (element.textContent ?? "").replace(/\d+$/, "").trim(),
        ),
      );
    expect(labels).toEqual([
      "Overview",
      "Accounts",
      "Transactions",
      "Savings",
      "KYC",
      "Documents",
      "Security",
      "Notifications",
      "Bonus Structures",
      "Activity Log",
      "Address Updates",
    ]);
  });

  test("displays KYC records, verification details, and independent lookup/reset histories", async ({
    page,
  }) => {
    await openCustomerTab(page, "kyc");

    const bvn = page.getByTestId("kyc-record-bvn");
    const nin = page.getByTestId("kyc-record-nin");
    await expect(bvn).toContainText("BVN Verification");
    await expect(page.getByTestId("kyc-masked-bvn")).toContainText("222••••••901");
    await expect(bvn).toContainText("Verified");
    await expect(bvn).toContainText("2 / 3");
    await expect(bvn).toContainText("1");
    await expect(nin).toContainText("NIN Verification");
    await expect(page.getByTestId("kyc-masked-nin")).toContainText("556••••••217");
    await expect(nin).toContainText("3 / 3");

    // Verification details for BVN.
    await openActions(page, "bvn");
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
    await page.getByRole("menuitem", { name: "View Verification Details" }).click();

    const details = page.getByTestId("kyc-details-drawer");
    await expect(details).toBeVisible();
    await expect(details).toContainText("BVN Verification Details");
    await expect(details).toContainText("222••••••901");
    await expect(details).toContainText("Attempts used");
    await expect(details).toContainText("2 / 3");
    await expect(details).toContainText("Maximum attempts");
    await expect(details).toContainText("Remaining attempts");
    await expect(details.getByTestId("kyc-details-lookup")).toContainText("2 / 3");
    await expect(details.getByTestId("kyc-details-lookup")).toContainText(
      "17 Dec 2026",
    );
    await expect(details.getByTestId("kyc-details-lookup")).toContainText("Failed");
    await expect(details.getByTestId("kyc-details-resets")).toContainText(
      "Total successful resets",
    );
    await expect(details.getByTestId("kyc-details-resets")).toContainText(
      "Resets within last 24 hours",
    );
    await expect(details.getByTestId("kyc-details-resets")).toContainText(
      "Triumph Anazia",
    );
    await page.keyboard.press("Escape");
    await expect(details).toHaveCount(0);

    // BVN lookup history retains each administrator and outcome.
    await openActions(page, "bvn");
    await page.getByRole("menuitem", { name: "View Lookup History" }).click();
    const lookupDrawer = page.getByTestId("kyc-lookup-history-drawer");
    await expect(lookupDrawer).toBeVisible();
    const lookupRows = lookupDrawer.locator('[data-testid^="kyc-lookup-row-"]');
    await expect(lookupRows).toHaveCount(2);
    await expect(lookupRows.nth(0)).toContainText("Demo Operator");
    await expect(lookupRows.nth(0)).toContainText("ADM-1001");
    await expect(lookupRows.nth(0)).toContainText("BVN");
    await expect(lookupRows.nth(0)).toContainText("2");
    await expect(lookupRows.nth(0)).toContainText("Failed");
    await expect(lookupRows.nth(1)).toContainText("Triumph Anazia");
    await expect(lookupRows.nth(1)).toContainText("ADM-1002");
    await expect(lookupRows.nth(1)).toContainText("1");
    await expect(lookupRows.nth(1)).toContainText("Successful");
    await page.keyboard.press("Escape");

    // NIN lookup history is independent of BVN.
    await openActions(page, "nin");
    await page.getByRole("menuitem", { name: "View Lookup History" }).click();
    await expect(
      page.getByTestId("kyc-lookup-history-drawer").locator(
        '[data-testid^="kyc-lookup-row-"]',
      ),
    ).toHaveCount(3);
    await expect(page.getByTestId("kyc-lookup-history-drawer")).toContainText(
      "Triumph Anazia",
    );
    await page.keyboard.press("Escape");

    // Reset history is separate per verification type.
    await openActions(page, "bvn");
    await page.getByRole("menuitem", { name: "View Reset History" }).click();
    let resetDrawer = page.getByTestId("kyc-reset-history-drawer");
    await expect(resetDrawer).toContainText("Total successful resets: 1");
    await expect(resetDrawer).toContainText("RST-BVN-2026-0018");
    await expect(resetDrawer).toContainText("Normal");
    await page.keyboard.press("Escape");

    await openActions(page, "nin");
    await page.getByRole("menuitem", { name: "View Reset History" }).click();
    resetDrawer = page.getByTestId("kyc-reset-history-drawer");
    await expect(resetDrawer).toContainText("Total successful resets: 2");
    await expect(
      resetDrawer.locator('[data-testid^="kyc-reset-row-"]'),
    ).toHaveCount(2);
    await expect(resetDrawer).toContainText("RST-NIN-2026-0021");
    await expect(resetDrawer).toContainText("RST-NIN-2026-0022");
    await expect(resetDrawer).toContainText("Demo Operator");
    await expect(resetDrawer).toContainText("Triumph Anazia");
    await page.keyboard.press("Escape");

    // NIN limit is already reached: blocked state and disabled normal reset.
    await expect(page.getByTestId("kyc-limit-reached-nin")).toContainText(
      "Reset limit reached",
    );
    await expect(page.getByTestId("kyc-limit-reached-nin")).toContainText(
      "This NIN has reached its maximum of 2 resets within 24 hours. Contact a System Administrator.",
    );
    await expect(page.getByTestId("kyc-limit-reached-nin")).toContainText(
      "RST-NIN-2026-0022",
    );
    await expect(page.getByTestId("kyc-limit-reached-nin")).toContainText(
      "Normal reset allowance becomes available again",
    );
    await expect(
      page.getByTestId("kyc-exception-available-nin"),
    ).toHaveCount(0);
    await page.getByTestId("kyc-actions-nin").click();
    await expect(
      page.getByRole("menuitem", { name: "Reset Verification Limit" }),
    ).toHaveAttribute("aria-disabled", "true");
    await page.keyboard.press("Escape");
  });

  test("requires reset permission and a mandatory reason", async ({ page }) => {
    // Permission denied for a role without Reset Verification Limit permission.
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
    await expect(page.getByTestId("kyc-details-panel")).toContainText(
      "Reset permission required",
    );
    await openActions(page, "bvn");
    await expect(
      page.getByRole("menuitem", { name: "Reset Verification Limit" }),
    ).toHaveAttribute("aria-disabled", "true");
    await page.keyboard.press("Escape");
  });

  test("enforces two normal BVN resets per rolling 24 hours and supports direct administrative reset", async ({
    page,
  }) => {
    await openCustomerTab(page, "kyc");

    // First normal reset.
    await openKycResetDialog(page, "bvn");
    let dialog = page.getByTestId("kyc-reset-dialog");
    await expect(dialog).toContainText("Reset BVN Verification Limit");
    await expect(dialog).toContainText(
      "After confirmation, the verification attempt counter will reset to 0. Previous lookup and reset records will be preserved.",
    );
    const customerMeta = page.getByTestId("kyc-reset-customer");
    await expect(customerMeta).toContainText("Adaeze Okafor");
    await expect(customerMeta).toContainText("BVN Verification");
    await expect(customerMeta).toContainText("222••••••901");
    await expect(customerMeta).toContainText("Verified");

    // Attempt usage is presented once as a progress component.
    const attemptSummary = page.getByTestId("kyc-attempt-summary");
    await expect(attemptSummary).toContainText("Verification Attempts");
    await expect(attemptSummary).toContainText("2 of 3 attempts used");
    await expect(attemptSummary).toContainText("2 used");
    await expect(attemptSummary).toContainText("1 remaining");
    await expect(page.getByTestId("kyc-attempt-used")).toContainText("2");
    await expect(attemptSummary).toHaveAttribute("data-usage-level", "high");
    await expect(page.getByTestId("kyc-attempt-progress")).toHaveAttribute(
      "data-fill",
      "66.7",
    );
    await expect(page.getByTestId("kyc-attempt-progress")).toHaveAttribute(
      "aria-valuenow",
      "67",
    );
    await expect(dialog).not.toContainText("Maximum attempts");
    await expect(dialog).not.toContainText("Remaining attempts");
    await expect(dialog).not.toContainText("Normal resets remaining");
    await expect(dialog).not.toContainText("Last reset date");
    await expect(dialog).not.toContainText("Last reset administrator");
    await expect(dialog).not.toContainText("Triumph Anazia");

    // Only two compact reset statistics are shown.
    const stats = page.getByTestId("kyc-reset-stats");
    await expect(stats).toContainText("Total successful resets");
    await expect(stats).toContainText("Resets within last 24 hours");
    await expect(page.getByTestId("kyc-total-resets")).toContainText("1");
    await expect(page.getByTestId("kyc-resets-24h")).toContainText("0 of 2");
    await expect(dialog).not.toContainText("1 of 2");

    const reason = page.getByTestId("kyc-reset-reason");
    await expect(reason).toHaveAttribute(
      "placeholder",
      "Enter the reason for resetting this verification limit.",
    );
    await expect(page.getByLabel("Reason for reset")).toBeVisible();
    const confirm = page.getByTestId("confirm-kyc-reset");
    await expect(confirm).toBeDisabled();

    await reason.fill("Customer visited branch for BVN correction.");
    await expect(confirm).toBeEnabled();
    await confirm.click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByTestId("kyc-record-bvn")).toContainText("0 / 3");
    await expect(page.getByTestId("kyc-record-bvn")).toContainText("3");
    await expect(page.getByTestId("kyc-record-nin")).toContainText("3 / 3");
    await expect(page.getByTestId("customer-toast")).toContainText(
      "Attempts used changed from 2 to 0",
    );

    // Second normal reset reaches the limit.
    await openKycResetDialog(page, "bvn");
    dialog = page.getByTestId("kyc-reset-dialog");
    await expect(dialog).toContainText("0 of 3 attempts used");
    await expect(dialog).toContainText("0 used");
    await expect(dialog).toContainText("3 remaining");
    await expect(page.getByTestId("kyc-attempt-progress")).toHaveAttribute(
      "data-fill",
      "0.0",
    );
    await expect(page.getByTestId("kyc-attempt-summary")).toHaveAttribute(
      "data-usage-level",
      "normal",
    );
    await expect(page.getByTestId("kyc-resets-24h")).toContainText("1 of 2");
    await expect(page.getByTestId("kyc-total-resets")).toContainText("2");
    await page
      .getByTestId("kyc-reset-reason")
      .fill("Second reset requested after repeated verification failures.");
    await page.getByTestId("confirm-kyc-reset").click();
    await expect(dialog).toHaveCount(0);
    const bvnRecord = page.getByTestId("kyc-record-bvn");
    await expect(bvnRecord).toContainText("Reset limit reached");
    await expect(bvnRecord).toContainText(
      "This BVN has reached its maximum of 2 resets within 24 hours. Contact a System Administrator.",
    );
    await expect(
      page.getByTestId("kyc-exception-available-bvn"),
    ).toHaveCount(0);
    await expect(
      page.getByTestId("kyc-request-additional-reset-bvn"),
    ).toHaveCount(0);
    await openActions(page, "bvn");
    await expect(
      page.getByRole("menuitem", { name: "Reset Verification Limit" }),
    ).toHaveAttribute("aria-disabled", "true");
    await page.keyboard.press("Escape");

    // System Administrator performs a direct administrative lookup reset.
    await switchRole(page, "system-administrator");
    await openVerificationManagementViaSidebar(page);
    await expect(page.getByTestId("admin-reset-metric-total")).toContainText(
      "2",
    );
    await expect(page.getByTestId("admin-reset-metric-today")).toContainText(
      "1",
    );
    await page.getByTestId("verification-tab-activity").click();
    const activityPanel = page.getByTestId("admin-reset-activity-panel");
    const seededReset = page.getByTestId("admin-reset-activity-RST-BVN-2026-0106");
    await expect(seededReset).toContainText("Administrative lookup reset");
    await expect(seededReset).toContainText("Administrator: System Administrator");
    await expect(seededReset).toContainText("BVN: 222••••••812");
    await expect(seededReset).toContainText("Lookup opportunity restored: 1");
    await expect(seededReset).toContainText("Attempts used: 1 (unchanged)");
    await expect(seededReset).not.toContainText("Attempts reset");
    await expect(seededReset).not.toContainText("On behalf of");
    await expect(seededReset).toContainText(/\d{2} \w{3} \d{4}/);
    await expect(activityPanel).not.toContainText("RST-BVN");
    await expect(activityPanel).not.toContainText("→");
    await page.getByTestId("verification-tab-records").click();
    await page.getByTestId("verification-search").fill("Adaeze Okafor");
    const row = page.getByTestId("verification-row-cus_1001");
    await expect(row).toBeVisible();
    await expect(row).toContainText("cus_1001");
    await expect(row).toContainText("222••••••901");
    await expect(page.getByTestId("verification-attempts-cus_1001")).toHaveText(
      "0 / 3",
    );
    await expect(
      page.getByTestId("verification-normal-resets-cus_1001"),
    ).toHaveCount(0);
    const initialLastReset = page.getByTestId(
      "verification-last-reset-cus_1001",
    );
    await expect(initialLastReset).not.toContainText("RST-BVN");
    await expect(initialLastReset).not.toContainText("Normal");
    await expect(initialLastReset).not.toContainText("Administrative");
    await expect(initialLastReset).toContainText(
      /\d{2} \w{3} \d{4}, \d{2}:\d{2}/,
    );
    await row.getByRole("button", { name: "Reset", exact: true }).click();
    const resetDialog = page.getByTestId("reset-on-behalf-dialog");
    await expect(
      resetDialog.getByRole("heading", { name: "Reset", exact: true }),
    ).toBeVisible();
    await expect(resetDialog).toContainText("Adaeze Okafor");
    await expect(resetDialog).toContainText("cus_1001");
    await expect(resetDialog).toContainText("222••••••901");
    await expect(resetDialog).toContainText(
      "Restore one BVN/NIN verification lookup opportunity for this customer.",
    );
    await expect(resetDialog).toContainText("Masked BVN/NIN");
    await expect(resetDialog).toContainText("0 of 3 attempts used");
    await expect(
      page.getByTestId("reset-on-behalf-beneficiary"),
    ).toHaveCount(0);
    await expect(page.getByLabel("Beneficiary administrator")).toHaveCount(0);
    await expect(page.getByLabel("Reason")).toBeVisible();
    const confirmReset = page.getByTestId("confirm-reset-on-behalf");
    await expect(confirmReset).toBeDisabled();
    await page
      .getByTestId("reset-on-behalf-reason")
      .fill("Customer identity confirmed at branch; restore lookup access.");
    await expect(confirmReset).toBeEnabled();
    await confirmReset.click();
    await expect(resetDialog).toHaveCount(0);
    await expect(
      page.getByTestId("verification-management-toast"),
    ).toContainText(
      "Verification lookup opportunity restored for Adaeze Okafor.",
    );
    await expect(page.getByTestId("verification-attempts-cus_1001")).toHaveText(
      "0 / 3",
    );
    const updatedLastReset = page.getByTestId(
      "verification-last-reset-cus_1001",
    );
    await expect(updatedLastReset).toContainText(
      /\d{2} \w{3} \d{4}, \d{2}:\d{2}/,
    );
    await expect(updatedLastReset).not.toContainText("RST-BVN");
    await expect(updatedLastReset).not.toContainText("Administrative");
    await expect(updatedLastReset).not.toContainText("Normal");
    await expect(page.getByTestId("admin-reset-metric-total")).toContainText(
      "3",
    );
    await expect(page.getByTestId("admin-reset-metric-today")).toContainText(
      "2",
    );
    await page.getByTestId("verification-tab-activity").click();
    const updatedActivityPanel = page.getByTestId("admin-reset-activity-panel");
    const newReset = updatedActivityPanel
      .locator('li[data-testid^="admin-reset-activity-"]')
      .filter({
        hasText:
          "Reason: Customer identity confirmed at branch; restore lookup access.",
      });
    await expect(newReset).toHaveCount(1);
    await expect(newReset).toContainText("Administrative lookup reset");
    await expect(newReset).toContainText(
      "Administrator: System Administrator",
    );
    await expect(newReset).toContainText("BVN: 222••••••901");
    await expect(newReset).toContainText("Lookup opportunity restored: 1");
    await expect(newReset).toContainText("Attempts used: 0 (unchanged)");
    await expect(newReset).not.toContainText("On behalf of");
    await expect(newReset).not.toContainText("Attempts reset");
    await expect(newReset).not.toContainText("Remaining attempts");
    await expect(newReset).not.toContainText("RST-BVN");
    await expect(updatedActivityPanel).not.toContainText("→");

    // Customer Details shows reset attempts and an auditable administrative reset.
    await switchRole(page, "banking-operations");
    await openCustomerViaSidebar(page, "cus_1001");
    await page.getByTestId("customer-tab-kyc").click();
    await expect(bvnRecord).toContainText("0 / 3");
    await expect(bvnRecord).toContainText("Reset limit reached");
    await expect(bvnRecord).toContainText(
      "This BVN has reached its maximum of 2 resets within 24 hours. Contact a System Administrator.",
    );
    await expect(bvnRecord).toContainText(
      "Administrative lookup resets on this BVN: 1",
    );
    await expect(page.getByTestId("kyc-lookup-opportunities-bvn")).toContainText(
      "1",
    );
    await openActions(page, "bvn");
    await page.getByRole("menuitem", { name: "View Reset History" }).click();
    const resetDrawer = page.getByTestId("kyc-reset-history-drawer");
    await expect(resetDrawer).toContainText("Total successful resets: 4");
    const rows = resetDrawer.locator('[data-testid^="kyc-reset-row-"]');
    await expect(rows).toHaveCount(4);
    await expect(rows.nth(0)).toHaveAttribute(
      "data-reset-type",
      "administrative",
    );
    await expect(rows.nth(0)).toContainText("System Administrator");
    await expect(rows.nth(0)).toContainText(
      "Customer identity confirmed at branch; restore lookup access.",
    );
    await expect(rows.nth(0)).toContainText("Administrative lookup reset");
    await expect(rows.nth(0)).not.toContainText("Triumph Anazia");
    await expect(rows.nth(1)).toHaveAttribute("data-reset-type", "normal");
    await expect(rows.nth(1)).toContainText(
      "Second reset requested after repeated verification failures.",
    );
    await expect(rows.nth(2)).toHaveAttribute("data-reset-type", "normal");
    await expect(rows.nth(2)).toContainText(
      "Customer visited branch for BVN correction.",
    );
    await page.keyboard.press("Escape");

    // Previous lookup history is preserved.
    await openActions(page, "bvn");
    await page.getByRole("menuitem", { name: "View Lookup History" }).click();
    await expect(
      page
        .getByTestId("kyc-lookup-history-drawer")
        .locator('[data-testid^="kyc-lookup-row-"]'),
    ).toHaveCount(2);
    await page.keyboard.press("Escape");

    // Normal reset remains blocked after the administrative reset.
    await openActions(page, "bvn");
    await expect(
      page.getByRole("menuitem", { name: "Reset Verification Limit" }),
    ).toHaveAttribute("aria-disabled", "true");
    await page.keyboard.press("Escape");

    // Activity Log distinguishes administrative and normal resets.
    await page.getByTestId("customer-tab-activity").click();
    const log = page.getByTestId("activity-log-section");
    await expect(log).toContainText("Verification lookup performed");
    await expect(log).toContainText("Verification lookup failed");
    await expect(log).toContainText("Verification limit reset");
    await expect(log).toContainText("Administrative lookup reset");
    await expect(log).toContainText("restore lookup access.");
    await expect(log).toContainText("Reset limit reached");
    await expect(log).toContainText("BVN Verification");

    // Shared underlying BVN records keep the same attempt counter and lookup reset history.
    await openCustomerViaSidebar(page, "cus_1002");
    await page.getByTestId("customer-tab-kyc").click();
    await expect(page.getByTestId("kyc-record-bvn")).toContainText(
      "222••••••901",
    );
    await expect(page.getByTestId("kyc-record-bvn")).toContainText("0 / 3");
    await expect(page.getByTestId("kyc-record-bvn")).toContainText(
      "Reset limit reached",
    );
    await openActions(page, "bvn");
    await page.getByRole("menuitem", { name: "View Reset History" }).click();
    await expect(
      page.getByTestId("kyc-reset-history-drawer"),
    ).toContainText("Total successful resets: 4");
    await expect(
      page.getByTestId("kyc-reset-history-drawer"),
    ).toContainText("Triumph Anazia");
    await page.keyboard.press("Escape");
  });

  test("Documents, Security, Notifications, Bonus Structures and Address Updates are functional", async ({
    page,
  }) => {
    await openCustomerTab(page, "documents");

    const documents = page.getByTestId("documents-tab");
    await expect(documents).toContainText("Customer Documents");
    await expect(page.getByTestId("documents-table")).toContainText(
      "National Identity Card",
    );
    await expect(page.getByTestId("documents-table")).toContainText(
      "Proof of Address",
    );
    await page.getByTestId("documents-status-filter").selectOption("pending");
    await expect(
      page.locator('[data-testid^="document-row-"]'),
    ).toHaveCount(1);
    await page.locator('[data-testid^="view-document-"]').first().click();
    const documentDrawer = page.getByTestId("document-details-drawer");
    await expect(documentDrawer).toContainText("Proof of Address");
    await expect(documentDrawer).toContainText("DOC-8720-POA");
    await expect(documentDrawer).toContainText("Awaiting manual verification");
    await page.keyboard.press("Escape");

    // Security.
    await page.getByTestId("customer-tab-security").click();
    await expect(page.getByTestId("security-overview")).toContainText(
      "Two-factor authentication",
    );
    await expect(page.getByTestId("security-overview")).toContainText(
      "Attention required",
    );
    await expect(page.getByTestId("security-overview")).toContainText(
      "does not expose PINs",
    );
    await expect(page.getByTestId("security-activity")).toContainText(
      "Mobile app login",
    );
    await expect(page.getByTestId("security-activity")).toContainText(
      "Failed login attempt",
    );

    // Notifications preferences are interactive and retain state across tabs.
    await page.getByTestId("customer-tab-notifications").click();
    await expect(page.getByTestId("notification-preferences")).toContainText(
      "Channels: Email · SMS · Push · In-app",
    );
    const smsPref = page.getByTestId("notification-pref-savings-sms");
    await expect(smsPref).toHaveAttribute("aria-checked", "false");
    await smsPref.click();
    await expect(smsPref).toHaveAttribute("aria-checked", "true");
    await expect(page.getByTestId("customer-toast")).toContainText(
      "Savings SMS preference enabled",
    );
    await page.getByTestId("customer-tab-documents").click();
    await page.getByTestId("customer-tab-notifications").click();
    await expect(page.getByTestId("notification-pref-savings-sms")).toHaveAttribute(
      "aria-checked",
      "true",
    );
    await expect(page.getByTestId("notification-history-table")).toContainText(
      "Delivered",
    );
    await expect(page.getByTestId("notification-history-table")).toContainText(
      "Failed",
    );

    // Bonus structures.
    await page.getByTestId("customer-tab-bonuses").click();
    await expect(page.getByTestId("bonus-structures-tab")).toContainText(
      "Tier Milestone Bonus",
    );
    await expect(page.getByTestId("bonus-structures-tab")).toContainText(
      "Savings Loyalty Bonus",
    );
    await expect(page.getByTestId("bonus-structures-tab")).toContainText(
      "+0.25% bonus interest",
    );

    // Address updates.
    await page.getByTestId("customer-tab-addresses").click();
    await expect(page.getByTestId("address-updates-tab")).toContainText(
      "Current address",
    );
    await expect(page.getByTestId("current-address")).toContainText(
      "Lagos",
    );
    await expect(page.getByTestId("current-address")).toContainText("Verified");
    await expect(page.getByTestId("previous-addresses")).toContainText(
      "Saka Tinubu Street",
    );
    await expect(page.getByTestId("address-history")).toContainText(
      "Address confirmation requested",
    );

    // Existing Activity Log remains and includes seeded KYC events.
    await page.getByTestId("customer-tab-activity").click();
    const log = page.getByTestId("activity-log-section");
    await expect(log).toContainText("Verification lookup performed");
    await expect(log).toContainText("Verification lookup failed");
    await expect(log).toContainText("Subscription created");
  });

  test("new customer details tabs remain inside the viewport on narrow screens", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openWorkspace(page, "/customers/cus_1001");
    await expect(page.getByTestId("customer-profile")).toBeVisible();
    for (const tab of NEW_TAB_IDS) {
      await page.getByTestId(`customer-tab-${tab}`).click();
      const hasOverflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      );
      expect(hasOverflow, `overflow on ${tab} at 390px`).toBe(false);
    }
  });
});
