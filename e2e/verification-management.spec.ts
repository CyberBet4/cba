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
}

test.describe("System Administrator — BVN Reset Exception Management", () => {
  test("shows Verification Management under System with summary metrics, seeded queue, filters and search", async ({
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

    // Demo Operator can view requests but cannot approve or reject.
    await expect(page.getByText(/View only — approval requires System Administrator/)).toBeVisible();

    await switchRole(page, "system-administrator");

    await expect(page.getByTestId("exception-metric-pending")).toContainText("3");
    await expect(page.getByTestId("exception-metric-approved")).toContainText("1");
    await expect(page.getByTestId("exception-metric-rejected")).toContainText("1");
    await expect(page.getByTestId("exception-metric-consumed")).toContainText("1");

    const rows = page.locator('[data-testid^="exception-row-"]');
    await expect(rows).toHaveCount(6);
    // Pending requests are prioritised by default.
    for (let index = 0; index < 3; index += 1) {
      await expect(rows.nth(index)).toHaveAttribute("data-status", "pending");
    }
    await expect(page.getByTestId("exception-row-RXR-BVN-2026-0101")).toContainText(
      "Ngozi Eze",
    );
    await expect(page.getByTestId("exception-row-RXR-BVN-2026-0101")).toContainText(
      "222••••••201",
    );
    await expect(
      page.getByTestId("exception-reset-count-RXR-BVN-2026-0101"),
    ).toHaveText("2");

    // Reason truncation with View more.
    const reasonMore = page.getByTestId("exception-reason-more-RXR-BVN-2026-0101");
    await expect(reasonMore).toBeVisible();
    await expect(page.getByTestId("exception-row-RXR-BVN-2026-0101")).toContainText(
      "…",
    );
    await reasonMore.click();
    await expect(page.getByTestId("reset-exception-drawer")).toContainText(
      "Customer visited the branch to complete business onboarding and needs one additional BVN verification attempt after the two normal resets were used.",
    );
    await page.keyboard.press("Escape");

    // Status filter.
    await page.getByTestId("exception-filter-status").selectOption("approved");
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText("RXR-BVN-2026-0041");
    await expect(rows.first()).toContainText("Adaeze Okafor");
    await expect(rows.first()).toHaveAttribute("data-status", "approved");
    await page.getByTestId("exception-filter-status").selectOption("rejected");
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toHaveAttribute("data-status", "rejected");
    await page.getByTestId("exception-filter-status").selectOption("consumed");
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toHaveAttribute("data-status", "consumed");
    await page.getByTestId("exception-filter-status").selectOption("all");

    // Requesting administrator filter.
    await page
      .getByTestId("exception-filter-requester")
      .selectOption("System Administrator");
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText("RXR-BVN-2026-0103");
    await page.getByTestId("exception-reset-filters").click();

    // Customer filter.
    await page.getByTestId("exception-filter-customer").selectOption("cus_1005");
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText("Ngozi Eze");
    await page.getByTestId("exception-reset-filters").click();

    // Search by customer name, request reference and masked BVN.
    await page.getByTestId("exception-search").fill("222••••••120");
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText("RXR-BVN-2026-0102");
    await page.getByTestId("exception-search").fill("RXR-BVN-2026-0104");
    await expect(rows).toHaveCount(1);
    await page.getByTestId("exception-search").fill("Olamide");
    await expect(rows).toHaveCount(1);
    await page.getByTestId("exception-search").fill("");
    await page.getByTestId("exception-filter-from").fill("2027-01-01");
    await expect(page.getByTestId("exception-empty-state")).toBeVisible();
    await page.getByTestId("exception-reset-filters").click();
    await expect(rows).toHaveCount(6);
  });

  test("shows request details, reset history and separated audit events", async ({
    page,
  }) => {
    await openSystemPageAsAdmin(page);

    // Rejected request details.
    await page.getByTestId("view-exception-RXR-BVN-2026-0104").click();
    let drawer = page.getByTestId("reset-exception-drawer");
    await expect(drawer).toBeVisible();
    await expect(page.getByTestId("exception-customer-info")).toContainText(
      "Olamide Adebayo",
    );
    await expect(page.getByTestId("exception-customer-info")).toContainText(
      "cus_1008",
    );
    await expect(page.getByTestId("exception-customer-info")).toContainText(
      "2019930021",
    );
    await expect(page.getByTestId("exception-customer-info")).toContainText(
      "222••••••021",
    );
    const resetInfo = page.getByTestId("exception-reset-info");
    await expect(resetInfo).toContainText("2 per rolling 24 hours");
    await expect(resetInfo).toContainText("Demo Operator (ADM-1001)");
    await expect(resetInfo).toContainText(
      "Customer BVN lookup failed during business account onboarding.",
    );
    await expect(resetInfo).toContainText(
      "Second BVN reset after repeated branch verification failures.",
    );
    await page.getByTestId("complete-reset-history-toggle").click();
    const resetTable = page.getByTestId("complete-reset-history-table");
    await expect(resetTable).toContainText("RST-BVN-2026-0098");
    await expect(resetTable).toContainText("RST-BVN-2026-0097");

    const requestInfo = page.getByTestId("exception-request-info");
    await expect(requestInfo).toContainText("RXR-BVN-2026-0104");
    await expect(requestInfo).toContainText("Demo Operator");
    await expect(requestInfo).toContainText("ADM-1001");
    await expect(requestInfo).toContainText("Rejected");
    await expect(requestInfo).toContainText("Not issued");
    await expect(requestInfo).toContainText(
      "Customer requested another BVN verification attempt after repeated failures during business account setup.",
    );
    const audit = page.getByTestId("exception-audit-trail");
    await expect(audit).toContainText("Request submitted");
    await expect(page.getByTestId("audit-event-rejected")).toContainText(
      "System Administrator (ADM-2000)",
    );
    await expect(page.getByTestId("audit-event-rejected")).toContainText(
      "Customer identity details have not yet been updated.",
    );
    await expect(page.getByTestId("audit-event-approved")).toHaveCount(0);
    await expect(page.getByTestId("approve-exception-button")).toHaveCount(0);
    await expect(page.getByTestId("reject-exception-button")).toHaveCount(0);
    await drawer.getByRole("button", { name: "Close", exact: true }).last().click();
    await expect(drawer).toHaveCount(0);

    // Approved request awaiting separate execution.
    await page.getByTestId("view-exception-RXR-BVN-2026-0041").click();
    drawer = page.getByTestId("reset-exception-drawer");
    await expect(page.getByTestId("exception-request-info")).toContainText(
      "EXC-BVN-2026-041",
    );
    await expect(page.getByTestId("audit-event-approved")).toContainText(
      "Amina Bello",
    );
    await expect(page.getByTestId("audit-event-approved")).toContainText(
      "authorised exactly one additional reset",
    );
    await expect(page.getByTestId("audit-event-consumed")).toHaveCount(0);
    await expect(drawer).toContainText("awaiting separate reset execution");
    await drawer.getByRole("button", { name: "Close", exact: true }).last().click();

    // Consumed request shows approval and reset execution as separate events.
    await page.getByTestId("view-exception-RXR-BVN-2026-0105").click();
    drawer = page.getByTestId("reset-exception-drawer");
    await expect(page.getByTestId("audit-event-approved")).toContainText(
      "EXC-BVN-2026-0105",
    );
    await expect(page.getByTestId("audit-event-consumed")).toContainText(
      "RST-BVN-2026-0106",
    );
    await expect(page.getByTestId("audit-event-consumed")).toContainText(
      "Demo Operator",
    );
    await expect(page.getByTestId("audit-event-consumed")).toContainText(
      "cannot be reused",
    );
    await drawer.getByRole("button", { name: "Close", exact: true }).last().click();
  });

  test("approves a pending request with mandatory reason without resetting the BVN attempt counter", async ({
    page,
  }) => {
    await openSystemPageAsAdmin(page);
    await page.getByTestId("view-exception-RXR-BVN-2026-0101").click();
    const drawer = page.getByTestId("reset-exception-drawer");
    await expect(page.getByTestId("approve-exception-button")).toBeEnabled();
    await expect(page.getByTestId("reject-exception-button")).toBeEnabled();
    await page.getByTestId("approve-exception-button").click();

    const dialog = page.getByTestId("approve-exception-dialog");
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole("heading", { name: "Approve Reset Exception" }),
    ).toBeVisible();
    await expect(dialog).toContainText("Ngozi Eze");
    await expect(dialog).toContainText("222••••••201");
    await expect(dialog).toContainText("Current reset count (last 24 hours)");
    await expect(dialog).toContainText("2");
    await expect(dialog).toContainText("Demo Operator (ADM-1001)");
    await expect(dialog).toContainText(
      "Customer visited the branch to complete business onboarding and needs one additional BVN verification attempt after the two normal resets were used.",
    );
    const reason = page.getByTestId("exception-approval-reason");
    await expect(page.getByLabel("Approval reason")).toBeVisible();
    await expect(reason).toHaveAttribute(
      "placeholder",
      "Enter the reason for approving this additional reset.",
    );
    const confirm = page.getByTestId("confirm-approve-exception");
    await expect(confirm).toBeDisabled();
    await reason.fill("Branch identity confirmed by the branch manager.");
    await expect(confirm).toBeEnabled();
    await confirm.click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByTestId("verification-management-toast")).toContainText(
      "attempt counter was not changed",
    );

    // Request becomes Approved with unique exception approval reference.
    await expect(drawer).toContainText("Approved");
    await expect(page.getByTestId("exception-request-info")).toContainText(
      "EXC-BVN-2026-0106",
    );
    await expect(page.getByTestId("audit-event-approved")).toContainText(
      "Branch identity confirmed by the branch manager.",
    );
    await expect(page.getByTestId("audit-event-approved")).toContainText(
      "System Administrator (ADM-2000)",
    );
    await expect(page.getByTestId("audit-event-consumed")).toHaveCount(0);
    await expect(page.getByTestId("approve-exception-button")).toHaveCount(0);
    await expect(page.getByTestId("exception-metric-pending")).toContainText("2");
    await expect(page.getByTestId("exception-metric-approved")).toContainText("2");
    await drawer.getByRole("button", { name: "Close", exact: true }).last().click();

    // Customer Details recognises approval; attempts remain unchanged.
    await openCustomerViaSidebar(page, "cus_1005");
    await page.getByTestId("customer-tab-kyc").click();
    await expect(page.getByTestId("kyc-record-bvn")).toContainText("1 / 3");
    await expect(page.getByTestId("kyc-record-bvn")).toContainText(
      "Successful resets",
    );
    await expect(page.getByTestId("kyc-exception-available-bvn")).toContainText(
      "EXC-BVN-2026-0106",
    );
    await expect(page.getByTestId("kyc-request-consumed-bvn")).toHaveCount(0);

    // System Administrator does not automatically get Reset Verification Limit.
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
  });

  test("rejects a pending request with mandatory reason and keeps restriction in place", async ({
    page,
  }) => {
    await openSystemPageAsAdmin(page);
    await page.getByTestId("view-exception-RXR-BVN-2026-0102").click();
    const drawer = page.getByTestId("reset-exception-drawer");
    await page.getByTestId("reject-exception-button").click();
    const dialog = page.getByTestId("reject-exception-dialog");
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole("heading", { name: "Reject Reset Exception Request" }),
    ).toBeVisible();
    await expect(dialog).toContainText("Samuel Balogun");
    await expect(dialog).toContainText("222••••••120");
    await expect(dialog).toContainText("Demo Operator (ADM-1001)");
    await expect(dialog).toContainText(
      "Customer completed in-branch identity confirmation and requests an additional BVN reset to finish onboarding.",
    );
    const reason = page.getByTestId("exception-rejection-reason");
    await expect(page.getByLabel("Rejection reason")).toBeVisible();
    await expect(reason).toHaveAttribute(
      "placeholder",
      "Explain why this exception request is being rejected.",
    );
    const confirm = page.getByTestId("confirm-reject-exception");
    await expect(confirm).toBeDisabled();
    await reason.fill(
      "Supporting identity document was not attached to the request.",
    );
    await expect(confirm).toBeEnabled();
    await confirm.click();
    await expect(dialog).toHaveCount(0);
    await expect(drawer).toContainText("Rejected");
    await expect(page.getByTestId("exception-request-info")).toContainText(
      "Not issued",
    );
    await expect(page.getByTestId("audit-event-rejected")).toContainText(
      "Supporting identity document was not attached to the request.",
    );
    await expect(page.getByTestId("audit-event-rejected")).toContainText(
      "System Administrator (ADM-2000)",
    );
    await expect(page.getByTestId("audit-event-approved")).toHaveCount(0);
    await expect(page.getByTestId("exception-metric-pending")).toContainText("2");
    await expect(page.getByTestId("exception-metric-rejected")).toContainText("2");
    await drawer.getByRole("button", { name: "Close", exact: true }).last().click();

    // Customer Details shows rejected request and continues blocking reset.
    await switchRole(page, "banking-operations");
    await openCustomerViaSidebar(page, "cus_1006");
    await page.getByTestId("customer-tab-kyc").click();
    await expect(page.getByTestId("kyc-request-rejected-bvn")).toContainText(
      "RXR-BVN-2026-0102",
    );
    await expect(page.getByTestId("kyc-request-rejected-bvn")).toContainText(
      "Supporting identity document was not attached to the request.",
    );
    await expect(page.getByTestId("kyc-exception-available-bvn")).toHaveCount(0);
    await expect(page.getByTestId("kyc-request-additional-reset-bvn")).toBeVisible();
    await page.getByTestId("kyc-actions-bvn").click();
    await expect(
      page.getByRole("menuitem", { name: "Reset Verification Limit" }),
    ).toHaveAttribute("aria-disabled", "true");
    await page.keyboard.press("Escape");
  });

  test("enforces permissions, self-approval block and duplicate pending prevention", async ({
    page,
  }) => {
    await openSystemPageAsAdmin(page);

    // System Administrator cannot approve/reject a request they submitted.
    await page.getByTestId("view-exception-RXR-BVN-2026-0103").click();
    const drawer = page.getByTestId("reset-exception-drawer");
    await expect(drawer).toContainText(
      "The administrator who requested an exception cannot approve or reject their own request",
    );
    await expect(page.getByTestId("approve-exception-button")).toBeDisabled();
    await expect(page.getByTestId("reject-exception-button")).toBeDisabled();
    await drawer.getByRole("button", { name: "Close", exact: true }).last().click();

    // Demo Operator can view but cannot approve or reject.
    await switchRole(page, "banking-operations");
    await page.getByTestId("view-exception-RXR-BVN-2026-0101").click();
    await expect(
      page.getByTestId("reset-exception-drawer"),
    ).toContainText(
      "Only a System Administrator with Approve Reset Exception permission can approve or reject requests.",
    );
    await expect(page.getByTestId("approve-exception-button")).toBeDisabled();
    await expect(page.getByTestId("reject-exception-button")).toBeDisabled();
    await page
      .getByTestId("reset-exception-drawer")
      .getByRole("button", { name: "Close", exact: true })
      .last()
      .click();

    // Pending request blocks duplicate submission and normal reset remains blocked.
    await openCustomerViaSidebar(page, "cus_1006");
    await page.getByTestId("customer-tab-kyc").click();
    await expect(page.getByTestId("kyc-request-pending-bvn")).toContainText(
      "RXR-BVN-2026-0102",
    );
    await expect(page.getByTestId("kyc-request-pending-bvn")).toContainText(
      "duplicate pending request cannot be submitted",
    );
    await expect(page.getByTestId("kyc-request-additional-reset-bvn")).toHaveCount(0);
    await page.getByTestId("kyc-actions-bvn").click();
    await expect(
      page.getByRole("menuitem", { name: "Reset Verification Limit" }),
    ).toHaveAttribute("aria-disabled", "true");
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
    await expect(page.getByTestId("exception-requests-table")).toHaveCount(0);
  });

  test("submits request from Customer Details, approves, executes separately, consumes once and preserves audit history", async ({
    page,
  }) => {
    await openWorkspace(page, "/customers/cus_1007");
    await expect(page.getByTestId("customer-profile")).toBeVisible();
    await page.getByTestId("customer-tab-kyc").click();

    const bvnCard = page.getByTestId("kyc-record-bvn");
    await expect(page.getByTestId("kyc-limit-reached-bvn")).toContainText(
      "Reset limit reached",
    );
    await expect(bvnCard).toContainText("1 / 3");
    await expect(page.getByTestId("kyc-request-additional-reset-bvn")).toBeVisible();
    await page.getByTestId("kyc-actions-bvn").click();
    await expect(
      page.getByRole("menuitem", { name: "Reset Verification Limit" }),
    ).toHaveAttribute("aria-disabled", "true");
    await page.keyboard.press("Escape");

    // Request modal: requires mandatory reason and does not grant reset.
    await page.getByTestId("kyc-request-additional-reset-bvn").click();
    const requestDialog = page.getByTestId("kyc-request-reset-dialog");
    await expect(requestDialog).toBeVisible();
    await expect(
      requestDialog.getByRole("heading", { name: "Request Additional Reset" }),
    ).toBeVisible();
    await expect(requestDialog).toContainText("Kemi Musa");
    await expect(requestDialog).toContainText("222••••••410");
    await expect(requestDialog).toContainText("Current reset count (last 24 hours)");
    await expect(requestDialog).toContainText("2");
    await expect(requestDialog).toContainText("Most recent reset date and time");
    const requestReason = page.getByTestId("kyc-request-reset-reason");
    await expect(requestReason).toHaveAttribute(
      "placeholder",
      "Explain why this additional BVN reset is required.",
    );
    const submitRequest = page.getByTestId("kyc-request-reset-submit");
    await expect(submitRequest).toBeDisabled();
    await requestReason.fill(
      "Customer visited the branch with valid identity documents and needs one additional BVN verification attempt.",
    );
    await expect(submitRequest).toBeEnabled();
    await submitRequest.click();
    await expect(requestDialog).toHaveCount(0);

    // Request is pending; duplicate pending requests are prevented; reset stays blocked.
    await expect(page.getByTestId("kyc-request-pending-bvn")).toContainText(
      "RXR-BVN-2026-0106",
    );
    await expect(page.getByTestId("kyc-request-pending-bvn")).toContainText(
      "Demo Operator",
    );
    await expect(page.getByTestId("kyc-request-additional-reset-bvn")).toHaveCount(0);
    await expect(page.getByTestId("kyc-exception-available-bvn")).toHaveCount(0);
    await page.getByTestId("kyc-actions-bvn").click();
    await expect(
      page.getByRole("menuitem", { name: "Reset Verification Limit" }),
    ).toHaveAttribute("aria-disabled", "true");
    await page.keyboard.press("Escape");

    // Switch to System Administrator and approve via Verification Management.
    await switchRole(page, "system-administrator");
    await openVerificationManagementViaSidebar(page);
    await expect(page.getByTestId("exception-metric-pending")).toContainText("4");
    await page.getByTestId("exception-search").fill("Kemi Musa");
    const newRow = page.getByTestId("exception-row-RXR-BVN-2026-0106");
    await expect(newRow).toBeVisible();
    await expect(newRow).toHaveAttribute("data-status", "pending");
    await newRow.getByRole("button", { name: "View Details" }).click();
    const drawer = page.getByTestId("reset-exception-drawer");
    await expect(drawer).toContainText("Kemi Musa");
    await expect(page.getByTestId("exception-request-info")).toContainText(
      "Customer visited the branch with valid identity documents and needs one additional BVN verification attempt.",
    );
    await page.getByTestId("approve-exception-button").click();
    await page
      .getByTestId("exception-approval-reason")
      .fill("Branch identity confirmed by the branch manager.");
    await page.getByTestId("confirm-approve-exception").click();
    await expect(page.getByTestId("reset-exception-drawer")).toContainText(
      "EXC-BVN-2026-0106",
    );
    await expect(page.getByTestId("exception-metric-pending")).toContainText("3");
    await expect(page.getByTestId("exception-metric-approved")).toContainText("2");
    await drawer.getByRole("button", { name: "Close", exact: true }).last().click();

    // Return to Customer Details: approval recognised, attempts unchanged, reset not executed yet.
    await openCustomerViaSidebar(page, "cus_1007");
    await page.getByTestId("customer-tab-kyc").click();
    await expect(page.getByTestId("kyc-limit-reached-bvn")).toContainText(
      "Reset limit reached",
    );
    await expect(page.getByTestId("kyc-exception-available-bvn")).toContainText(
      "EXC-BVN-2026-0106",
    );
    await expect(page.getByTestId("kyc-record-bvn")).toContainText("1 / 3");
    await expect(page.getByTestId("kyc-request-consumed-bvn")).toHaveCount(0);
    await page.getByTestId("kyc-actions-bvn").click();
    await expect(
      page.getByRole("menuitem", { name: "Reset Verification Limit" }),
    ).toHaveAttribute("aria-disabled", "true");
    await page.keyboard.press("Escape");

    // Approval is an authorisation only; reset history still has only the two normal resets.
    await page.getByTestId("kyc-actions-bvn").click();
    await page.getByRole("menuitem", { name: "View Reset History" }).click();
    let resetDrawer = page.getByTestId("kyc-reset-history-drawer");
    await expect(
      resetDrawer.locator('[data-testid^="kyc-reset-row-"]'),
    ).toHaveCount(2);
    await page.keyboard.press("Escape");

    // Demo Operator operates the separate reset under approved exception.
    await switchRole(page, "banking-operations");
    await page.getByTestId("kyc-actions-bvn").click();
    const resetItem = page.getByRole("menuitem", {
      name: "Reset Verification Limit",
    });
    await expect(resetItem).not.toHaveAttribute("aria-disabled", "true");
    await resetItem.click();
    const resetDialog = page.getByTestId("kyc-reset-dialog");
    await expect(resetDialog).toContainText("EXC-BVN-2026-0106");
    await expect(resetDialog).toContainText("consume");
    await expect(page.getByTestId("kyc-reset-reason")).toHaveAttribute(
      "placeholder",
      "Enter the reason for resetting this verification limit.",
    );
    await expect(page.getByTestId("confirm-kyc-reset")).toBeDisabled();
    await page
      .getByTestId("kyc-reset-reason")
      .fill("Executing approved additional BVN reset after branch identity verification.");
    await page.getByTestId("confirm-kyc-reset").click();
    await expect(resetDialog).toHaveCount(0);

    await expect(page.getByTestId("kyc-record-bvn")).toContainText("0 / 3");
    await expect(page.getByTestId("kyc-exception-available-bvn")).toHaveCount(0);
    const consumed = page.getByTestId("kyc-request-consumed-bvn");
    await expect(consumed).toContainText("EXC-BVN-2026-0106");
    await expect(consumed).toContainText("RXR-BVN-2026-0106");
    await expect(consumed).toContainText("RST-BVN-2026-");

    // Reset history references the exception approval and preserves earlier resets.
    await page.getByTestId("kyc-actions-bvn").click();
    await page.getByRole("menuitem", { name: "View Reset History" }).click();
    resetDrawer = page.getByTestId("kyc-reset-history-drawer");
    const resetRows = resetDrawer.locator('[data-testid^="kyc-reset-row-"]');
    await expect(resetRows).toHaveCount(3);
    await expect(resetRows.nth(0)).toHaveAttribute(
      "data-reset-type",
      "exception-authorised",
    );
    await expect(resetRows.nth(0)).toContainText("EXC-BVN-2026-0106");
    await expect(resetRows.nth(0)).toContainText(
      "Executing approved additional BVN reset after branch identity verification.",
    );
    await page.keyboard.press("Escape");

    // Approval is single-use: reset action is blocked again.
    await page.getByTestId("kyc-actions-bvn").click();
    await expect(
      page.getByRole("menuitem", { name: "Reset Verification Limit" }),
    ).toHaveAttribute("aria-disabled", "true");
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("kyc-request-additional-reset-bvn")).toBeVisible();

    // Activity Log reflects request, approval, reset execution and consumption.
    await page.getByTestId("customer-tab-activity").click();
    const log = page.getByTestId("activity-log-section");
    await expect(log).toContainText("Additional reset requested");
    await expect(log).toContainText("Reset exception approved");
    await expect(log).toContainText("Verification limit reset");
    await expect(log).toContainText("Exception approval consumed");
    await expect(log).toContainText("EXC-BVN-2026-0106");

    // Verification Management reflects the consumed request.
    await openVerificationManagementViaSidebar(page);
    await page.getByTestId("exception-search").fill("Kemi Musa");
    const consumedRow = page.getByTestId("exception-row-RXR-BVN-2026-0106");
    await expect(consumedRow).toHaveAttribute("data-status", "consumed");
    await consumedRow.getByRole("button", { name: "View Details" }).click();
    const finalDrawer = page.getByTestId("reset-exception-drawer");
    await expect(page.getByTestId("audit-event-consumed")).toContainText(
      "EXC-BVN-2026-0106",
    );
    await expect(page.getByTestId("audit-event-consumed")).toContainText(
      "Demo Operator",
    );
    await expect(page.getByTestId("audit-event-consumed")).toContainText(
      "cannot be reused",
    );
    await expect(page.getByTestId("approve-exception-button")).toHaveCount(0);
    await expect(page.getByTestId("reject-exception-button")).toHaveCount(0);
    await expect(finalDrawer).toContainText("Consumed");
  });
});
