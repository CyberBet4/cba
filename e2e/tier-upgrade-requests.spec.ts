import { expect, test, type Page } from "@playwright/test";

import { openWorkspace } from "./helpers";

async function openTierRequests(page: Page) {
  await openWorkspace(page, "/customers/tier-upgrade-requests");
  await expect(page.getByTestId("tier-upgrade-requests")).toBeVisible({
    timeout: 10000,
  });
}

async function openRequest(page: Page, requestId: string) {
  const target = page.getByTestId(`open-request-${requestId}`);
  for (let attempt = 0; attempt < 5; attempt += 1) {
    if ((await target.count()) > 0) break;
    const next = page.getByRole("button", { name: "Next", exact: true });
    await expect(next).toBeEnabled();
    await next.click();
  }
  await target.click();
  await expect(page.getByTestId("tier-request-sidebar")).toBeVisible();
}

async function confirmDocumentApproval(page: Page) {
  const dialog = page.getByTestId("approve-document-dialog");
  await expect(dialog).toBeVisible();
  await page.getByTestId("approve-document-confirmation").click();
  await page.getByTestId("confirm-document-approval").click();
  await expect(dialog).toHaveCount(0);
}

const TIER4_DOCUMENTS = [
  { name: "Proof of Address", slug: "proof-of-address" },
  {
    name: "Memorandum & Articles of Association",
    slug: "memorandum-and-articles-of-association",
  },
  {
    name: "Certificate of Incorporation",
    slug: "certificate-of-incorporation",
  },
  { name: "Board Resolution", slug: "board-resolution" },
] as const;

