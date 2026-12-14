import { expect, test, type Page } from "@playwright/test";

import { openWorkspace } from "./helpers";

async function openTierRequests(page: Page) {
  await openWorkspace(page, "/customers/tier-upgrade-requests");
  await expect(page.getByTestId("tier-upgrade-requests")).toBeVisible({
    timeout: 10000,
  });
}

async function openRequest(page: Page, requestId: string) {
  await page.getByTestId(`open-request-${requestId}`).click();
  await expect(page.getByTestId("tier-request-sidebar")).toBeVisible();
}

async function confirmDocumentApproval(page: Page) {
  const dialog = page.getByTestId("approve-document-dialog");
  await expect(dialog).toBeVisible();
  await page.getByTestId("approve-document-confirmation").click();
  await page.getByTestId("confirm-document-approval").click();
  await expect(dialog).toHaveCount(0);
}

test.describe("Tier 4 to Tier 5 upgrade request verification", () => {
  test("lists only Tier 4 to Tier 5 requests with summary counts and filters", async ({
    page,
  }) => {
    await openTierRequests(page);

    await expect(page.getByTestId("tier-summary-pending-review")).toContainText(
      "8",
    );
    await expect(page.getByTestId("tier-summary-approved")).toContainText("4");
    await expect(page.getByTestId("tier-summary-declined")).toContainText("2");

    await expect(
      page.getByRole("columnheader", { name: "Tier Upgrade" }),
    ).toBeVisible();
    await expect(page.getByTestId("tier-request-row")).toHaveCount(8);

    // Every request in the queue is a Tier 4 → Tier 5 request.
    const journeys = page.getByTestId("tier-journey");
    await expect(journeys).toHaveCount(8);
    for (let index = 0; index < 8; index += 1) {
      await expect(journeys.nth(index)).toContainText("Tier 4");
      await expect(journeys.nth(index)).toContainText("Tier 5");
    }

    // No other tier transition appears anywhere in the listing.
    await expect(page.getByText("Tier 3 → Tier 4")).toHaveCount(0);
    await expect(page.getByText("Tier 5 →")).toHaveCount(0);

    await expect(
      page.getByRole("button", { name: "Reset filters" }),
    ).toHaveCount(0);

    await expect(page.getByTestId("tier-tab-partner")).toBeVisible();
    await page.getByTestId("tier-tab-partner").click();
    await expect(page.getByTestId("tier-request-row")).toHaveCount(3);
    await page.getByTestId("tier-tab-all").click();

    await page.getByTestId("tier-tab-customer").click();
    await expect(page.getByTestId("tier-request-row")).toHaveCount(8);
    await page.getByTestId("tier-tab-all").click();

    const tierFilter = page.getByLabel("Requested tier");
    await expect(tierFilter.locator("option")).toHaveText([
      "All tiers",
      "Tier 1",
      "Tier 2",
      "Tier 3",
      "Tier 4",
      "Tier 5",
    ]);
    await tierFilter.selectOption("5");
    await expect(page.getByTestId("tier-request-row")).toHaveCount(8);

    await tierFilter.selectOption("3");
    await expect(page.getByTestId("tier-request-row")).toHaveCount(0);
    await expect(
      page.getByText("No requests match the current filters."),
    ).toBeVisible();
    await tierFilter.selectOption("all");

    await page.getByLabel("Status").selectOption("declined");
    await expect(page.getByTestId("tier-request-row")).toHaveCount(2);
    await page.getByLabel("Status").selectOption("all");

    await page.getByLabel("Search").fill("Adaeze");
    await expect(page.getByTestId("tier-request-row")).toHaveCount(1);
  });

  test("shows Tier 4 auto-approved documents awaiting Tier 5 review", async ({
    page,
  }) => {
    await openTierRequests(page);
    await openRequest(page, "tier_req_007");

    const sidebar = page.getByTestId("tier-request-sidebar");
    await expect(sidebar).toContainText("Tier upgrade");
    await expect(sidebar.getByTestId("tier-journey")).toContainText("Tier 4");
    await expect(sidebar.getByTestId("tier-journey")).toContainText("Tier 5");
    await expect(sidebar.getByTestId("customer-tier-badge")).toContainText(
      "Tier 4",
    );
    await expect(sidebar).toContainText("API / BAAS");
    await expect(sidebar).toContainText("Business Account");
    await expect(sidebar).toContainText("Partner Customer");

    const boardResolution = page.getByTestId(
      "tier-document-board-resolution",
    );
    await expect(boardResolution).toContainText("Auto-approved · Tier 4");
    await expect(boardResolution).toContainText(
      "Automatically approved during the Tier 4 upgrade",
    );
    await expect(boardResolution).toContainText(
      "Awaiting Tier 5 administrative review.",
    );
    await expect(boardResolution).toHaveAttribute(
      "data-document-status",
      "pending",
    );
    await expect(
      page.getByTestId("accept-document-board-resolution"),
    ).toBeVisible();
    await expect(
      page.getByTestId("reject-document-board-resolution"),
    ).toBeVisible();

    await boardResolution.getByRole("button", { name: "Review history" }).click();
    await expect(boardResolution).toContainText(
      "Automatically approved during Tier 4 upgrade",
    );
    await expect(boardResolution).toContainText(
      "Automatic (Tier 4 upgrade)",
    );

    await expect(page.getByTestId("approve-request-button")).toBeDisabled();
    await expect(page.getByText("Overall approval is blocked")).toBeVisible();
  });

  test("document approval requires explicit confirmation and does not approve the request", async ({
    page,
  }) => {
    await openTierRequests(page);
    await openRequest(page, "tier_req_003");

    const card = page.getByTestId("tier-document-cac-certificate");
    await page.getByTestId("accept-document-cac-certificate").click();

    const dialog = page.getByTestId("approve-document-dialog");
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole("heading", { name: "Approve Document?" }),
    ).toBeVisible();
    await expect(dialog).toContainText(
      "Have you reviewed this document and confirmed that the information provided is correct?",
    );
    await expect(dialog).toContainText(
      "I confirm that I have reviewed this document and verified that it is correct.",
    );

    const confirm = page.getByTestId("confirm-document-approval");
    await expect(confirm).toBeDisabled();

    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(card).toHaveAttribute("data-document-status", "pending");

    await page.getByTestId("accept-document-cac-certificate").click();
    await page.getByTestId("approve-document-confirmation").click();
    await expect(confirm).toBeEnabled();
    await confirm.click();

    await expect(card).toHaveAttribute("data-document-status", "accepted");
    await expect(card).toContainText("Accepted for Tier 5");
    await expect(card).toContainText("Demo Operator");
    await expect(page.getByTestId("tier-review-toast")).toContainText(
      "Document accepted.",
    );

    // Manual document acceptance alone must not approve the request or change
    // the customer tier.
    const sidebar = page.getByTestId("tier-request-sidebar");
    await expect(sidebar.getByText("Pending Review").first()).toBeVisible();
    await expect(page.getByTestId("customer-tier-badge")).toContainText(
      "Tier 4",
    );
    await expect(page.getByTestId("approve-request-button")).toBeDisabled();
  });

  test("approval requires every required document to be manually accepted", async ({
    page,
  }) => {
    await openTierRequests(page);
    await openRequest(page, "tier_req_001");

    await expect(page.getByTestId("approve-request-button")).toBeDisabled();
    await expect(page.getByText("Overall approval is blocked")).toBeVisible();

    await page.getByTestId("accept-document-proof-of-address").click();
    await confirmDocumentApproval(page);
    await expect(
      page.getByTestId("tier-document-proof-of-address"),
    ).toHaveAttribute("data-document-status", "accepted");

    // Customer remains at Tier 4 and the request stays pending until explicit
    // overall approval.
    await expect(page.getByTestId("customer-tier-badge")).toContainText(
      "Tier 4",
    );
    await expect(
      page.getByTestId("tier-request-sidebar").getByText("Pending Review").first(),
    ).toBeVisible();
    await expect(
      page.getByText(
        "All required documents are manually accepted for Tier 5. Overall approval is available.",
      ),
    ).toBeVisible();
    await expect(page.getByTestId("approve-request-button")).toBeEnabled();

    await page.getByTestId("approve-request-button").click();
    await expect(page.getByTestId("customer-tier-badge")).toContainText(
      "Tier 5",
    );
    await expect(
      page.getByText("This request is approved and read-only."),
    ).toBeVisible();
    await expect(page.getByTestId("tier-review-toast")).toContainText(
      "Customer tier updated to Tier 5.",
    );
    await expect(page.getByTestId("approve-request-button")).toHaveCount(0);
    await expect(page.getByTestId("decline-request-button")).toHaveCount(0);
    await expect(page.getByTestId("request-history-approved")).toContainText(
      "Tier 5",
    );
    await expect(page.getByTestId("tier-review-toast")).toContainText(
      "Customer tier updated to Tier 5.",
    );
  });

  test("rejecting a required document declines the request and reverts the customer to Tier 3", async ({
    page,
  }) => {
    await openTierRequests(page);
    await openRequest(page, "tier_req_003");

    await expect(page.getByTestId("approve-request-button")).toBeDisabled();
    await page.getByTestId("reject-document-cac-certificate").click();

    const dialog = page.getByTestId("reject-document-dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText(
      "Rejecting this required document declines the Tier 5 upgrade request and reverts the customer to Tier 3.",
    );

    // Other still requires an explanation.
    await dialog.getByLabel("Rejection reason").selectOption("other");
    await dialog.getByRole("button", { name: "Send Rejection" }).click();
    await expect(
      dialog.getByText("Provide a short explanation when selecting Other."),
    ).toBeVisible();

    await dialog
      .getByLabel("Rejection reason")
      .selectOption("missing-information");
    await dialog
      .getByLabel("Additional feedback (optional)")
      .fill("The uploaded certificate is missing page 2.");
    await dialog.getByRole("button", { name: "Send Rejection" }).click();

    const card = page.getByTestId("tier-document-cac-certificate");
    await expect(card).toHaveAttribute("data-document-status", "rejected");
    await expect(card).toContainText("Required information is missing");
    await expect(card).toContainText(
      "The uploaded certificate is missing page 2.",
    );

    // Original Tier 4 auto-approval history is preserved alongside the
    // Tier 5 rejection.
    await card.getByRole("button", { name: "Review history" }).click();
    await expect(card).toContainText(
      "Automatically approved during Tier 4 upgrade",
    );
    await expect(card).toContainText("Rejected during Tier 5 verification");

    const sidebar = page.getByTestId("tier-request-sidebar");
    await expect(sidebar.getByText("Declined").first()).toBeVisible();
    await expect(page.getByTestId("customer-tier-badge")).toContainText(
      "Tier 3",
    );
    await expect(
      page.getByText("This request is declined and read-only."),
    ).toBeVisible();
    await expect(page.getByText("Customer tier reverted to Tier 3.")).toBeVisible();
    await expect(page.getByTestId("approve-request-button")).toHaveCount(0);
    await expect(page.getByTestId("decline-request-button")).toHaveCount(0);

    const history = page.getByTestId("request-history");
    await expect(history.getByTestId("request-history-submitted")).toBeVisible();
    await expect(
      history.getByTestId("request-history-document-rejected"),
    ).toContainText("CAC Certificate");
    await expect(history.getByTestId("request-history-declined")).toContainText(
      "CAC Certificate",
    );
    await expect(history.getByTestId("request-history-declined")).toContainText(
      "Required information is missing",
    );
    await expect(history.getByTestId("request-history-declined")).toContainText(
      "The uploaded certificate is missing page 2.",
    );
    await expect(
      history.getByTestId("request-history-tier-reverted"),
    ).toContainText("Customer tier: Tier 3");

    await expect(page.getByTestId("tier-review-toast")).toContainText(
      "reverted to Tier 3",
    );

    await page.keyboard.press("Escape");
    await page.getByLabel("Status").selectOption("declined");
    await expect(
      page.locator('[data-request-id="tier_req_003"]'),
    ).toHaveAttribute("data-status", "declined");
  });

  test("overall request decline reverts the customer to Tier 3", async ({
    page,
  }) => {
    await openTierRequests(page);
    await openRequest(page, "tier_req_004");

    await page.getByTestId("decline-request-button").click();
    const dialog = page.getByTestId("decline-request-dialog");
    await expect(dialog).toContainText("reverts the customer to Tier 3");
    await dialog
      .getByLabel("Reason or internal note (optional)")
      .fill("Tier 5 criteria not met.");
    await dialog.getByRole("button", { name: "Decline Request" }).click();

    const sidebar = page.getByTestId("tier-request-sidebar");
    await expect(sidebar.getByText("Declined").first()).toBeVisible();
    await expect(page.getByTestId("customer-tier-badge")).toContainText(
      "Tier 3",
    );
    await expect(
      page.getByText("This request is declined and read-only."),
    ).toBeVisible();
    await expect(page.getByTestId("approve-request-button")).toHaveCount(0);

    const history = page.getByTestId("request-history");
    await expect(history.getByTestId("request-history-declined")).toContainText(
      "Tier 5 criteria not met.",
    );
    await expect(
      history.getByTestId("request-history-tier-reverted"),
    ).toContainText("Customer tier: Tier 3");
  });

  test("approved and declined requests remain inspectable and read-only", async ({
    page,
  }) => {
    await openTierRequests(page);
    await page.getByLabel("Status").selectOption("approved");
    await openRequest(page, "tier_req_005");

    const sidebar = page.getByTestId("tier-request-sidebar");
    await expect(sidebar.getByText("Approved").first()).toBeVisible();
    await expect(page.getByTestId("customer-tier-badge")).toContainText(
      "Tier 5",
    );
    await expect(
      page.getByText("This request is approved and read-only."),
    ).toBeVisible();
    await expect(
      page.getByTestId("accept-document-cac-certificate"),
    ).toHaveCount(0);
    await expect(
      page.getByTestId("reject-document-cac-certificate"),
    ).toHaveCount(0);

    await page
      .getByTestId("tier-document-cac-certificate")
      .getByRole("button", { name: "Review history" })
      .click();
    await expect(
      page
        .getByTestId("tier-document-cac-certificate")
        .getByText("Automatically approved during Tier 4 upgrade"),
    ).toBeVisible();
    await expect(page.getByTestId("request-history-approved")).toContainText(
      "Tier 5",
    );

    await page.keyboard.press("Escape");
    await page.getByLabel("Status").selectOption("declined");
    await openRequest(page, "tier_req_006");
    await expect(page.getByTestId("customer-tier-badge")).toContainText(
      "Tier 3",
    );
    await expect(
      page.getByTestId("tier-document-proof-of-address"),
    ).toContainText("Address is not clearly visible");
    await expect(page.getByTestId("request-history-declined")).toContainText(
      "Proof of Address",
    );
    await expect(
      page.getByTestId("request-history-tier-reverted"),
    ).toContainText("Customer tier: Tier 3");
  });

  test("shows submission channel and account type in table and sidebar", async ({
    page,
  }) => {
    await openTierRequests(page);

    const partnerRow = page.locator('[data-request-id="tier_req_007"]');
    await expect(partnerRow).toContainText("Business Account");
    await expect(partnerRow).toContainText("API / BAAS");
    await expect(partnerRow).toContainText("Musa Ventures");

    const personalRow = page.locator('[data-request-id="tier_req_010"]');
    await expect(personalRow).toContainText("Personal Account");
    await expect(personalRow).toContainText("USSD");

    const unrecordedRow = page.locator('[data-request-id="tier_req_013"]');
    await expect(unrecordedRow).toContainText("Not recorded");

    await openRequest(page, "tier_req_007");
    const sidebar = page.getByTestId("tier-request-sidebar");
    await expect(sidebar).toContainText("Account type");
    await expect(sidebar).toContainText("Business Account");
    await expect(sidebar).toContainText("Channel");
    await expect(sidebar).toContainText("API / BAAS");
    await expect(sidebar).toContainText("Partner Customer");
  });

  test("no bulk document review controls remain", async ({ page }) => {
    await openTierRequests(page);
    await openRequest(page, "tier_req_009");

    await expect(page.getByTestId("select-all-documents")).toHaveCount(0);
    await expect(page.getByTestId("bulk-reject-button")).toHaveCount(0);
    await expect(page.getByText(/documents selected/)).toHaveCount(0);
    await expect(
      page.getByRole("checkbox", { name: /Select .* documents?/ }),
    ).toHaveCount(0);

    await expect(
      page.getByTestId("accept-document-cac-certificate"),
    ).toBeVisible();
    await expect(
      page.getByTestId("reject-document-cac-certificate"),
    ).toBeVisible();
  });

  test("document previews open a full illustrative document", async ({
    page,
  }) => {
    await openTierRequests(page);
    await openRequest(page, "tier_req_001");

    await page.getByTestId("preview-document-cac-certificate").click();
    const preview = page.getByTestId("document-preview-dialog");
    await expect(preview).toBeVisible();
    await expect(preview.getByTestId("document-page-preview")).toBeVisible();
    await expect(preview.getByText(/original file is not stored/i)).toBeVisible();
  });
});
