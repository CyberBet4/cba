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
    await expect(page.getByText(/Lookup reset enabled/)).toBeVisible();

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
    await expect(ritaReset).toContainText("Administrative lookup reset");
    await expect(ritaReset).toContainText("Administrator: System Administrator");
    await expect(ritaReset).toContainText("BVN: 222••••••812");
    await expect(ritaReset).toContainText(/\d{2} \w{3} \d{4}/);
    await expect(ritaReset).toContainText("Lookup opportunity restored: 1");
    await expect(ritaReset).toContainText("Attempts used: 1 (unchanged)");
    await expect(ritaReset).not.toContainText("Attempts reset");
    await expect(ritaReset).not.toContainText("On behalf of");
    await expect(ritaReset).toContainText(
      "Reason: Customer identity confirmed at branch; BVN attempts reset on behalf of Banking Operations.",
    );
    const johnReset = page.getByTestId("admin-reset-activity-RST-BVN-2026-0089");
    await expect(johnReset).toContainText("Administrative lookup reset");
    await expect(johnReset).toContainText("Administrator: System Administrator");
    await expect(johnReset).toContainText("BVN: 222••••••819");
    await expect(johnReset).toContainText("Lookup opportunity restored: 1");
    await expect(johnReset).toContainText("Attempts used: 3 (unchanged)");
    await expect(johnReset).not.toContainText("Attempts reset");
    await expect(johnReset).not.toContainText("On behalf of");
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

    // Administrative lookup reset seeds preserve the verification attempt counter.
    await expect(page.getByTestId("verification-attempts-cus_1009")).toHaveText(
      "1 / 3",
    );
    await expect(page.getByTestId("verification-attempts-cus_1011")).toHaveText(
      "3 / 3",
    );
    // Administrative lookup reset seed uses date-time-only Last Reset format.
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

  test("restores one BVN lookup opportunity on behalf with a mandatory reason and preserves attempts, history and Activity Log", async ({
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
      "Restore one BVN/NIN verification lookup opportunity for this customer.",
    );
    await expect(dialog).toContainText("Ngozi Eze");
    await expect(dialog).toContainText("cus_1005");
    await expect(dialog).toContainText("Masked BVN/NIN");
    await expect(dialog).toContainText("222••••••201");
    await expect(dialog).toContainText("1 of 3 attempts used");
    await expect(
      page.getByTestId("reset-on-behalf-beneficiary"),
    ).toHaveCount(0);
    await expect(page.getByLabel("Beneficiary administrator")).toHaveCount(0);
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
      .getByTestId("reset-on-behalf-reason")
      .fill("Customer identity confirmed at branch; restore lookup access.");
    await expect(page.getByTestId("confirm-reset-on-behalf")).toBeEnabled();
    await page.getByTestId("confirm-reset-on-behalf").click();
    await expect(dialog).toHaveCount(0);
    await expect(
      page.getByTestId("verification-management-toast"),
    ).toContainText(
      "Verification lookup opportunity restored for Ngozi Eze.",
    );
    await expect(
      page.getByTestId("verification-management-toast"),
    ).toContainText("RST-BVN-2026-0109");

    // Table and summary update immediately; attempts are unchanged.
    await expect(page.getByTestId("verification-attempts-cus_1005")).toHaveText(
      "1 / 3",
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
          "Reason: Customer identity confirmed at branch; restore lookup access.",
      });
    await expect(latestReset).toHaveCount(1);
    await expect(latestReset).toContainText("Administrative lookup reset");
    await expect(latestReset).toContainText(
      "Administrator: System Administrator",
    );
    await expect(latestReset).toContainText("BVN: 222••••••201");
    await expect(latestReset).toContainText("Lookup opportunity restored: 1");
    await expect(latestReset).toContainText("Attempts used: 1 (unchanged)");
    await expect(latestReset).not.toContainText("On behalf of");
    await expect(latestReset).not.toContainText("Attempts reset");
    await expect(latestReset).not.toContainText("Remaining attempts");
    await expect(latestReset).toContainText(
      "Reason: Customer identity confirmed at branch; restore lookup access.",
    );

    // Customer Details preserves attempts and normal reset limits but shows the lookup opportunity.
    await switchRole(page, "banking-operations");
    await openCustomerViaSidebar(page, "cus_1005");
    await page.getByTestId("customer-tab-kyc").click();
    const bvnCard = page.getByTestId("kyc-record-bvn");
    await expect(bvnCard).toContainText("1 / 3");
    await expect(bvnCard).toContainText("Reset limit reached");
    await expect(bvnCard).toContainText(
      "This BVN has reached its maximum of 2 resets within 24 hours. Contact a System Administrator.",
    );
    await expect(bvnCard).toContainText(
      "Administrative lookup resets on this BVN: 1",
    );
    await expect(page.getByTestId("kyc-lookup-opportunities-bvn")).toContainText(
      "1",
    );
    await expect(
      page.getByText("on behalf of Triumph Anazia"),
    ).toHaveCount(0);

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
    await expect(resetRows.nth(0)).toContainText(
      "Customer identity confirmed at branch; restore lookup access.",
    );
    await expect(resetRows.nth(0)).toContainText(
      "Administrative lookup reset",
    );
    await expect(resetRows.nth(0)).not.toContainText("Triumph Anazia");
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
    await expect(log).toContainText("Administrative lookup reset");
    await expect(log).toContainText("Verification limit reset");
    await expect(log).toContainText("RST-BVN-2026-0109");
    await expect(log).toContainText(
      "Customer identity confirmed at branch; restore lookup access.",
    );
    await expect(log).not.toContainText("Triumph Anazia");

    // Reset persists across in-app navigation.
    await switchRole(page, "system-administrator");
    await openVerificationManagementViaSidebar(page);
    await expect(page.getByTestId("admin-reset-metric-total")).toContainText(
      "3",
    );
    await page.getByTestId("verification-search").fill("Ngozi Eze");
    await expect(page.getByTestId("verification-attempts-cus_1005")).toHaveText(
      "1 / 3",
    );
  });

  test("grants one additional lookup without changing attempts and consumes it on the next lookup", async ({
    page,
  }) => {
    await openWorkspace(page, "/customers/cus_1005");
    await expect(page.getByTestId("customer-profile")).toBeVisible({
      timeout: 10000,
    });
    await page.getByTestId("customer-tab-kyc").click();
    const kycCard = page.getByTestId("kyc-record-bvn");

    // Exhaust the three normal verification attempts.
    for (const expectedAfter of ["2 / 3", "3 / 3"]) {
      await page.getByTestId("kyc-update-bvn").click();
      const verifyDialog = page.getByTestId("kyc-verify-dialog");
      await expect(verifyDialog).toBeVisible();
      await expect(page.getByTestId("kyc-verify-submit")).toBeEnabled();
      await page.getByTestId("kyc-verify-submit").click();
      await expect(page.getByTestId("kyc-verify-success")).toBeVisible();
      await page.getByTestId("kyc-verify-done").click();
      await expect(verifyDialog).toHaveCount(0);
      await expect(kycCard).toContainText(expectedAfter);
    }
    await page.getByTestId("kyc-update-bvn").click();
    const blockedDialog = page.getByTestId("kyc-verify-dialog");
    await expect(page.getByTestId("kyc-verify-limit-blocked")).toBeVisible();
    await expect(page.getByTestId("kyc-verify-submit")).toBeDisabled();
    await expect(page.getByTestId("kyc-verify-attempts")).toHaveText(
      "3 of 3 attempts used · 0 remaining",
    );
    await page.getByTestId("kyc-verify-cancel").click();
    await expect(blockedDialog).toHaveCount(0);
    await expect(kycCard).toContainText("Reset limit reached");
    await expect(page.getByTestId("kyc-lookup-opportunities-bvn")).toContainText(
      "0",
    );

    // System Administrator restores one lookup opportunity without resetting attempts.
    await switchRole(page, "system-administrator");
    await openVerificationManagementViaSidebar(page);
    await page.getByTestId("verification-search").fill("Ngozi Eze");
    const row = page.getByTestId("verification-row-cus_1005");
    await expect(page.getByTestId("verification-attempts-cus_1005")).toHaveText(
      "3 / 3",
    );
    await row.getByRole("button", { name: "Reset on Behalf" }).click();
    const resetDialog = page.getByTestId("reset-on-behalf-dialog");
    await expect(resetDialog).toContainText(
      "Restore one BVN/NIN verification lookup opportunity for this customer.",
    );
    await expect(
      page.getByTestId("reset-on-behalf-beneficiary"),
    ).toHaveCount(0);
    await page
      .getByTestId("reset-on-behalf-reason")
      .fill("Customer identity confirmed at branch; restore lookup access.");
    await page.getByTestId("confirm-reset-on-behalf").click();
    await expect(resetDialog).toHaveCount(0);
    await expect(
      page.getByTestId("verification-attempts-cus_1005"),
    ).toHaveText("3 / 3");
    await expect(
      page.getByTestId("verification-management-toast"),
    ).toContainText(
      "Verification lookup opportunity restored for Ngozi Eze.",
    );

    // Customer can perform one extra lookup while attempts stay at 3/3.
    await switchRole(page, "banking-operations");
    await openCustomerViaSidebar(page, "cus_1005");
    await page.getByTestId("customer-tab-kyc").click();
    await expect(kycCard).toContainText("3 / 3");
    await expect(kycCard).toContainText("Reset limit reached");
    await expect(page.getByTestId("kyc-lookup-opportunities-bvn")).toContainText(
      "1",
    );
    await page.getByTestId("kyc-update-bvn").click();
    const extraDialog = page.getByTestId("kyc-verify-dialog");
    await expect(extraDialog).toBeVisible();
    await expect(page.getByTestId("kyc-verify-attempts")).toHaveText(
      "3 of 3 attempts used · 0 remaining",
    );
    await expect(
      page.getByTestId("kyc-verify-lookup-opportunities"),
    ).toContainText("Additional verification lookup opportunities: 1");
    await expect(page.getByTestId("kyc-verify-limit-blocked")).toHaveCount(0);
    await expect(page.getByTestId("kyc-verify-submit")).toBeEnabled();
    await page.getByTestId("kyc-verify-submit").click();
    await expect(page.getByTestId("kyc-verify-success")).toBeVisible();
    await page.getByTestId("kyc-verify-done").click();
    await expect(extraDialog).toHaveCount(0);

    // Opportunity was consumed and the normal attempt counter stayed unchanged.
    await expect(kycCard).toContainText("3 / 3");
    await expect(page.getByTestId("kyc-lookup-opportunities-bvn")).toContainText(
      "0",
    );
    await page.getByTestId("kyc-actions-bvn").click();
    await page.getByRole("menuitem", { name: "View Lookup History" }).click();
    const lookupRows = page
      .getByTestId("kyc-lookup-history-drawer")
      .locator('[data-testid^="kyc-lookup-row-"]');
    await expect(lookupRows.nth(0)).toContainText("Extra lookup");
    await page.keyboard.press("Escape");

    await page.getByTestId("kyc-update-bvn").click();
    await expect(page.getByTestId("kyc-verify-limit-blocked")).toBeVisible();
    await expect(page.getByTestId("kyc-verify-submit")).toBeDisabled();
    await expect(
      page.getByTestId("kyc-verify-lookup-opportunities"),
    ).toHaveCount(0);
    await page.getByTestId("kyc-verify-cancel").click();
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
