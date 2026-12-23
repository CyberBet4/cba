import { expect, test, type Page } from "@playwright/test";

import { openWorkspace } from "./helpers";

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

async function openVerificationManagementViaSidebar(page: Page) {
  const nav = page.getByRole("navigation", { name: "Primary" });
  const systemButton = nav.getByRole("button", { name: "System" });
  if ((await systemButton.getAttribute("aria-expanded")) !== "true") {
    await systemButton.click();
  }
  await nav.getByRole("link", { name: "Verification Management" }).click();
  await expect(page.getByTestId("verification-management")).toBeVisible();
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

async function openSystemPageAsAdmin(page: Page) {
  await openWorkspace(page, "/system/verification-management");
  await expect(page.getByTestId("verification-management")).toBeVisible();
  await switchRole(page, "system-administrator");
  await expect(page.getByTestId("bvn-records-table")).toBeVisible();
}

test.describe("System Administrator — direct BVN reset on behalf", () => {
  test("shows Verification Management under System with summary, reset activity tab, records table and search", async ({
    page,
  }) => {
    await openWorkspace(page, "/system/verification-management");
    await expect(page.getByTestId("verification-management")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Verification Management" }),
    ).toBeVisible();

    const nav = page.getByRole("navigation", { name: "Primary" });
    const systemButton = nav.getByRole("button", { name: "System" });
    if ((await systemButton.getAttribute("aria-expanded")) !== "true") {
      await systemButton.click();
    }
    await expect(
      nav.getByRole("link", { name: "Verification Management" }),
    ).toBeVisible();
    await expect(
      nav.getByRole("link", { name: "Verification Management" }),
    ).toHaveAttribute("aria-current", "page");
    await expect(nav.getByRole("link", { name: "Branding" })).toBeVisible();

    // Demo Operator is denied access.
    await expect(page.getByTestId("verification-management")).toContainText(
      "Permission required",
    );
    await expect(page.getByTestId("bvn-records-table")).toHaveCount(0);

    await switchRole(page, "system-administrator");
    await expect(page.getByTestId("bvn-records-table")).toBeVisible();
    await expect(page.getByText(/Reset on behalf enabled/)).toBeVisible();

    await expect(page.getByTestId("admin-reset-metric-total")).toContainText(
      "2",
    );
    await expect(page.getByTestId("admin-reset-metric-today")).toContainText(
      "1",
    );

    // Administrative reset activity lives in a tab on the records card.
    await expect(
      page.getByRole("heading", {
        name: "Recent Administrative Reset Activity",
        exact: true,
      }),
    ).toHaveCount(0);
    const tabs = page.getByTestId("verification-tabs");
    await expect(tabs.getByRole("tab")).toHaveCount(2);
    const recordsTab = page.getByTestId("verification-tab-records");
    const activityTab = page.getByTestId("verification-tab-activity");
    await expect(recordsTab).toHaveAttribute("aria-selected", "true");
    await expect(recordsTab).toContainText("BVN Verification Records");
    await expect(activityTab).toHaveAttribute("aria-selected", "false");
    await expect(activityTab).toContainText("Administrative Reset Activity");
    await activityTab.click();
    await expect(activityTab).toHaveAttribute("aria-selected", "true");
    await expect(recordsTab).toHaveAttribute("aria-selected", "false");
    await expect(page.getByTestId("bvn-records-table")).toHaveCount(0);
    const activityPanel = page.getByTestId("admin-reset-activity-panel");
    await expect(activityPanel).toBeVisible();
    await expect(activityPanel).not.toContainText("RST-BVN");
    await expect(activityPanel).not.toContainText("→");
    const ritaReset = page.getByTestId("admin-reset-activity-RST-BVN-2026-0106");
    await expect(ritaReset).toContainText("Administrator: System Administrator");
    await expect(ritaReset).toContainText("BVN: 222••••••812");
    await expect(ritaReset).toContainText("On behalf of Demo Operator");
    await expect(ritaReset).toContainText(/\d{2} \w{3} \d{4}/);
    await expect(ritaReset).toContainText("Attempts reset: 1 attempt");
    await expect(ritaReset).toContainText("Remaining attempts: 0");
    await expect(ritaReset).toContainText(
      "Reason: Customer identity confirmed at branch; BVN attempts reset on behalf of Banking Operations.",
    );
    const johnReset = page.getByTestId("admin-reset-activity-RST-BVN-2026-0089");
    await expect(johnReset).toContainText("Administrator: System Administrator");
    await expect(johnReset).toContainText("BVN: 222••••••819");
    await expect(johnReset).toContainText("On behalf of Demo Operator");
    await expect(johnReset).toContainText("Attempts reset: 3 attempts");
    await expect(johnReset).toContainText("Remaining attempts: 0");
    await expect(johnReset).toContainText(
      "Reason: Customer identity confirmed at branch; BVN attempts reset on behalf of Banking Operations.",
    );
    await recordsTab.click();
    await expect(recordsTab).toHaveAttribute("aria-selected", "true");
    await expect(page.getByTestId("bvn-records-table")).toBeVisible();

    const rows = page.locator('[data-testid^="verification-row-"]');
    await expect(rows).toHaveCount(13);
    const headers = page
      .getByTestId("bvn-records-table")
      .getByRole("columnheader");
    await expect(headers).toHaveText([
      "Customer",
      "Customer ID",
      "Masked BVN",
      "Attempts Used",
      "Last Reset",
      "Action",
    ]);
    await expect(
      page.getByRole("columnheader", { name: "Normal Resets (Last 24h)" }),
    ).toHaveCount(0);
    await expect(page.getByTestId("verification-normal-resets-cus_1005")).toHaveCount(
      0,
    );
    await expect(
      page.locator('[data-testid^="verification-avatar-"]'),
    ).toHaveCount(13);

    const ngozi = page.getByTestId("verification-row-cus_1005");
    await expect(ngozi).toContainText("Ngozi Eze");
    await expect(ngozi).toContainText("cus_1005");
    await expect(ngozi).toContainText("222••••••201");
    const ngoziAvatar = page.getByTestId("verification-avatar-cus_1005");
    await expect(ngoziAvatar).toHaveText("NE");
    await expect(ngoziAvatar).toHaveClass(/size-7/);
    await expect(ngoziAvatar).toHaveClass(/rounded-full/);
    const verifiedBadge = page
      .getByTestId("verification-status-cus_1005")
      .locator('[data-slot="badge"]');
    await expect(verifiedBadge).toHaveText("Verified");
    await expect(verifiedBadge).toHaveClass(/bg-success-soft/);
    await expect(verifiedBadge).toHaveClass(/text-success/);
    await expect(page.getByTestId("verification-attempts-cus_1005")).toHaveText(
      "1 / 3",
    );
    const ngoziLastReset = page.getByTestId("verification-last-reset-cus_1005");
    await expect(ngoziLastReset).toContainText(/\d{2} \w{3} \d{4}, \d{2}:\d{2}/);
    await expect(ngoziLastReset).not.toContainText("RST-BVN");
    await expect(ngoziLastReset).not.toContainText("Normal");
    await expect(page.getByTestId("reset-on-behalf-cus_1005")).toBeVisible();

    const pendingBadge = page
      .getByTestId("verification-status-cus_1010")
      .locator('[data-slot="badge"]');
    await expect(pendingBadge).toHaveText("Pending");
    await expect(pendingBadge).toHaveClass(/bg-warning-soft/);
    const noResetRow = rows.filter({ hasText: "No resets recorded" }).first();
    await expect(noResetRow).toBeVisible();

    // Administrative reset seed uses the same date-time-only Last Reset format.
    await expect(page.getByTestId("verification-attempts-cus_1009")).toHaveText(
      "0 / 3",
    );
    const ritaLastReset = page.getByTestId("verification-last-reset-cus_1009");
    await expect(ritaLastReset).toContainText(/\d{2} \w{3} \d{4}, \d{2}:\d{2}/);
    await expect(ritaLastReset).not.toContainText("RST-BVN");
    await expect(ritaLastReset).not.toContainText("Administrative");
    await expect(ritaLastReset).not.toContainText("Normal");

    // Search by customer name, customer ID, and masked BVN.
    const search = page.getByTestId("verification-search");
    await search.fill("Ngozi");
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText("Ngozi Eze");
    await search.fill("cus_1006");
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText("Samuel Balogun");
    await search.fill("222••••••120");
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText("Samuel Balogun");
    await search.fill("no such customer");
    await expect(page.getByTestId("verification-empty-state")).toBeVisible();
    await search.fill("");
    await expect(rows).toHaveCount(13);
  });

  test("resets BVN attempts on behalf with a mandatory reason and updates Customer Details, history and Activity Log", async ({
    page,
  }) => {
    await openSystemPageAsAdmin(page);
    await page.getByTestId("verification-search").fill("Ngozi Eze");
    const row = page.getByTestId("verification-row-cus_1005");
    await expect(row).toBeVisible();
    await row.getByRole("button", { name: "Reset on Behalf" }).click();

    const dialog = page.getByTestId("reset-on-behalf-dialog");
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole("heading", { name: "Reset on Behalf" }),
    ).toBeVisible();
    await expect(dialog).toContainText(
      "Reset this BVN's verification attempt counter to 0.",
    );
    await expect(dialog).toContainText("Ngozi Eze");
    await expect(dialog).toContainText("cus_1005");
    await expect(dialog).toContainText("222••••••201");
    await expect(dialog).toContainText("1 of 3 attempts used");
    const beneficiary = page.getByTestId("reset-on-behalf-beneficiary");
    await expect(beneficiary).toHaveValue("Demo Operator");
    await expect(beneficiary.locator("option")).toHaveCount(3);
    await expect(page.getByLabel("Reason")).toBeVisible();
    const reason = page.getByTestId("reset-on-behalf-reason");
    await expect(reason).toHaveAttribute(
      "placeholder",
      "Enter the reason for this reset.",
    );
    const confirm = page.getByTestId("confirm-reset-on-behalf");
    await expect(confirm).toBeDisabled();

    // Cancel closes without recording a reset.
    await page.getByTestId("reset-on-behalf-cancel").click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByTestId("verification-attempts-cus_1005")).toHaveText(
      "1 / 3",
    );
    await expect(page.getByTestId("admin-reset-metric-total")).toContainText(
      "2",
    );

    await row.getByRole("button", { name: "Reset on Behalf" }).click();
    await page
      .getByTestId("reset-on-behalf-beneficiary")
      .selectOption("Triumph Anazia");
    await page
      .getByTestId("reset-on-behalf-reason")
      .fill("Customer identity confirmed at branch; reset BVN attempts.");
    await expect(page.getByTestId("confirm-reset-on-behalf")).toBeEnabled();
    await page.getByTestId("confirm-reset-on-behalf").click();
    await expect(dialog).toHaveCount(0);
    await expect(
      page.getByTestId("verification-management-toast"),
    ).toContainText("BVN attempts reset for Ngozi Eze on behalf of Triumph Anazia");
    await expect(
      page.getByTestId("verification-management-toast"),
    ).toContainText("RST-BVN-2026-0109");

    // Table and summary update immediately; Last Reset shows only date/time.
    await expect(page.getByTestId("verification-attempts-cus_1005")).toHaveText(
      "0 / 3",
    );
    const updatedLastReset = page.getByTestId("verification-last-reset-cus_1005");
    await expect(updatedLastReset).toContainText(/\d{2} \w{3} \d{4}, \d{2}:\d{2}/);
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
    const activityPanel = page.getByTestId("admin-reset-activity-panel");
    await expect(activityPanel).toBeVisible();
    await expect(activityPanel).not.toContainText("RST-BVN-2026-0109");
    await expect(activityPanel).not.toContainText("→");
    const latestReset = page
      .locator('li[data-testid^="admin-reset-activity-"]')
      .filter({
        hasText:
          "Reason: Customer identity confirmed at branch; reset BVN attempts.",
      });
    await expect(latestReset).toHaveCount(1);
    await expect(latestReset).toContainText(
      "Administrator: System Administrator",
    );
    await expect(latestReset).toContainText("BVN: 222••••••201");
    await expect(latestReset).toContainText("On behalf of Triumph Anazia");
    await expect(latestReset).toContainText("Attempts reset: 1 attempt");
    await expect(latestReset).toContainText("Remaining attempts: 0");
    await expect(latestReset).toContainText(
      "Reason: Customer identity confirmed at branch; reset BVN attempts.",
    );

    // Customer Details reflects the new attempt counter and administrative history.
    await switchRole(page, "banking-operations");
    await openCustomerViaSidebar(page, "cus_1005");
    await page.getByTestId("customer-tab-kyc").click();
    const bvnCard = page.getByTestId("kyc-record-bvn");
    await expect(bvnCard).toContainText("0 / 3");
    await expect(bvnCard).toContainText("Reset limit reached");
    await expect(bvnCard).toContainText(
      "This BVN has reached its maximum of 2 resets within 24 hours. Contact a System Administrator.",
    );
    await expect(bvnCard).toContainText(
      "Administrative resets on this BVN: 1",
    );
    await expect(
      page.getByText("on behalf of Triumph Anazia"),
    ).toBeVisible();

    // Normal reset action is still blocked after the administrative reset.
    await page.getByTestId("kyc-actions-bvn").click();
    await expect(
      page.getByRole("menuitem", { name: "Reset Verification Limit" }),
    ).toHaveAttribute("aria-disabled", "true");
    await page.keyboard.press("Escape");

    // Reset history preserves prior normal resets and distinguishes the admin reset.
    await page.getByTestId("kyc-actions-bvn").click();
    await page.getByRole("menuitem", { name: "View Reset History" }).click();
    const resetDrawer = page.getByTestId("kyc-reset-history-drawer");
    await expect(resetDrawer).toContainText("Total successful resets: 3");
    const resetRows = resetDrawer.locator('[data-testid^="kyc-reset-row-"]');
    await expect(resetRows).toHaveCount(3);
    await expect(resetRows.nth(0)).toHaveAttribute(
      "data-reset-type",
      "administrative",
    );
    await expect(resetRows.nth(0)).toContainText("RST-BVN-2026-0109");
    await expect(resetRows.nth(0)).toContainText("System Administrator");
    await expect(resetRows.nth(0)).toContainText("Triumph Anazia");
    await expect(resetRows.nth(0)).toContainText(
      "Customer identity confirmed at branch; reset BVN attempts.",
    );
    await expect(resetRows.nth(0)).toContainText("Administrative");
    await expect(resetRows.nth(1)).toHaveAttribute("data-reset-type", "normal");
    await expect(resetRows.nth(1)).toContainText("RST-BVN-2026-0092");
    await expect(resetRows.nth(2)).toHaveAttribute("data-reset-type", "normal");
    await expect(resetRows.nth(2)).toContainText("RST-BVN-2026-0091");
    await page.keyboard.press("Escape");

    // Verification lookup history is preserved.
    await page.getByTestId("kyc-actions-bvn").click();
    await page.getByRole("menuitem", { name: "View Lookup History" }).click();
    await expect(
      page
        .getByTestId("kyc-lookup-history-drawer")
        .locator('[data-testid^="kyc-lookup-row-"]'),
    ).toHaveCount(1);
    await page.keyboard.press("Escape");

    // Activity Log records the administrative reset with attribution and reason.
    await page.getByTestId("customer-tab-activity").click();
    const log = page.getByTestId("activity-log-section");
    await expect(log).toContainText("Administrative verification reset");
    await expect(log).toContainText("Verification limit reset");
    await expect(log).toContainText("RST-BVN-2026-0109");
    await expect(log).toContainText("Triumph Anazia");
    await expect(log).toContainText(
      "Customer identity confirmed at branch; reset BVN attempts.",
    );

    // Reset persists across in-app navigation.
    await switchRole(page, "system-administrator");
    await openVerificationManagementViaSidebar(page);
    await expect(page.getByTestId("admin-reset-metric-total")).toContainText(
      "3",
    );
    await page.getByTestId("verification-search").fill("Ngozi Eze");
    await expect(page.getByTestId("verification-attempts-cus_1005")).toHaveText(
      "0 / 3",
    );
  });

  test("enforces System Administrator permissions for the management page and normal reset separation", async ({
    page,
  }) => {
    await openSystemPageAsAdmin(page);

    // System Administrator can reset on behalf through the page but does not
    // receive the normal Reset Verification Limit permission in Customer Details.
    await openCustomerViaSidebar(page, "cus_1001");
    await page.getByTestId("customer-tab-kyc").click();
    await page.getByTestId("kyc-actions-bvn").click();
    await expect(
      page.getByRole("menuitem", { name: "Reset Verification Limit" }),
    ).toHaveAttribute("aria-disabled", "true");
    await expect(
      page.getByText(
        "Your role does not include the Reset Verification Limit permission.",
      ),
    ).toBeVisible();
    await page.keyboard.press("Escape");

    // Compliance Officer cannot view Verification Management.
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
    await page.goto("/system/verification-management");
    await expect(page.getByTestId("verification-management")).toContainText(
      "Permission required",
    );
    await expect(page.getByTestId("bvn-records-table")).toHaveCount(0);
    await expect(page.getByTestId("reset-on-behalf-dialog")).toHaveCount(0);
  });
});
