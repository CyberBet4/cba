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
    await page.getByLabel("Status").selectOption("declined");
    await expect(page.getByTestId("tier-request-row")).toHaveCount(2);

    await page.getByLabel("Requested tier").selectOption("3");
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

  test("rejecting multiple documents asks a separate reason for each", async ({
    page,
  }) => {
    await openTierRequests(page);
    await openRequest(page, "tier_req_009");

    await page.getByTestId("select-all-documents").click();
    await expect(page.getByText("3 documents selected")).toBeVisible();
    await page.getByTestId("bulk-reject-button").click();

    const dialog = page.getByTestId("bulk-reject-dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByTestId("bulk-reject-cac-certificate")).toBeVisible();

    await dialog
      .getByLabel("Rejection reason")
      .nth(0)
      .selectOption("unclear");
    await dialog
      .getByLabel("Rejection reason")
      .nth(1)
      .selectOption("expired");
    await dialog
      .getByLabel("Rejection reason")
      .nth(2)
      .selectOption("other");
    await dialog
      .getByLabel("Additional feedback")
      .nth(2)
      .fill("Upload a recent bank statement instead.");

    await dialog.getByRole("button", { name: /Reject 3 Documents/ }).click();

    await expect(page.getByTestId("tier-document-cac-certificate")).toHaveAttribute(
      "data-document-status",
      "rejected",
    );
    await expect(page.getByTestId("tier-document-status-report")).toHaveAttribute(
      "data-document-status",
      "rejected",
    );
    await expect(page.getByTestId("tier-document-proof-of-address")).toHaveAttribute(
      "data-document-status",
      "rejected",
    );
    await expect(
      page.getByTestId("tier-document-cac-certificate"),
    ).toContainText("Document is unclear or unreadable");
    await expect(page.getByTestId("tier-document-status-report")).toContainText(
      "Document is expired",
    );
    await expect(
      page.getByTestId("tier-document-proof-of-address"),
    ).toContainText("Upload a recent bank statement instead.");

    await expect(page.getByTestId("approve-request-button")).toBeDisabled();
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
    await expect(page.getByTestId("bulk-reject-button")).toHaveCount(0);

    await page.getByTestId("tier-document-cac-certificate").getByRole("button", {
      name: "Review history",
    }).click();
    await expect(page.getByText("Current submission").first()).toBeVisible();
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