test.describe("Tier upgrade request verification", () => {
  test("lists both upgrade paths with summary counts and filters", async ({
    page,
  }) => {
    await openTierRequests(page);

    await expect(page.getByTestId("tier-summary-pending-review")).toContainText(
      "10",
    );
    await expect(page.getByTestId("tier-summary-approved")).toContainText("4");
    await expect(page.getByTestId("tier-summary-declined")).toContainText("2");

    await expect(
      page.getByRole("columnheader", { name: "Tier Upgrade" }),
    ).toBeVisible();
    await expect(page.getByTestId("tier-request-row")).toHaveCount(8);

    // Both supported upgrade paths appear in the same listing.
    const journeys = page.getByTestId("tier-journey");
    await expect(journeys).toHaveCount(8);
    await expect(journeys.nth(0)).toContainText("Tier 3");
    await expect(journeys.nth(0)).toContainText("Tier 4");
    await expect(journeys.nth(1)).toContainText("Tier 3");
    await expect(journeys.nth(1)).toContainText("Tier 4");
    for (let index = 2; index < 8; index += 1) {
      await expect(journeys.nth(index)).toContainText("Tier 4");
      await expect(journeys.nth(index)).toContainText("Tier 5");
    }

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
    await tierFilter.selectOption("4");
    await expect(page.getByTestId("tier-request-row")).toHaveCount(2);
    await expect(page.getByTestId("tier-request-row").first()).toContainText(
      "Chinedu Nwankwo",
    );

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
    await page.getByLabel("Search").fill("Kelechi");
    await expect(page.getByTestId("tier-request-row")).toHaveCount(1);
    await expect(page.getByTestId("tier-request-row")).toContainText(
      "Tier 4",
    );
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
    await expect(page.getByTestId("tier-request-sidebar")).toHaveCount(0);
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
    await expect(page.getByTestId("tier-request-sidebar")).toHaveCount(0);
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

  test("shows four required Tier 3 → Tier 4 documents and optional company directors", async ({
    page,
  }) => {
    await openTierRequests(page);
    await openRequest(page, "tier_req_015");

    const sidebar = page.getByTestId("tier-request-sidebar");
    await expect(sidebar.getByTestId("tier-journey")).toContainText("Tier 3");
    await expect(sidebar.getByTestId("tier-journey")).toContainText("Tier 4");
    await expect(page.getByTestId("customer-tier-badge")).toContainText(
      "Tier 3",
    );
    await expect(
      sidebar.getByRole("heading", { name: "Required documents" }),
    ).toBeVisible();
    await expect(
      sidebar.locator('[data-testid^="tier-document-"]'),
    ).toHaveCount(4);

    for (const document of TIER4_DOCUMENTS) {
      const card = page.getByTestId(`tier-document-${document.slug}`);
      await expect(card).toContainText(document.name);
      await expect(card).toHaveAttribute("data-document-status", "pending");
      await expect(card).toContainText(
        "Awaiting Tier 4 administrative review.",
      );
      await expect(
        page.getByTestId(`accept-document-${document.slug}`),
      ).toBeVisible();
      await expect(
        page.getByTestId(`reject-document-${document.slug}`),
      ).toBeVisible();

      await page.getByTestId(`preview-document-${document.slug}`).click();
      const preview = page.getByTestId("document-preview-dialog");
      await expect(preview).toBeVisible();
      await expect(preview).toContainText(document.name);
      await page.keyboard.press("Escape");
      await expect(preview).toHaveCount(0);
    }

    await expect(page.getByTestId("approve-request-button")).toBeDisabled();
    await expect(page.getByText("Overall approval is blocked")).toBeVisible();
    await expect(sidebar).toContainText("Proof of Address (Pending Review)");
    await expect(sidebar).toContainText(
      "Memorandum & Articles of Association (Pending Review)",
    );
    await expect(sidebar).toContainText(
      "Certificate of Incorporation (Pending Review)",
    );
    await expect(sidebar).toContainText("Board Resolution (Pending Review)");

    const directors = page.getByTestId("company-directors-section");
    await expect(
      directors.getByRole("heading", { name: "Company Directors (2)" }),
    ).toBeVisible();
    await expect(directors).toContainText("Optional");
    await expect(directors).toContainText("Chinedu Nwankwo");
    await expect(directors).toContainText("chinedu.nwankwo@example.com");
    await expect(directors).toContainText("Amaka Nwankwo");
    await expect(directors).toContainText("amaka.nwankwo@example.com");
    await expect(page.getByTestId("company-director-details-1")).toHaveCount(0);

    await page.getByTestId("company-director-toggle-1").click();
    const firstDirector = page.getByTestId("company-director-details-1");
    await expect(firstDirector).toBeVisible();
    await expect(firstDirector).toContainText("First Name");
    await expect(firstDirector).toContainText("Chinedu");
    await expect(firstDirector).toContainText("Last Name");
    await expect(firstDirector).toContainText("Nwankwo");
    await expect(firstDirector).toContainText("Email");
    await expect(firstDirector).toContainText("chinedu.nwankwo@example.com");
    await expect(firstDirector).toContainText("Phone Number");
    await expect(firstDirector).toContainText("+234 803 555 0115");
    await expect(firstDirector).toContainText("Date of Birth");
    await expect(firstDirector).toContainText("12 Apr 1986");
    await expect(firstDirector).toContainText("Means of Identification");
    await expect(firstDirector).toContainText("National Identity Card (NIN)");
    await expect(
      page.getByTestId("company-director-toggle-1"),
    ).toContainText("Hide details");

    await page.getByTestId("company-director-toggle-1").click();
    await expect(page.getByTestId("company-director-details-1")).toHaveCount(0);

    await page.getByTestId("company-director-toggle-2").click();
    const secondDirector = page.getByTestId("company-director-details-2");
    await expect(secondDirector).toContainText("Amaka");
    await expect(secondDirector).toContainText("amaka.nwankwo@example.com");
    await expect(secondDirector).toContainText("International Passport");

    // Optional absence of directors does not block the request.
    await page.keyboard.press("Escape");
    await openRequest(page, "tier_req_016");
    const noDirectors = page.getByTestId("company-directors-section");
    await expect(
      noDirectors.getByRole("heading", { name: "Company Directors (0)" }),
    ).toBeVisible();
    await expect(noDirectors).toContainText("Optional");
    await expect(noDirectors).toContainText("No company directors provided.");
    await expect(page.getByTestId("approve-request-button")).toBeDisabled();
  });

  test("approves a Tier 3 → Tier 4 request only after all four required documents are accepted", async ({
    page,
  }) => {
    await openTierRequests(page);
    await openRequest(page, "tier_req_016");

    await expect(page.getByTestId("approve-request-button")).toBeDisabled();
    await expect(page.getByTestId("company-directors-section")).toContainText(
      "No company directors provided.",
    );

    for (const [index, document] of TIER4_DOCUMENTS.entries()) {
      await page.getByTestId(`accept-document-${document.slug}`).click();
      await confirmDocumentApproval(page);
      const card = page.getByTestId(`tier-document-${document.slug}`);
      await expect(card).toHaveAttribute("data-document-status", "accepted");
      await expect(card).toContainText("Accepted for Tier 4");
      await expect(card).toContainText("Demo Operator");
      await expect(card).not.toContainText("Awaiting Tier 4");
      if (index < TIER4_DOCUMENTS.length - 1) {
        await expect(page.getByTestId("approve-request-button")).toBeDisabled();
      }
    }

    await expect(page.getByTestId("customer-tier-badge")).toContainText(
      "Tier 3",
    );
    await expect(
      page.getByText(
        "All required documents are manually accepted for Tier 4. Overall approval is available.",
      ),
    ).toBeVisible();
    await expect(page.getByTestId("approve-request-button")).toBeEnabled();

    await page.getByTestId("approve-request-button").click();
    await expect(page.getByTestId("customer-tier-badge")).toContainText(
      "Tier 4",
    );
    await expect(
      page.getByText("This request is approved and read-only."),
    ).toBeVisible();
    await expect(page.getByTestId("tier-review-toast")).toContainText(
      "Tier 4 upgrade request approved. Customer tier updated to Tier 4.",
    );
    await expect(page.getByTestId("request-history-approved")).toContainText(
      "Customer tier: Tier 4",
    );
    await expect(page.getByTestId("approve-request-button")).toHaveCount(0);
    await expect(page.getByTestId("decline-request-button")).toHaveCount(0);

    await page.keyboard.press("Escape");
    await page.getByLabel("Status").selectOption("approved");
    const approvedRow = page.locator('[data-request-id="tier_req_016"]');
    await expect(approvedRow).toHaveAttribute("data-status", "approved");
  });

  test("rejecting a required Tier 3 → Tier 4 document requires a reason and keeps the customer at Tier 3", async ({
    page,
  }) => {
    await openTierRequests(page);
    await openRequest(page, "tier_req_015");

    await page
      .getByTestId("reject-document-certificate-of-incorporation")
      .click();
    const dialog = page.getByTestId("reject-document-dialog");
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole("heading", { name: "Reject Tier 4 document" }),
    ).toBeVisible();
    await expect(dialog).toContainText(
      "Rejecting this required document declines the Tier 4 upgrade request and keeps the customer at Tier 3.",
    );

    await dialog.getByRole("button", { name: "Send Rejection" }).click();
    await expect(dialog.getByText("Select a rejection reason.")).toBeVisible();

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
      .fill("The incorporation certificate is missing the company number.");
    await dialog.getByRole("button", { name: "Send Rejection" }).click();
    await expect(dialog).toHaveCount(0);

    const card = page.getByTestId("tier-document-certificate-of-incorporation");
    await expect(card).toHaveAttribute("data-document-status", "rejected");
    await expect(card).toContainText("Required information is missing");
    await expect(card).toContainText(
      "The incorporation certificate is missing the company number.",
    );
    await expect(card).toContainText("Rejected during Tier 4 verification");
    await expect(card).toContainText("keeps the customer at Tier 3");
    await card.getByRole("button", { name: "Review history" }).click();
    await expect(card).toContainText("Demo Operator");

    const sidebar = page.getByTestId("tier-request-sidebar");
    await expect(sidebar.getByText("Declined").first()).toBeVisible();
    await expect(page.getByTestId("customer-tier-badge")).toContainText(
      "Tier 3",
    );
    await expect(
      page.getByText("This request is declined and read-only."),
    ).toBeVisible();
    await expect(
      page.getByText("Customer tier remains at Tier 3."),
    ).toBeVisible();
    await expect(page.getByTestId("approve-request-button")).toHaveCount(0);
    await expect(page.getByTestId("decline-request-button")).toHaveCount(0);

    const history = page.getByTestId("request-history");
    await expect(history.getByTestId("request-history-submitted")).toBeVisible();
    await expect(
      history.getByTestId("request-history-document-rejected"),
    ).toContainText("Certificate of Incorporation");
    await expect(history.getByTestId("request-history-declined")).toContainText(
      "Certificate of Incorporation",
    );
    await expect(history.getByTestId("request-history-declined")).toContainText(
      "Required information is missing",
    );
    await expect(history.getByTestId("request-history-declined")).toContainText(
      "The incorporation certificate is missing the company number.",
    );
    await expect(history.getByTestId("request-history-tier-reverted")).toHaveCount(
      0,
    );
    await expect(page.getByTestId("tier-review-toast")).toContainText(
      "remains at Tier 3",
    );

    await page.keyboard.press("Escape");
    await page.getByLabel("Status").selectOption("declined");
    await expect(
      page.locator('[data-request-id="tier_req_015"]'),
    ).toHaveAttribute("data-status", "declined");
  });

  test("supports independent director identification preview, acceptance and rejection", async ({
    page,
  }) => {
    await openTierRequests(page);
    await openRequest(page, "tier_req_015");

    await expect(page.getByTestId("company-director-status-1")).toContainText(
      "Pending Review",
    );
    await expect(page.getByTestId("company-director-status-2")).toContainText(
      "Pending Review",
    );

    await page.getByTestId("company-director-toggle-1").click();
    const identification1 = page.getByTestId(
      "company-director-identification-1",
    );
    await expect(identification1).toBeVisible();
    await expect(identification1).toContainText("Identification Document");
    await expect(identification1).toContainText("chinedu-nin-card.pdf");
    await expect(identification1).toContainText("PDF document");
    await expect(identification1).toContainText("Pending Review");
    await expect(
      page.getByTestId("accept-company-director-document-1"),
    ).toBeVisible();
    await expect(
      page.getByTestId("reject-company-director-document-1"),
    ).toBeVisible();

    // Open the uploaded identification document in the full preview dialog.
    await page.getByTestId("preview-company-director-document-1").click();
    const preview = page.getByTestId("document-preview-dialog");
    await expect(preview).toBeVisible();
    await expect(preview).toContainText(
      "Chinedu Nwankwo — Identification Document",
    );
    await expect(preview.getByTestId("document-page-preview")).toBeVisible();
    await expect(preview.getByText(/original file is not stored/i)).toBeVisible();
    await expect(preview.getByRole("button", { name: "Zoom in" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(preview).toHaveCount(0);

    // Accept Director 1 using the existing document confirmation dialog.
    await page.getByTestId("accept-company-director-document-1").click();
    const approveDialog = page.getByTestId("approve-document-dialog");
    await expect(approveDialog).toBeVisible();
    await expect(approveDialog).toContainText(
      "Chinedu Nwankwo — Identification Document",
    );
    await page.getByTestId("approve-document-confirmation").click();
    await page.getByTestId("confirm-document-approval").click();
    await expect(approveDialog).toHaveCount(0);

    await expect(page.getByTestId("company-director-status-1")).toContainText(
      "Accepted",
    );
    await expect(page.getByTestId("company-director-1")).toHaveAttribute(
      "data-director-status",
      "accepted",
    );
    await expect(identification1).toContainText("Accepted");
    await expect(identification1).toContainText("Demo Operator");
    await expect(
      page.getByTestId("company-director-review-history-1"),
    ).toContainText("Accepted");
    await expect(
      page.getByTestId("company-director-review-history-1"),
    ).toContainText("Demo Operator");
    await expect(
      page.getByTestId("accept-company-director-document-1"),
    ).toHaveCount(0);
    await expect(
      page.getByTestId("reject-company-director-document-1"),
    ).toBeVisible();
    await expect(page.getByTestId("company-director-status-2")).toContainText(
      "Pending Review",
    );

    // Reject Director 2 independently with a mandatory reason.
    await page.getByTestId("company-director-toggle-2").click();
    await page.getByTestId("reject-company-director-document-2").click();
    const rejectDialog = page.getByTestId("reject-document-dialog");
    await expect(rejectDialog).toBeVisible();
    await expect(
      rejectDialog.getByRole("heading", {
        name: "Reject Identification Document",
      }),
    ).toBeVisible();
    await expect(rejectDialog).toContainText(
      "This marks only this director's identification document as Rejected. Other directors and the upgrade request are not rejected.",
    );
    await rejectDialog
      .getByRole("button", { name: "Send Rejection" })
      .click();
    await expect(
      rejectDialog.getByText("Select a rejection reason."),
    ).toBeVisible();
    await rejectDialog.getByLabel("Rejection reason").selectOption("other");
    await rejectDialog
      .getByRole("button", { name: "Send Rejection" })
      .click();
    await expect(
      rejectDialog.getByText("Provide a short explanation when selecting Other."),
    ).toBeVisible();
    await rejectDialog
      .getByLabel("Rejection reason")
      .selectOption("unclear");
    await rejectDialog
      .getByLabel("Additional feedback (optional)")
      .fill("Passport photo page is blurred.");
    await rejectDialog.getByRole("button", { name: "Send Rejection" }).click();
    await expect(rejectDialog).toHaveCount(0);

    const identification2 = page.getByTestId(
      "company-director-identification-2",
    );
    await expect(page.getByTestId("company-director-status-2")).toContainText(
      "Rejected",
    );
    await expect(page.getByTestId("company-director-2")).toHaveAttribute(
      "data-director-status",
      "rejected",
    );
    await expect(identification2).toContainText(
      "Rejected · Document is unclear or unreadable",
    );
    await expect(identification2).toContainText(
      "Passport photo page is blurred.",
    );
    await expect(identification2).toContainText("Demo Operator");
    const history2 = page.getByTestId("company-director-review-history-2");
    await expect(history2).toContainText("Rejected");
    await expect(history2).toContainText("Document is unclear or unreadable");
    await expect(history2).toContainText("Passport photo page is blurred.");
    await expect(history2).toContainText("Demo Operator");
    await expect(
      page.getByTestId("accept-company-director-document-2"),
    ).toBeVisible();
    await expect(
      page.getByTestId("reject-company-director-document-2"),
    ).toHaveCount(0);

    // Director 2's rejection does not reject Director 1 or the request.
    await expect(page.getByTestId("company-director-status-1")).toContainText(
      "Accepted",
    );
    const sidebar = page.getByTestId("tier-request-sidebar");
    await expect(sidebar.getByText("Pending Review").first()).toBeVisible();
    await expect(page.getByTestId("customer-tier-badge")).toContainText(
      "Tier 3",
    );
    await expect(page.getByTestId("decline-request-button")).toBeVisible();
    await expect(page.getByTestId("approve-request-button")).toBeDisabled();
    const history = page.getByTestId("request-history");
    await expect(
      history.getByTestId("request-history-director-accepted"),
    ).toContainText("Chinedu Nwankwo");
    await expect(
      history.getByTestId("request-history-director-rejected"),
    ).toContainText("Amaka Nwankwo");
    await expect(
      history.getByTestId("request-history-director-rejected"),
    ).toContainText("Document is unclear or unreadable");
    await expect(
      history.getByTestId("request-history-director-rejected"),
    ).toContainText("Passport photo page is blurred.");
    await expect(
      history.getByTestId("request-history-declined"),
    ).toHaveCount(0);
  });

  test("blocks Tier 3 → Tier 4 approval while director identification is pending or rejected and preserves resolution history", async ({
    page,
  }) => {
    await openTierRequests(page);
    await openRequest(page, "tier_req_015");

    for (const document of TIER4_DOCUMENTS) {
      await page.getByTestId(`accept-document-${document.slug}`).click();
      await confirmDocumentApproval(page);
      await expect(
        page.getByTestId(`tier-document-${document.slug}`),
      ).toHaveAttribute("data-document-status", "accepted");
    }

    // All company documents are accepted, but pending directors still block approval.
    await expect(page.getByTestId("approve-request-button")).toBeDisabled();
    await expect(page.getByText("Overall approval is blocked")).toBeVisible();
    const sidebar = page.getByTestId("tier-request-sidebar");
    await expect(sidebar).toContainText(
      "Director 1 Chinedu Nwankwo (Pending Review)",
    );
    await expect(sidebar).toContainText(
      "Director 2 Amaka Nwankwo (Pending Review)",
    );
    await expect(
      page.getByText(
        "All required documents and submitted director identification documents are accepted for Tier 4. Overall approval is available.",
      ),
    ).toHaveCount(0);

    // Accept Director 1; Director 2 remains pending and still blocks approval.
    await page.getByTestId("company-director-toggle-1").click();
    await page.getByTestId("accept-company-director-document-1").click();
    await confirmDocumentApproval(page);
    await expect(page.getByTestId("company-director-status-1")).toContainText(
      "Accepted",
    );
    await expect(page.getByTestId("approve-request-button")).toBeDisabled();
    await expect(sidebar).toContainText(
      "Director 2 Amaka Nwankwo (Pending Review)",
    );

    // A rejected director remains flagged and blocks approval until resolved.
    await page.getByTestId("company-director-toggle-2").click();
    await page.getByTestId("reject-company-director-document-2").click();
    const rejectDialog = page.getByTestId("reject-document-dialog");
    await rejectDialog
      .getByLabel("Rejection reason")
      .selectOption("missing-information");
    await rejectDialog
      .getByLabel("Additional feedback (optional)")
      .fill("Passport number is missing from the submitted copy.");
    await rejectDialog.getByRole("button", { name: "Send Rejection" }).click();
    await expect(rejectDialog).toHaveCount(0);
    await expect(page.getByTestId("company-director-status-2")).toContainText(
      "Rejected",
    );
    await expect(page.getByTestId("approve-request-button")).toBeDisabled();
    await expect(sidebar).toContainText(
      "Director 2 Amaka Nwankwo (Rejected)",
    );
    await expect(sidebar.getByText("Pending Review").first()).toBeVisible();

    // Resolve the rejected director by re-reviewing and accepting the document.
    await page.getByTestId("accept-company-director-document-2").click();
    await confirmDocumentApproval(page);
    await expect(page.getByTestId("company-director-status-2")).toContainText(
      "Accepted",
    );
    await expect(
      page.getByTestId("company-director-review-history-2"),
    ).toContainText("Rejected");
    await expect(
      page.getByTestId("company-director-review-history-2"),
    ).toContainText("Required information is missing");
    await expect(
      page.getByTestId("company-director-review-history-2"),
    ).toContainText("Accepted");

    // All required documents and submitted directors are now accepted.
    await expect(page.getByText("Overall approval is blocked")).toHaveCount(0);
    await expect(
      page.getByText(
        "All required documents and submitted director identification documents are accepted for Tier 4. Overall approval is available.",
      ),
    ).toBeVisible();
    await expect(page.getByTestId("approve-request-button")).toBeEnabled();

    const history = page.getByTestId("request-history");
    await expect(
      history.locator('[data-testid="request-history-director-accepted"]'),
    ).toHaveCount(2);
    await expect(
      history.getByTestId("request-history-director-rejected"),
    ).toContainText("Amaka Nwankwo");
    await expect(
      history.getByTestId("request-history-director-rejected"),
    ).toContainText("Required information is missing");
    await expect(
      history.getByTestId("request-history-director-rejected"),
    ).toContainText("Passport number is missing from the submitted copy.");

    await page.getByTestId("approve-request-button").click();
    await expect(page.getByTestId("customer-tier-badge")).toContainText(
      "Tier 4",
    );
    await expect(
      page.getByText("This request is approved and read-only."),
    ).toBeVisible();
    await expect(
      history.getByTestId("request-history-approved"),
    ).toContainText("Customer tier: Tier 4");
    await expect(
      page.getByTestId("accept-company-director-document-1"),
    ).toHaveCount(0);
    await expect(
      page.getByTestId("reject-company-director-document-2"),
    ).toHaveCount(0);
  });

  test("overall Tier 3 → Tier 4 decline records the note and keeps the customer at Tier 3", async ({
    page,
  }) => {
    await openTierRequests(page);
    await openRequest(page, "tier_req_015");

    await page.getByTestId("decline-request-button").click();
    const dialog = page.getByTestId("decline-request-dialog");
    await expect(dialog).toContainText("keeps the customer at Tier 3");
    await dialog
      .getByLabel("Reason or internal note (optional)")
      .fill("Business registration documents are incomplete.");
    await dialog.getByRole("button", { name: "Decline Request" }).click();

    await expect(page.getByTestId("customer-tier-badge")).toContainText(
      "Tier 3",
    );
    await expect(
      page.getByText("This request is declined and read-only."),
    ).toBeVisible();
    await expect(
      page.getByText("Customer tier remains at Tier 3."),
    ).toBeVisible();
    const history = page.getByTestId("request-history");
    await expect(history.getByTestId("request-history-declined")).toContainText(
      "Business registration documents are incomplete.",
    );
    await expect(
      history.getByTestId("request-history-tier-reverted"),
    ).toHaveCount(0);
    await expect(page.getByTestId("tier-review-toast")).toContainText(
      "Tier 4 request declined. Customer remains at Tier 3.",
    );
  });
});
