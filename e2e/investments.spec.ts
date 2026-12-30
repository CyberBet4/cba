import { expect, test, type Page } from "@playwright/test";

import { openWorkspace } from "./helpers";

async function openNavigationGroup(page: Page, label: string) {
  const nav = page.getByRole("navigation", { name: "Primary" });
  const group = nav.getByRole("button", { name: label, exact: true });
  await expect(group).toBeVisible();
  if ((await group.getAttribute("aria-expanded")) !== "true") {
    await group.click();
  }
  return nav;
}

async function openCustomerViaSidebar(page: Page, customerId: string) {
  const nav = await openNavigationGroup(page, "Customer Management");
  await nav.getByRole("link", { name: "Customers", exact: true }).click();
  await expect(page).toHaveURL(/\/customers$/);
  await page.getByTestId(`open-customer-${customerId}`).click();
  await expect(page.getByTestId("customer-profile")).toBeVisible({
    timeout: 10000,
  });
}

async function openInvestmentsPage(
  page: Page,
  linkName: "Fixed Deposit" | "Savings Products" | "Savings Book",
) {
  const nav = await openNavigationGroup(page, "Investments");
  await nav.getByRole("link", { name: linkName, exact: true }).click();
}

test.describe("Investments — Savings Products and Savings Book", () => {
  test("adds Investments navigation, routes, active states and breadcrumbs", async ({
    page,
  }) => {
    await openWorkspace(page, "/overview");
    const nav = await openNavigationGroup(page, "Investments");
    await expect(nav.getByRole("link", { name: "Fixed Deposit" })).toBeVisible();
    await expect(
      nav.getByRole("link", { name: "Savings Products" }),
    ).toBeVisible();
    await expect(nav.getByRole("link", { name: "Savings Book" })).toBeVisible();

    await nav.getByRole("link", { name: "Fixed Deposit" }).click();
    await expect(page).toHaveURL(/\/investments\/fixed-deposit$/);
    await expect(
      page.getByRole("heading", { name: "Fixed Deposit" }),
    ).toBeVisible();
    await expect(
      nav.getByRole("link", { name: "Fixed Deposit" }),
    ).toHaveAttribute("aria-current", "page");
    const breadcrumb = page.getByRole("navigation", { name: "Breadcrumb" });
    await expect(breadcrumb).toContainText("Financial Operations");
    await expect(breadcrumb).toContainText("Investments");
    await expect(breadcrumb).toContainText("Fixed Deposit");

    await nav.getByRole("link", { name: "Savings Products" }).click();
    await expect(page).toHaveURL(/\/investments\/savings-products$/);
    await expect(
      page.getByRole("heading", { name: "Savings Products" }),
    ).toBeVisible();
    await expect(
      nav.getByRole("link", { name: "Savings Products" }),
    ).toHaveAttribute("aria-current", "page");
    await expect(breadcrumb).toContainText("Investments");
    await expect(breadcrumb).toContainText("Savings Products");

    await nav.getByRole("link", { name: "Savings Book" }).click();
    await expect(page).toHaveURL(/\/investments\/savings-book$/);
    await expect(
      page.getByRole("heading", { name: "Savings Book" }),
    ).toBeVisible();
    await expect(
      nav.getByRole("link", { name: "Savings Book" }),
    ).toHaveAttribute("aria-current", "page");
    await expect(breadcrumb).toContainText("Investments");
    await expect(breadcrumb).toContainText("Savings Book");
  });

  test("lists, filters, searches, paginates, creates and changes status of savings products", async ({
    page,
  }) => {
    await openWorkspace(page, "/investments/savings-products");
    const view = page.getByTestId("savings-products-view");
    await expect(view).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Savings Products", exact: true }),
    ).toBeVisible();
    await expect(view).toContainText(
      "Configure savings products, funding rules, interest and withdrawal policies.",
    );
    await expect(view).toContainText("Illustrative data");

    await expect(page.getByTestId("savings-products-count-all")).toHaveText(
      "10",
    );
    await expect(page.getByTestId("savings-products-count-draft")).toHaveText(
      "2",
    );
    await expect(
      page.getByTestId("savings-products-count-pending-review"),
    ).toHaveText("2");
    await expect(
      page.getByTestId("savings-products-count-approved"),
    ).toHaveText("4");
    await expect(page.getByTestId("savings-products-count-rejected")).toHaveText(
      "2",
    );

    // Pagination (8 per page).
    await expect(
      page.locator('[data-testid^="savings-product-row-"]'),
    ).toHaveCount(8);
    await page.getByRole("button", { name: "Next page" }).click();
    await expect(page.getByText("Page 2 of 2")).toBeVisible();
    await expect(
      page.getByTestId("savings-product-row-target-legacy"),
    ).toBeVisible();
    await page.getByRole("button", { name: "Previous page" }).click();

    // Search by code.
    await page.getByTestId("savings-products-search").fill("SBX-003");
    await expect(
      page.locator('[data-testid^="savings-product-row-"]'),
    ).toHaveCount(1);
    await expect(
      page.getByTestId("savings-product-row-safebox-standard"),
    ).toContainText("PayRep Safebox");
    await expect(
      page.getByTestId("savings-product-row-safebox-standard"),
    ).toContainText("10% p.a.");
    await page.getByTestId("savings-products-search").fill("");

    // Status filters.
    await page.getByTestId("savings-products-tab-draft").click();
    await expect(
      page.locator('[data-testid^="savings-product-row-"]'),
    ).toHaveCount(2);
    await page.getByTestId("savings-products-tab-pending-review").click();
    await expect(
      page.locator('[data-testid^="savings-product-row-"]'),
    ).toHaveCount(2);
    await page.getByTestId("savings-products-tab-approved").click();
    await expect(
      page.locator('[data-testid^="savings-product-row-"]'),
    ).toHaveCount(4);
    await page.getByTestId("savings-products-tab-all").click();

    // Create product validation.
    await page.getByTestId("new-savings-product").click();
    const drawer = page.getByTestId("new-product-drawer");
    await expect(drawer).toBeVisible();
    await expect(page.getByTestId("new-product-min-duration")).toBeVisible();
    await page.getByTestId("new-product-type").selectOption("spend-save");
    await expect(page.getByTestId("new-product-min-duration")).toHaveCount(0);
    await expect(
      page.getByTestId("new-product-frequency-monthly"),
    ).toHaveCount(0);
    await expect(page.getByTestId("new-product-payout")).toBeVisible();
    await page.getByTestId("new-product-type").selectOption("target");
    await page.getByTestId("new-product-submit").click();
    await expect(page.getByTestId("new-product-name-error")).toContainText(
      "Enter a product name.",
    );
    await expect(page.getByTestId("new-product-code-error")).toContainText(
      "Enter a product code.",
    );
    await expect(
      page.getByTestId("new-product-description-error"),
    ).toBeVisible();
    await expect(
      page.getByTestId("new-product-withdrawal-error"),
    ).toBeVisible();

    await page.getByTestId("new-product-name").fill("Rent Target Plan");
    await page.getByTestId("new-product-code").fill("tgt-rent");
    await expect(page.getByTestId("new-product-code")).toHaveValue("TGT-RENT");
    await page
      .getByTestId("new-product-description")
      .fill("A goal plan for annual rent.");
    await page.getByTestId("new-product-rate").fill("11");
    await page.getByTestId("new-product-min").fill("10000");
    await page.getByTestId("new-product-max").fill("5000000");
    await page
      .getByTestId("new-product-withdrawal")
      .fill("Early closure attracts a 1% fee on the amount withdrawn.");
    await expect(page.getByTestId("new-product-min-duration")).toBeVisible();
    await page.getByTestId("new-product-submit").click();

    await expect(drawer).toHaveCount(0);
    await expect(page.getByTestId("savings-products-toast")).toContainText(
      "Rent Target Plan created.",
    );
    await expect(page.getByTestId("savings-products-count-draft")).toHaveText(
      "3",
    );
    const createdRow = page
      .locator('[data-testid^="savings-product-row-"]')
      .filter({ hasText: "Rent Target Plan" });
    await expect(createdRow).toHaveCount(1);
    await expect(createdRow).toContainText("TGT-RENT");
    await expect(createdRow).toContainText("Target Savings");
    await expect(createdRow).toContainText("11% p.a.");
    await expect(createdRow).toContainText("Draft");
    await expect(createdRow).toContainText("Demo Operator");

    // Status transitions: Draft -> Pending Review -> Approved.
    await createdRow
      .getByRole("button", { name: "More options for Rent Target Plan" })
      .click();
    await page.getByRole("menuitem", { name: "Submit for review" }).click();
    await expect(page.getByTestId("savings-products-toast")).toContainText(
      "Rent Target Plan submitted for review.",
    );
    await expect(createdRow).toContainText("Pending Review");

    await createdRow
      .getByRole("button", { name: "More options for Rent Target Plan" })
      .click();
    await page.getByRole("menuitem", { name: "Approve product" }).click();
    await expect(page.getByTestId("savings-products-toast")).toContainText(
      "Rent Target Plan approved.",
    );
    await expect(page.getByTestId("savings-products-count-approved")).toHaveText(
      "5",
    );
    await expect(createdRow).toContainText("Approved");

    // Approved product is available in the Customer Details subscription flow.
    const nav = await openNavigationGroup(page, "Customer Management");
    await nav.getByRole("link", { name: "Customers", exact: true }).click();
    await page.getByTestId("open-customer-cus_1004").click();
    await expect(page.getByTestId("customer-profile")).toBeVisible({
      timeout: 10000,
    });
    await page.getByTestId("customer-tab-savings").click();
    await page.getByTestId("subscribe-to-savings").click();
    await page.getByTestId("product-type-target").click();
    await expect(
      page.getByTestId("subscribe-product-select").locator("option"),
    ).toContainText(["Target Savings Plus", "Target Savings Basic", "Rent Target Plan"]);
    await expect(page.getByTestId("subscribe-product-select")).toContainText(
      "Rent Target Plan",
    );
  });

  test("shows reconciled Savings Book metrics, filters, sorting, pagination and account details", async ({
    page,
  }) => {
    await openWorkspace(page, "/investments/savings-book");
    const view = page.getByTestId("savings-book-view");
    await expect(view).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Savings Book", exact: true }),
    ).toBeVisible();

    // Summary metrics reconcile to the seeded mock ledger.
    await expect(page.getByTestId("savings-book-total-balance")).toContainText(
      "4,885,275.00",
    );
    await expect(
      page.getByTestId("savings-book-active-accounts"),
    ).toContainText("14");
    await expect(
      page.getByTestId("savings-book-active-accounts"),
    ).toContainText("Active of 17 total accounts");
    await expect(
      page.getByTestId("savings-book-total-contributions"),
    ).toContainText("5,047,550.00");
    await expect(
      page.getByTestId("savings-book-total-withdrawals"),
    ).toContainText("170,300.00");

    await expect(
      page
        .locator("th")
        .filter({
          has: page.getByRole("button", { name: "Customer", exact: true }),
        }),
    ).toHaveCSS("padding-left", "20px");
    const adaezeTarget = page.getByTestId(
      "savings-book-row-sub_tgt_1001_1",
    );
    await expect(adaezeTarget).toContainText("Adaeze Okafor");
    await expect(adaezeTarget).toContainText("cus_1001");
    await expect(adaezeTarget).toContainText("TSA-1001-01");
    await expect(adaezeTarget).toContainText("Target Savings");
    await expect(adaezeTarget).toContainText("Target Savings Plus");
    await expect(adaezeTarget).toContainText("2,000,000.00");
    await expect(adaezeTarget).toContainText("1,250,000.00");
    await expect(adaezeTarget).toContainText("1,250,000.00");
    await expect(adaezeTarget).toContainText("Automatic");
    await expect(adaezeTarget).toContainText("Active");
    await expect(
      page.getByTestId("savings-book-row-sub_sbx_1001_1"),
    ).toContainText("—");

    // Search, product, status and date filters (no contribution type filter).
    await page.getByTestId("savings-book-search").fill("Rita Nwosu");
    await expect(
      page.locator('[data-testid^="savings-book-row-"]'),
    ).toHaveCount(1);
    await expect(page.getByTestId("savings-book-row-sub_tgt_1009_1")).toBeVisible();
    await page.getByTestId("savings-book-search").fill("TSA-1001-01");
    await expect(
      page.locator('[data-testid^="savings-book-row-"]'),
    ).toHaveCount(1);
    await page.getByTestId("savings-book-search").fill("");
    await page
      .getByTestId("savings-book-filter-product")
      .selectOption("safebox-standard");
    await page
      .getByTestId("savings-book-filter-status")
      .selectOption("paused");
    await expect(
      page.locator('[data-testid^="savings-book-row-"]'),
    ).toHaveCount(1);
    await expect(page.getByTestId("savings-book-row-sub_sbx_1002_1")).toContainText(
      "Musa Bello",
    );
    await expect(page.getByTestId("savings-book-row-sub_sbx_1002_1")).toContainText(
      "Paused",
    );
    await page.getByTestId("savings-book-clear-filters").click();
    await page
      .getByTestId("savings-book-filter-status")
      .selectOption("completed");
    await expect(page.getByTestId("savings-book-row-sub_tgt_1013_1")).toContainText(
      "Completed",
    );
    await expect(page.getByTestId("savings-book-row-sub_tgt_1013_1")).toContainText(
      "Manual",
    );
    await page.getByTestId("savings-book-clear-filters").click();
    await expect(
      page.getByTestId("savings-book-filter-contribution"),
    ).toHaveCount(0);
    await expect(page.getByLabel("Contribution type")).toHaveCount(0);
    const fromDateInput = page.getByTestId("savings-book-filter-from");
    const toDateInput = page.getByTestId("savings-book-filter-to");
    await fromDateInput.fill("2026-11-15");
    await toDateInput.fill("2026-11-15");
    await expect(fromDateInput).toHaveCSS("color", "rgb(0, 0, 0)");
    await expect(toDateInput).toHaveCSS("color", "rgb(0, 0, 0)");
    expect(
      await fromDateInput.evaluate(
        (element) => getComputedStyle(element).webkitTextFillColor,
      ),
    ).toBe("rgb(0, 0, 0)");
    await expect(
      page.locator('[data-testid^="savings-book-row-"]'),
    ).toHaveCount(2);
    await page.getByTestId("savings-book-clear-filters").click();

    // Default page size is 20; users can change items per page.
    await expect(
      page.locator('[data-testid^="savings-book-row-"]'),
    ).toHaveCount(17);
    await expect(
      page.getByTestId("savings-book-pagination"),
    ).toContainText("Showing 1–17 of 17 savings accounts");
    await expect(page.getByText("Page 1 of 1")).toBeVisible();
    const pageSizeSelect = page.getByTestId(
      "savings-book-pagination-page-size",
    );
    await expect(pageSizeSelect).toHaveValue("20");
    await pageSizeSelect.selectOption("10");
    await expect(
      page.locator('[data-testid^="savings-book-row-"]'),
    ).toHaveCount(10);
    await expect(
      page.getByTestId("savings-book-pagination"),
    ).toContainText("Showing 1–10 of 17 savings accounts");
    await expect(page.getByText("Page 1 of 2")).toBeVisible();
    await page.getByRole("button", { name: "Next page" }).click();
    await expect(page.getByText("Page 2 of 2")).toBeVisible();
    await expect(
      page.locator('[data-testid^="savings-book-row-"]'),
    ).toHaveCount(7);
    await expect(
      page.getByTestId("savings-book-pagination"),
    ).toContainText("Showing 11–17 of 17 savings accounts");
    await page.getByRole("button", { name: "Previous page" }).click();
    await pageSizeSelect.selectOption("20");
    await expect(
      page.locator('[data-testid^="savings-book-row-"]'),
    ).toHaveCount(17);
    await expect(page.getByText("Page 1 of 1")).toBeVisible();

    await page.getByRole("button", { name: "Total Saved" }).click();
    await page.getByRole("button", { name: "Total Saved" }).click();
    const firstRow = page.locator('[data-testid^="savings-book-row-"]').first();
    await expect(firstRow).toHaveAttribute(
      "data-testid",
      "savings-book-row-sub_tgt_1001_1",
    );

    // Account detail drawer overview, transaction history and resulting balances.
    await firstRow.click();
    const drawer = page.getByTestId("savings-book-detail-drawer");
    await expect(drawer).toBeVisible();
    await expect(drawer).toContainText("Adaeze Okafor");
    await expect(drawer).toContainText("cus_1001");
    await expect(drawer).toContainText("TSA-1001-01");
    await expect(drawer).toContainText("Target Savings Plus");
    await expect(drawer).toContainText("Active");
    await expect(drawer).toContainText("2,000,000.00");
    await expect(drawer).toContainText("62.5%");
    await expect(drawer).toContainText("Automatic");
    await expect(drawer).toContainText("Monthly");
    const latestTx = drawer
      .locator('[data-testid^="savings-book-transaction-"]')
      .filter({ hasText: "TSA-1001-01-06" });
    await expect(latestTx).toContainText("Automatic Contribution");
    await expect(latestTx).toContainText("+₦125,000.00");
    await expect(latestTx).toContainText("₦1,250,000.00");
    await expect(latestTx).toContainText("Successful");
    await drawer.getByRole("button", { name: "Close" }).last().click();
    await expect(drawer).toHaveCount(0);
  });

  test("pause, resume and disable stay consistent across Savings Book and Customer Details", async ({
    page,
  }) => {
    // Pause from Customer Details, then verify the same account in Savings Book.
    await openWorkspace(page, "/customers/cus_1001");
    await expect(page.getByTestId("customer-profile")).toBeVisible({
      timeout: 10000,
    });
    await page.getByTestId("customer-tab-savings").click();
    await page.getByTestId("open-subscription-sub_tgt_1001_1").click();
    await page.getByTestId("target-pause-button").click();
    await page
      .getByTestId("pause-reason")
      .fill("Customer requested a temporary pause.");
    await page.getByTestId("confirm-pause-action").click();
    const customerDrawer = page.getByTestId("savings-detail-drawer");
    await expect(customerDrawer).toContainText("Paused");
    await customerDrawer.getByRole("button", { name: "Close", exact: true }).last().click();
    await expect(customerDrawer).toHaveCount(0);

    await openInvestmentsPage(page, "Savings Book");
    await expect(page.getByTestId("savings-book-view")).toBeVisible();
    await page.getByTestId("savings-book-search").fill("Adaeze Okafor");
    const adaezeRow = page.getByTestId("savings-book-row-sub_tgt_1001_1");
    await expect(adaezeRow).toContainText("Paused");
    await expect(
      page.getByTestId("savings-book-active-accounts"),
    ).toContainText("13");
    await page.getByTestId("savings-book-clear-filters").click();

    // Resume from row More Options.
    await page
      .getByTestId("savings-book-actions-sub_tgt_1001_1")
      .click();
    await page.getByRole("menuitem", { name: "Resume account" }).click();
    const resumeDialog = page.getByTestId("pause-savings-dialog");
    await expect(resumeDialog).toContainText("Resume Target Savings?");
    await page.getByTestId("pause-reason").fill("Customer confirmed resumption.");
    await page.getByTestId("confirm-pause-action").click();
    await expect(page.getByTestId("savings-book-toast")).toContainText(
      "Target Savings Plus resumed.",
    );
    await expect(
      page.getByTestId("savings-book-row-sub_tgt_1001_1"),
    ).toContainText("Active");
    await expect(
      page.getByTestId("savings-book-active-accounts"),
    ).toContainText("14");

    // Disable Chiamaka Adeyemi's Safebox from its detail drawer.
    await page.getByTestId("savings-book-search").fill("Chiamaka Adeyemi");
    await page.getByTestId("savings-book-row-sub_sbx_1003_1").click();
    const drawer = page.getByTestId("savings-book-detail-drawer");
    await expect(drawer).toBeVisible();
    await expect(drawer).toContainText("602,800.00");
    await page.getByTestId("savings-book-disable").click();
    const disableDialog = page.getByTestId("disable-savings-dialog");
    await expect(disableDialog).toContainText("Disable Safebox Savings?");
    await expect(disableDialog).toContainText("Main Balance");
    // 602,800 current balance, 1% breaking fee = 6,028; return 596,772.
    await expect(page.getByTestId("disable-fee-amount")).toContainText(
      "6,028.00",
    );
    await expect(page.getByTestId("disable-return-amount")).toContainText(
      "596,772.00",
    );
    await page.getByTestId("disable-reason").fill("Customer requested closure.");
    await page.getByTestId("confirm-disable-account").click();
    await expect(page.getByTestId("savings-book-toast")).toContainText(
      "PayRep Safebox disabled. ₦596,772.00 returned to Main Balance.",
    );
    await expect(drawer).toContainText("Disabled");
    await expect(drawer).toContainText("596,772.00");
    await expect(page.getByTestId("savings-book-disable")).toHaveCount(0);
    await drawer.getByRole("button", { name: "Close" }).last().click();
    await expect(drawer).toHaveCount(0);
    await expect(
      page.getByTestId("savings-book-row-sub_sbx_1003_1"),
    ).toContainText("Disabled");

    // Customer Details reflects the disabled status, return transaction and updated Main Balance.
    await openCustomerViaSidebar(page, "cus_1003");
    await expect(page.getByTestId("customer-main-balance")).toContainText(
      "3,046,772.00",
    );
    await page.getByTestId("customer-tab-savings").click();
    const bvnCard = page.getByTestId("savings-subscription-sub_sbx_1003_1");
    await expect(bvnCard).toContainText("Disabled");
    await expect(
      page.getByTestId("disabled-return-note-sub_sbx_1003_1"),
    ).toContainText("596,772.00 returned to Main Balance");
    await page.getByTestId("customer-tab-transactions").click();
    await page.getByTestId("transaction-search").fill("SVR-");
    await expect(
      page.locator('[data-testid^="transaction-row-SVR-"]'),
    ).toContainText("596,772.00");
  });

  test("keeps Investments pages and product flow inside a narrow viewport", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openWorkspace(page, "/investments/savings-products");
    await expect(page.getByTestId("savings-products-view")).toBeVisible();
    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      )
      .toBe(true);
    await page.getByTestId("new-savings-product").click();
    await expect(page.getByTestId("new-product-drawer")).toBeVisible();
    await expect
      .poll(async () => {
        const box = await page
          .getByTestId("new-product-drawer")
          .boundingBox();
        return box ? box.x >= 0 && box.width <= 390 : false;
      })
      .toBe(true);
    await page.getByTestId("new-product-cancel").click();
    await expect(page.getByTestId("new-product-drawer")).toHaveCount(0);

    await page.goto("/investments/savings-book");
    await expect(page.getByTestId("savings-book-view")).toBeVisible();
    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      )
      .toBe(true);
  });

  test("new Customer Details subscriptions appear in Savings Book with the same balances", async ({
    page,
  }) => {
    await openWorkspace(page, "/customers/cus_1004");
    await expect(page.getByTestId("customer-profile")).toBeVisible({
      timeout: 10000,
    });
    await page.getByTestId("customer-tab-savings").click();
    await page.getByTestId("subscribe-to-savings").click();
    await page.getByTestId("product-type-target").click();
    await page.getByTestId("subscribe-target-name").fill("Home deposit");
    await page.getByTestId("subscribe-target-category").selectOption("Other");
    await page.getByTestId("subscribe-target-amount").fill("500000");
    await page.getByTestId("subscribe-start-date").fill("2026-12-15");
    await page.getByTestId("subscribe-maturity-date").fill("2027-06-15");
    await page.getByTestId("subscribe-continue").click();
    await page.getByTestId("confirm-subscription").click();
    await expect(page.getByTestId("subscribe-success-id")).toContainText(
      "TSA-1004-01",
    );
    await page.getByTestId("subscribe-close").click();
    await expect(
      page.getByTestId("savings-subscription-sub_tgt_1004_01"),
    ).toBeVisible();

    await openInvestmentsPage(page, "Savings Book");
    await page.getByTestId("savings-book-search").fill("Tunde Ibrahim");
    const row = page.getByTestId("savings-book-row-sub_tgt_1004_01");
    await expect(row).toBeVisible();
    await expect(row).toContainText("TSA-1004-01");
    await expect(row).toContainText("Target Savings");
    await expect(row).toContainText("Target Savings Plus");
    await expect(row).toContainText("500,000.00");
    await expect(row).toContainText("Automatic");
    await expect(row).toContainText("Active");
  });
});
