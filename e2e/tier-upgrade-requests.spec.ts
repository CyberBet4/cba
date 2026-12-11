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

test.describe("Tier upgrade request document review", () => {
  test("lists requests with summary cards, tabs and filters", async ({
    page,
  }) => {
    await openTierRequests(page);

    const pending = page.getByTestId("tier-summary-pending-review");
    await expect(pending).toContainText("8");
    await expect(page.getByTestId("tier-summary-approved")).toContainText("4");
    await expect(page.getByTestId("tier-summary-declined")).toContainText("2");

    await expect(page.getByTestId("tier-tab-all")).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(page.getByTestId("tier-tab-partner")).toBeVisible();
    await expect(page.getByTestId("tier-request-row")).toHaveCount(8);

    await page.getByTestId("tier-tab-partner").click();
    await expect(page.getByTestId("tier-request-row")).toHaveCount(3);

    await page.getByTestId("tier-tab-all").click();
    await expect(
      page.getByRole("button", { name: "Reset filters" }),
    ).toHaveCount(0);
    await page.getByLabel("Status").selectOption("declined");
    await expect(page.getByTestId("tier-request-row")).toHaveCount(2);

    await page.getByLabel("Requested tier").selectOption("4");
    await expect(page.getByTestId("tier-request-row")).toHaveCount(1);
  });

  test("rejecting a document does not decline the overall request", async ({
    page,
  }) => {
    await openTierRequests(page);
    await openRequest(page, "tier_req_001");

    const address = page.getByTestId("tier-document-proof-of-address");
    await expect(address).toHaveAttribute("data-document-status", "pending");

    await page.getByTestId("reject-document-proof-of-address").click();
    const dialog = page.getByTestId("reject-document-dialog");
    await expect(dialog).toBeVisible();

    await dialog
      .getByLabel("Rejection reason")
      .selectOption("address-not-visible");
    await dialog
      .getByLabel("Additional feedback (optional)")
      .fill("The address line is blurred.");
    await dialog.getByRole("button", { name: "Send Rejection" }).click();

    await expect(address).toHaveAttribute("data-document-status", "rejected");
    await expect(address).toContainText("Address is not clearly visible");
    await expect(address).toContainText("The address line is blurred.");

    // Overall request must stay pending and approval must stay blocked.
    await expect(
      page.getByTestId("tier-request-sidebar").getByText("Pending Review").first(),
    ).toBeVisible();
    await expect(page.getByTestId("decline-request-button")).toBeVisible();
    await expect(page.getByTestId("approve-request-button")).toBeDisabled();

    await page.keyboard.press("Escape");
    await expect(page.getByTestId("tier-request-row").first()).toBeVisible();
    await page.getByLabel("Status").selectOption("declined");
    await expect(page.getByTestId("tier-request-row")).toHaveCount(2);
  });

  test("other rejection reason requires an explanation", async ({ page }) => {
    await openTierRequests(page);
    await openRequest(page, "tier_req_001");

    await page.getByTestId("reject-document-proof-of-address").click();
    const dialog = page.getByTestId("reject-document-dialog");
    await dialog.getByLabel("Rejection reason").selectOption("other");
    await dialog.getByRole("button", { name: "Send Rejection" }).click();

    await expect(
      dialog.getByText("Provide a short explanation when selecting Other."),
    ).toBeVisible();
    await expect(dialog).toBeVisible();
  });

  test("approval unlocks only after all required documents are accepted", async ({
    page,
  }) => {
    await openTierRequests(page);
    await openRequest(page, "tier_req_001");

    await expect(page.getByTestId("approve-request-button")).toBeDisabled();
    await expect(page.getByText("Overall approval is blocked")).toBeVisible();

    await page.getByTestId("accept-document-proof-of-address").click();
    await confirmDocumentApproval(page);
    await expect(page.getByTestId("tier-document-proof-of-address")).toHaveAttribute(
      "data-document-status",
      "accepted",
    );
    await expect(
      page.getByText("All required documents are accepted. Overall approval is available."),
    ).toBeVisible();
    await expect(page.getByTestId("approve-request-button")).toBeEnabled();

    await page.getByTestId("approve-request-button").click();
    await expect(page.getByText("This request is approved and read-only.")).toBeVisible();
    await expect(page.getByTestId("approve-request-button")).toHaveCount(0);
    await expect(page.getByTestId("decline-request-button")).toHaveCount(0);
  });

  test("document approval requires explicit confirmation", async ({ page }) => {
    await openTierRequests(page);
    await openRequest(page, "tier_req_001");

    const card = page.getByTestId("tier-document-proof-of-address");
    await page.getByTestId("accept-document-proof-of-address").click();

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

    await page.getByTestId("accept-document-proof-of-address").click();
    await page.getByTestId("approve-document-confirmation").click();
    await expect(confirm).toBeEnabled();
    await confirm.click();

    await expect(card).toHaveAttribute("data-document-status", "accepted");
    await expect(card).toContainText("Demo Operator");
    await expect(page.getByTestId("tier-review-toast")).toContainText(
      "Document accepted.",
    );
  });

  test("approved requests remain inspectable and read-only", async ({ page }) => {
    await openTierRequests(page);
    await page.getByLabel("Status").selectOption("approved");
    await openRequest(page, "tier_req_005");

    await expect(
      page.getByTestId("tier-request-sidebar").getByText("Approved").first(),
    ).toBeVisible();
    await expect(page.getByText("This request is approved and read-only.")).toBeVisible();
    await expect(page.getByTestId("accept-document-cac-certificate")).toHaveCount(0);
    await expect(page.getByTestId("reject-document-cac-certificate")).toHaveCount(0);

    await page.getByTestId("tier-document-cac-certificate").getByRole("button", {
      name: "Review history",
    }).click();
    await expect(page.getByText("Current submission").first()).toBeVisible();
  });

  test("shows current to requested tier in table and sidebar", async ({
    page,
  }) => {
    await openTierRequests(page);

    await expect(
      page.getByRole("columnheader", { name: "Tier Upgrade" }),
    ).toBeVisible();

    const multiLevelRow = page.locator('[data-request-id="tier_req_003"]');
    await expect(multiLevelRow.getByTestId("tier-journey")).toContainText(
      "Tier 2",
    );
    await expect(multiLevelRow.getByTestId("tier-journey")).toContainText(
      "Tier 3",
    );

    const singleLevelRow = page.locator('[data-request-id="tier_req_004"]');
    await expect(singleLevelRow.getByTestId("tier-journey")).toContainText(
      "Tier 1",
    );
    await expect(singleLevelRow.getByTestId("tier-journey")).toContainText(
      "Tier 2",
    );

    await openRequest(page, "tier_req_003");
    const sidebar = page.getByTestId("tier-request-sidebar");
    await expect(sidebar).toContainText("Tier upgrade");
    await expect(sidebar.getByTestId("tier-journey")).toContainText("Tier 2");
    await expect(sidebar.getByTestId("tier-journey")).toContainText("Tier 3");
  });

  test("supports the full Tier 1 to Tier 5 range", async ({ page }) => {
    await openTierRequests(page);

    const tierFilter = page.getByLabel("Requested tier");
    await expect(tierFilter.locator("option")).toHaveText([
      "All tiers",
      "Tier 1",
      "Tier 2",
      "Tier 3",
      "Tier 4",
      "Tier 5",
    ]);
    await expect(tierFilter.locator('option[value="6"]')).toHaveCount(0);
    await expect(page.getByText("Tier 6")).toHaveCount(0);

    await tierFilter.selectOption("5");
    await expect(page.getByTestId("tier-request-row")).toHaveCount(2);

    const highTierRow = page.locator('[data-request-id="tier_req_008"]');
    await expect(highTierRow.getByTestId("tier-journey-current")).toContainText(
      "Tier 3",
    );
    await expect(
      highTierRow.getByTestId("tier-journey-requested"),
    ).toContainText("Tier 5");

    const fourToFiveRow = page.locator('[data-request-id="tier_req_014"]');
    await expect(fourToFiveRow.getByTestId("tier-journey-current")).toContainText(
      "Tier 4",
    );
    await expect(
      fourToFiveRow.getByTestId("tier-journey-requested"),
    ).toContainText("Tier 5");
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

    // Each document can still be reviewed individually.
    await expect(page.getByTestId("accept-document-cac-certificate")).toBeVisible();
    await expect(page.getByTestId("reject-document-cac-certificate")).toBeVisible();
  });

  test("document previews open a full illustrative document", async ({ page }) => {
    await openTierRequests(page);
    await openRequest(page, "tier_req_001");

    await page.getByTestId("preview-document-cac-certificate").click();
    const preview = page.getByTestId("document-preview-dialog");
    await expect(preview).toBeVisible();
    await expect(preview.getByTestId("document-page-preview")).toBeVisible();
    await expect(
      preview.getByText(/original file is not stored/i),
    ).toBeVisible();
  });

  test("request-level decline stays separate from document review", async ({
    page,
  }) => {
    await openTierRequests(page);
    await openRequest(page, "tier_req_004");

    await page.getByTestId("decline-request-button").click();
    const dialog = page.getByTestId("decline-request-dialog");
    await dialog
      .getByLabel("Reason or internal note (optional)")
      .fill("Tier criteria not met.");
    await dialog.getByRole("button", { name: "Decline Request" }).click();

    await expect(
      page.getByTestId("tier-request-sidebar").getByText("Declined").first(),
    ).toBeVisible();
    await expect(page.getByText("This request is declined and read-only.")).toBeVisible();
    await expect(page.getByTestId("approve-request-button")).toHaveCount(0);
  });
});
