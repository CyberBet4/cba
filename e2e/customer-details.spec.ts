import { expect, test, type Page } from "@playwright/test";

import { openWorkspace } from "./helpers";

async function openCustomer(page: Page, customerId: string) {
  await openWorkspace(page, `/customers/${customerId}`);
  await expect(page.getByTestId("customer-profile")).toBeVisible({
    timeout: 10000,
  });
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}

async function openSavingsTab(page: Page, customerId = "cus_1001") {
  await openCustomer(page, customerId);
  await page.getByTestId("customer-tab-savings").click();
  await expect(page.getByTestId("savings-tab")).toBeVisible();
}

async function openTransactionsTab(page: Page, customerId = "cus_1001") {
  await openCustomer(page, customerId);
  await page.getByTestId("customer-tab-transactions").click();
  await expect(page.getByTestId("transactions-tab")).toBeVisible();
}

test.describe("Customer details — savings and unified transactions", () => {
  test("shows the proposed Customer Details tabs and existing reporting mobile info", async ({
    page,
  }) => {
    await openCustomer(page, "cus_1001");

    const tabs = ["overview", "accounts", "transactions", "savings", "activity"];
    for (const tab of tabs) {
      await expect(page.getByTestId(`customer-tab-${tab}`)).toBeVisible();
    }
    await expect(page.getByTestId("customer-tab-overview")).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(page.getByText("Adaeze Okafor").first()).toBeVisible();
    await expect(page.getByText("cus_1001").first()).toBeVisible();
    await expect(page.getByText("2014488720").first()).toBeVisible();
    await expect(page.getByTestId("overview-main-balance")).toContainText(
      "842,300.50",
    );
    await expect(page.getByTestId("customer-mobile-app-info")).toContainText(
      "Mobile App & Device Information",
    );

    await page.getByTestId("customer-tab-accounts").click();
    await expect(page.getByTestId("main-account-card")).toContainText(
      "2014488720",
    );
    await expect(page.getByTestId("accounts-savings-list")).toContainText(
      "Target Savings Plus",
    );

    await page.getByTestId("customer-tab-activity").click();
    await expect(page.getByTestId("activity-log-section")).toBeVisible();
  });

  test("shows savings overview metrics and all three product types with multiple Target accounts", async ({
    page,
  }) => {
    await openSavingsTab(page);

    await expect(page.getByTestId("savings-total")).toContainText("2,269,950.00");
    await expect(page.getByTestId("savings-active-count")).toContainText("4");
    await expect(page.getByTestId("savings-interest")).toContainText("53,700.00");
    await expect(page.getByTestId("savings-interest")).toContainText(
      "Accrued, not yet posted: ₦29,750.00",
    );
    await expect(page.getByTestId("savings-failed-count")).toContainText("1");

    // Multiple Target Savings accounts
    await expect(page.getByTestId("savings-subscription-sub_tgt_1001_1")).toBeVisible();
    await expect(page.getByTestId("savings-subscription-sub_tgt_1001_2")).toBeVisible();
    await expect(page.getByTestId("savings-subscription-sub_sbx_1001_1")).toBeVisible();
    await expect(page.getByTestId("savings-subscription-sub_sns_1001_1")).toBeVisible();

    const target = page.getByTestId("savings-subscription-sub_tgt_1001_1");
    await expect(target).toContainText("Target Savings Plus");
    await expect(target).toContainText("Rent for 2027");
    await expect(target).toContainText("Rent");
    await expect(target).toContainText("2,000,000.00");
    await expect(target).toContainText("1,250,000.00");
    await expect(target).toContainText("750,000.00");
    await expect(target).toContainText("62.5% completed");
    await expect(target).toContainText("24,600.00");
    await expect(target).toContainText("30,300.00");
    await expect(target).toContainText("Monthly");
    await expect(target).toContainText("166,700.00");
    await expect(target).toContainText("Enabled");
    await expect(target).toContainText("Main Balance · 2014488720");

    const safebox = page.getByTestId("savings-subscription-sub_sbx_1001_1");
    await expect(safebox).toContainText("PayRep Safebox");
    await expect(safebox).toContainText("SBX-1001-01");
    await expect(safebox).toContainText("402,400.00");
    await expect(safebox).toContainText("400,000.00");
    await expect(safebox).toContainText("50,000.00");
    await expect(safebox).toContainText("Weekly");
    await expect(safebox).toContainText("08:00");
    await expect(safebox).toContainText("18 Dec 2026");
    await expect(safebox).toContainText("650.00");
    await expect(safebox).toContainText("2,400.00");
    await expect(safebox).toContainText("Enabled");

    const spendSave = page.getByTestId("savings-subscription-sub_sns_1001_1");
    await expect(spendSave).toContainText("PayRep Spend & Save");
    await expect(spendSave).toContainText("SSV-1001-01");
    await expect(spendSave).toContainText("Percentage-Based");
    await expect(spendSave).toContainText("10%");
    await expect(spendSave).toContainText("17,550.00");
    await expect(spendSave).toContainText("Spend & Save Wallet · SSV-1001-01");
    await expect(spendSave).toContainText("21 Oct 2026");
  });

  test("supports multiple Target Savings accounts and failed deduction integrity on another customer", async ({
    page,
  }) => {
    await openSavingsTab(page, "cus_1005");

    await expect(page.getByTestId("savings-total")).toContainText("459,000.00");
    await expect(page.getByTestId("savings-failed-count")).toContainText("1");

    const spendSave = page.getByTestId("savings-subscription-sub_sns_1005_1");
    await expect(spendSave).toContainText("9,000.00");
    await expect(spendSave).toContainText("15%");
    await expect(spendSave).toContainText("Successful deductions");
    await expect(spendSave).toContainText("Failed deductions");

    await page.getByTestId("open-subscription-sub_sns_1005_1").click();
    const drawer = page.getByTestId("savings-detail-drawer");
    await expect(drawer).toBeVisible();
    await expect(page.getByTestId("spend-save-total")).toContainText("9,000.00");
    await expect(page.getByTestId("spend-save-successful")).toContainText("3");
    await expect(page.getByTestId("spend-save-failed")).toContainText("1");

    const failed = page.getByTestId("spend-save-failed-list");
    await expect(failed).toContainText("Failed Savings Deduction");
    await expect(failed).toContainText("BNK-1005-004");
    await expect(failed).toContainText("18,000.00");
    await expect(failed).toContainText("Insufficient Main Balance");
    await expect(failed).toContainText("successful");

    const successful = page.getByTestId("spend-save-successful-list");
    await expect(successful).toContainText("SD-1005-01");
    await expect(successful).toContainText("BNK-1005-001");

    // Withdrawals and penalties stay separate records on the Target account.
    await drawer.getByRole("button", { name: "Close", exact: true }).last().click();
    await page.getByTestId("open-subscription-sub_tgt_1005_1").click();
    await expect(page.getByTestId("savings-detail-overview")).toContainText(
      "450,000.00",
    );
    await expect(page.getByTestId("withdrawal-history")).toContainText(
      "Withdrawal",
    );
    await expect(page.getByTestId("withdrawal-history")).toContainText(
      "Penalty",
    );
    await expect(page.getByTestId("contribution-history")).toContainText(
      "TSW-1005-001",
    );
    await expect(page.getByTestId("contribution-history")).toContainText(
      "TSP-1005-001",
    );
    // Interest records distinguish posted and accrued (unposted).
    const interest = page.getByTestId("interest-history");
    await expect(interest).toContainText("Posted interest");
    await expect(interest).toContainText("Accrued (not yet posted)");
    await expect(interest).toContainText("4,000.00");
    await expect(interest).toContainText("4,500.00");
    await expect(interest).toContainText("Not yet posted");
  });

  test("shows empty savings and transaction states for customers without data", async ({
    page,
  }) => {
    // Tunde has banking transactions but no savings.
    await openSavingsTab(page, "cus_1004");
    await expect(page.getByTestId("savings-empty-state")).toContainText(
      "No savings subscriptions",
    );
    await expect(page.getByTestId("savings-total")).toContainText("—");
    await expect(page.getByTestId("savings-active-count")).toContainText("0");
    await expect(
      page.getByTestId("empty-subscribe-to-savings"),
    ).toBeVisible();

    await page.getByTestId("customer-tab-transactions").click();
    await expect(page.getByTestId("transaction-category-savings")).toContainText(
      "0",
    );
    await page.getByTestId("transaction-category-savings").click();
    await expect(page.getByTestId("transactions-empty-state")).toContainText(
      "No transactions in this category",
    );
    await page.getByTestId("transaction-category-banking").click();
    await expect(page.getByTestId("transaction-row-BNK-1004-001")).toBeVisible();

    // Blessing has savings transactions but no banking transactions.
    await openTransactionsTab(page, "cus_1014");
    await page.getByTestId("transaction-category-banking").click();
    await expect(page.getByTestId("transactions-empty-state")).toContainText(
      "No transactions in this category",
    );
    await page.getByTestId("transaction-category-savings").click();
    await expect(page.getByTestId("transaction-row-TSF-1014-007")).toBeVisible();

    // Fatima has neither.
    await openTransactionsTab(page, "cus_1010");
    await expect(page.getByTestId("transactions-empty-state")).toContainText(
      "No transactions recorded",
    );
  });

  test("validates and creates a Target Savings subscription without debiting Main Balance", async ({
    page,
  }) => {
    await openSavingsTab(page, "cus_1004");
    await page.getByTestId("subscribe-to-savings").click();
    const dialog = page.getByTestId("subscribe-dialog");
    await expect(dialog).toBeVisible();

    await page.getByTestId("product-type-target").click();
    // Only active products are listed; inactive legacy product is excluded.
    const productSelect = page.getByTestId("subscribe-product-select");
    await expect(productSelect.locator("option")).toHaveText([
      "Target Savings Plus",
      "Target Savings Basic",
    ]);

    await page.getByTestId("subscribe-target-name").fill("New laptop");
    await page.getByTestId("subscribe-target-category").selectOption("Other");
    await page.getByTestId("subscribe-target-amount").fill("1000");
    await page.getByTestId("subscribe-maturity-date").fill("2026-12-20");
    await page.getByTestId("subscribe-continue").click();

    await expect(dialog).toContainText(
      "Target amount must be between ₦5,000 and ₦5,000,000.",
    );
    await expect(dialog).toContainText(
      "Savings duration must be between 1 and 24 months.",
    );

    const basicFrequencies = ["weekly", "monthly"];
    await productSelect.selectOption("target-basic");
    await expect(page.getByTestId("subscribe-frequency").locator("option")).toHaveText(
      basicFrequencies.map((entry) => entry[0].toUpperCase() + entry.slice(1)),
    );

    await productSelect.selectOption("target-plus");
    await page.getByTestId("subscribe-target-amount").fill("500000");
    await page
      .getByTestId("subscribe-frequency")
      .selectOption("monthly");
    await page.getByTestId("subscribe-start-date").fill("2026-12-15");
    await page.getByTestId("subscribe-maturity-date").fill("2027-06-15");
    await expect(dialog).toContainText("83,400.00 per monthly");
    await expect(dialog).toContainText("12% p.a.");
    await expect(dialog).toContainText("Withdrawals before maturity");

    await page.getByTestId("subscribe-continue").click();
    const review = page.getByTestId("subscribe-review");
    await expect(review).toBeVisible();
    await expect(review).toContainText("Tunde Ibrahim");
    await expect(review).toContainText("cus_1004");
    await expect(review).toContainText("Target Savings Plus");
    await expect(review).toContainText("New laptop");
    await expect(review).toContainText("500,000.00");
    await expect(review).toContainText("15 Dec 2026");
    await expect(review).toContainText("15 Jun 2027");
    await expect(review).toContainText(
      "Creating this subscription does not debit",
    );

    await page.getByTestId("confirm-subscription").click();
    const success = page.getByTestId("subscribe-success");
    await expect(success).toBeVisible();
    await expect(page.getByTestId("subscribe-success-id")).toContainText(
      "TSA-1004-01",
    );
    await page.getByTestId("subscribe-close").click();

    await expect(
      page.getByTestId("savings-subscription-sub_tgt_1004_01"),
    ).toBeVisible();
    await expect(page.getByTestId("savings-active-count")).toContainText("1");
    // No initial debit: Main Balance remains unchanged.
    await expect(page.getByText("₦65,400.75").first()).toBeVisible();
    await expect(page.getByTestId("customer-toast")).toContainText(
      "Target Savings Plus subscription created.",
    );

    await page.getByTestId("customer-tab-activity").click();
    await expect(page.getByTestId("activity-log-section")).toContainText(
      "Subscription created",
    );
    await expect(page.getByTestId("activity-log-section")).toContainText(
      "TSA-1004-01",
    );
  });

  test("validates and creates a Safebox subscription using product settings", async ({
    page,
  }) => {
    await openSavingsTab(page, "cus_1004");
    await page.getByTestId("subscribe-to-savings").click();
    await page.getByTestId("product-type-safebox").click();

    await expect(
      page.getByTestId("subscribe-product-select").locator("option"),
    ).toHaveText(["PayRep Safebox"]);
    await expect(page.getByTestId("subscribe-frequency").locator("option")).toHaveText([
      "Weekly",
      "Monthly",
    ]);
    await expect(page.getByTestId("subscribe-dialog")).toContainText(
      "recurring deductions",
    );
    await expect(page.getByTestId("subscribe-dialog")).toContainText(
      "Main Balance (2016629013)",
    );

    await page.getByTestId("subscribe-safebox-amount").fill("500");
    await page.getByTestId("subscribe-continue").click();
    await expect(page.getByTestId("subscribe-dialog")).toContainText(
      "Savings amount must be between ₦1,000 and ₦10,000,000.",
    );

    await page.getByTestId("subscribe-safebox-amount").fill("25000");
    await page.getByTestId("subscribe-frequency").selectOption("weekly");
    await page.getByTestId("subscribe-auto-deposit-time").fill("09:30");
    await page.getByTestId("subscribe-continue").click();

    const review = page.getByTestId("subscribe-review");
    await expect(review).toContainText("PayRep Safebox");
    await expect(review).toContainText("25,000.00");
    await expect(review).toContainText("Weekly");
    await expect(review).toContainText("09:30");
    await expect(review).toContainText("Main Balance · 2016629013");

    await page.getByTestId("confirm-subscription").click();
    await expect(page.getByTestId("subscribe-success-id")).toContainText(
      "SBX-1004-01",
    );
    await page.getByTestId("subscribe-close").click();

    const card = page.getByTestId("savings-subscription-sub_sbx_1004_01");
    await expect(card).toContainText("PayRep Safebox");
    await expect(card).toContainText("Enabled");
    await expect(card).toContainText("25,000.00");
    await expect(card).toContainText("Weekly");
    await expect(card).toContainText("09:30");
  });

  test("validates and creates a Spend & Save subscription with percentage and fixed rules", async ({
    page,
  }) => {
    await openSavingsTab(page, "cus_1004");
    await page.getByTestId("subscribe-to-savings").click();
    await page.getByTestId("product-type-spend-save").click();

    await expect(
      page.getByTestId("subscribe-product-select").locator("option"),
    ).toHaveText(["PayRep Spend & Save"]);
    await expect(page.getByTestId("subscribe-dialog")).toContainText(
      "Main Balance · 2016629013",
    );
    await expect(page.getByTestId("subscribe-dialog")).toContainText(
      "Spend & Save Wallet",
    );

    await page.getByTestId("subscribe-method").selectOption("percentage");
    await page.getByTestId("subscribe-percentage").fill("40");
    await page.getByTestId("subscribe-continue").click();
    await expect(page.getByTestId("subscribe-dialog")).toContainText(
      "Savings percentage must be between 5% and 30%.",
    );

    await page.getByTestId("subscribe-percentage").fill("12.5");
    await page.getByTestId("subscribe-continue").click();
    await expect(page.getByTestId("subscribe-review")).toContainText(
      "Percentage-Based",
    );
    await expect(page.getByTestId("subscribe-review")).toContainText("12.5%");
    await page.getByTestId("confirm-subscription").click();
    await expect(page.getByTestId("subscribe-success-id")).toContainText(
      "SSV-1004-01",
    );
    await page.getByTestId("subscribe-close").click();
    const card = page.getByTestId("savings-subscription-sub_sns_1004_01");
    await expect(card).toContainText("Percentage-Based");
    await expect(card).toContainText("12.5%");
    await expect(card).toContainText("0.00");

    // Fixed amount validation and creation.
    await page.getByTestId("subscribe-to-savings").click();
    await page.getByTestId("product-type-spend-save").click();
    await page.getByTestId("subscribe-method").selectOption("fixed");
    await page.getByTestId("subscribe-fixed-amount").fill("100");
    await page.getByTestId("subscribe-continue").click();
    await expect(page.getByTestId("subscribe-dialog")).toContainText(
      "Savings amount must be between ₦500 and ₦100,000.",
    );
    await page.getByTestId("subscribe-fixed-amount").fill("2500");
    await page.getByTestId("subscribe-continue").click();
    await expect(page.getByTestId("subscribe-review")).toContainText(
      "Fixed Amount",
    );
    await expect(page.getByTestId("subscribe-review")).toContainText(
      "2,500.00",
    );
    await page.getByTestId("confirm-subscription").click();
    await expect(page.getByTestId("subscribe-success-id")).toContainText(
      "SSV-1004-02",
    );
    await page.getByTestId("subscribe-close").click();
    await expect(
      page.getByTestId("savings-subscription-sub_sns_1004_02"),
    ).toContainText("Fixed Amount");
  });

  test("Safebox pause, resume and disable returns balance minus breaking fee and forfeited interest", async ({
    page,
  }) => {
    await openSavingsTab(page, "cus_1001");
    await page.getByTestId("open-subscription-sub_sbx_1001_1").click();
    const drawer = page.getByTestId("savings-detail-drawer");
    await expect(drawer).toBeVisible();
    await expect(page.getByTestId("savings-detail-overview")).toContainText(
      "Enabled",
    );
    await expect(page.getByTestId("customer-main-balance")).toContainText(
      "842,300.50",
    );
    await expect(page.getByTestId("automatic-deposit-schedule")).toContainText(
      "Scheduled",
    );

    // Pause requires a reason and retains the balance in the account.
    await page.getByTestId("safebox-pause-button").click();
    const pauseDialog = page.getByTestId("pause-savings-dialog");
    await expect(pauseDialog).toContainText("Pause Safebox Savings?");
    await expect(page.getByTestId("confirm-pause-action")).toBeDisabled();
    await pauseDialog.getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByTestId("safebox-pause-button")).toBeVisible();

    await page.getByTestId("safebox-pause-button").click();
    await page.getByTestId("pause-reason").fill("Customer requested pause on auto-deposits.");
    await page.getByTestId("confirm-pause-action").click();
    await expect(drawer).toContainText("Paused");
    await expect(page.getByTestId("safebox-resume-button")).toBeVisible();
    await expect(page.getByTestId("safebox-pause-button")).toHaveCount(0);
    await expect(page.getByTestId("automatic-deposit-schedule")).not.toContainText(
      "Scheduled",
    );
    await expect(page.getByTestId("customer-main-balance")).toContainText(
      "842,300.50",
    );
    await expect(page.getByTestId("savings-detail-overview")).toContainText(
      "402,400.00",
    );

    // Resume reactivates the schedule.
    await page.getByTestId("safebox-resume-button").click();
    await expect(page.getByTestId("pause-savings-dialog")).toContainText(
      "Resume Safebox Savings?",
    );
    await page.getByTestId("pause-reason").fill("Customer confirmed restart.");
    await page.getByTestId("confirm-pause-action").click();
    await expect(page.getByTestId("safebox-pause-button")).toBeVisible();
    await expect(page.getByTestId("automatic-deposit-schedule")).toContainText(
      "Scheduled",
    );

    // Disable confirmation shows fee, forfeiture and expected return.
    await page.getByTestId("safebox-disable-button").click();
    const disableDialog = page.getByTestId("disable-savings-dialog");
    await expect(disableDialog).toBeVisible();
    await expect(disableDialog).toContainText("Adaeze Okafor");
    await expect(disableDialog).toContainText("PayRep Safebox");
    await expect(disableDialog).toContainText("SBX-1001-01");
    await expect(disableDialog).toContainText("402,400.00");
    await expect(page.getByTestId("disable-fee-amount")).toContainText(
      "4,024.00",
    );
    await expect(page.getByTestId("disable-forfeiture-amount")).toContainText(
      "650.00",
    );
    await expect(page.getByTestId("disable-return-amount")).toContainText(
      "398,376.00",
    );
    await expect(disableDialog).toContainText("Customer's Main Balance");
    await expect(disableDialog).toContainText("2014488720");
    await page.getByTestId("disable-reason").fill("Customer requested account closure.");
    await page.getByTestId("confirm-disable-account").click();

    await expect(drawer).toContainText("Disabled");
    await expect(drawer).toContainText("398,376.00");
    await expect(page.getByTestId("customer-main-balance")).toContainText(
      "1,240,676.50",
    );
    await expect(page.getByTestId("safebox-pause-button")).toHaveCount(0);
    await expect(page.getByTestId("safebox-resume-button")).toHaveCount(0);
    await expect(page.getByTestId("safebox-disable-button")).toHaveCount(0);
    await expect(page.getByTestId("automatic-deposit-schedule")).not.toContainText(
      "Scheduled",
    );

    await drawer.getByRole("button", { name: "Close", exact: true }).last().click();

    // Savings summary excludes the returned balance; history remains intact.
    await expect(page.getByTestId("savings-total")).toContainText("1,867,550.00");
    await expect(page.getByTestId("savings-active-count")).toContainText("3");
    await expect(page.getByTestId("disabled-return-note-sub_sbx_1001_1")).toContainText(
      "398,376.00 returned to Main Balance",
    );

    // Return transaction and separate breaking fee appear in unified history.
    await page.getByTestId("customer-tab-transactions").click();
    await page.getByTestId("transaction-search").fill("SVR-");
    await expect(page.locator('[data-testid^="transaction-row-SVR-"]')).toHaveCount(1);
    await page.locator('[data-testid^="view-transaction-SVR-"]').click();
    const txDrawer = page.getByTestId("transaction-detail-drawer");
    await expect(txDrawer).toContainText("SBX-1001-01");
    await expect(txDrawer).toContainText("Main Balance · 2014488720");
    await expect(txDrawer).toContainText("398,376.00");
    await expect(txDrawer).toContainText("4,024.00");
    await expect(txDrawer).toContainText("Net amount returned");
    await txDrawer.getByRole("button", { name: "Close", exact: true }).last().click();

    await page.getByTestId("transaction-search").fill("SVF-");
    await expect(page.locator('[data-testid^="transaction-row-SVF-"]')).toHaveCount(1);
    await expect(page.locator('[data-testid^="transaction-row-SVF-"]')).toContainText(
      "Breaking Fee",
    );
    await expect(page.locator('[data-testid^="transaction-row-SVF-"]')).toContainText(
      "4,024.00",
    );

    // Previous deposits remain in history.
    await page.getByTestId("transaction-search").fill("SBX-1001-01-08");
    await expect(page.getByTestId("transaction-row-SBX-1001-01-08")).toBeVisible();

    // Activity log records administrator, reason, amount returned and fee.
    await page.getByTestId("customer-tab-activity").click();
    const log = page.getByTestId("activity-log-section");
    await expect(log).toContainText("Savings account paused");
    await expect(log).toContainText("Savings account resumed");
    await expect(log).toContainText("Savings account disabled");
    await expect(log).toContainText("Customer requested pause on auto-deposits.");
    await expect(log).toContainText("Customer requested account closure.");
    await expect(log).toContainText("398,376.00");
    await expect(log).toContainText("Fee ₦4,024.00");
    await expect(log).toContainText("Demo Operator");
  });

  test("Target Savings pause, resume and disable forfeits accrued interest and applies early withdrawal fee", async ({
    page,
  }) => {
    await openSavingsTab(page, "cus_1001");
    await page.getByTestId("open-subscription-sub_tgt_1001_1").click();
    const drawer = page.getByTestId("savings-detail-drawer");
    await expect(drawer).toBeVisible();
    await expect(page.getByTestId("contribution-schedule")).toContainText(
      "Scheduled",
    );

    await page.getByTestId("target-pause-button").click();
    const pauseDialog = page.getByTestId("pause-savings-dialog");
    await expect(pauseDialog).toContainText("Pause Target Savings?");
    await page.getByTestId("pause-reason").fill("Temporary pause requested by customer.");
    await page.getByTestId("confirm-pause-action").click();
    await expect(drawer).toContainText("Paused");
    await expect(page.getByTestId("contribution-schedule")).not.toContainText(
      "Scheduled",
    );
    await expect(page.getByTestId("customer-main-balance")).toContainText(
      "842,300.50",
    );

    await page.getByTestId("target-resume-button").click();
    await page.getByTestId("pause-reason").fill("Customer confirmed resumption.");
    await page.getByTestId("confirm-pause-action").click();
    await expect(page.getByTestId("target-pause-button")).toBeVisible();
    await expect(page.getByTestId("contribution-schedule")).toContainText(
      "Scheduled",
    );

    await page.getByTestId("target-disable-button").click();
    const disableDialog = page.getByTestId("disable-savings-dialog");
    await expect(disableDialog).toContainText("Target Savings Plus");
    await expect(disableDialog).toContainText("TSA-1001-01");
    // 1,250,000 saved + 30,300 posted interest = 1,280,300 withdrawable.
    await expect(disableDialog).toContainText("1,280,300.00");
    // 1% early withdrawal fee = 12,803.00; return = 1,267,497.00.
    await expect(page.getByTestId("disable-fee-amount")).toContainText(
      "12,803.00",
    );
    await expect(page.getByTestId("disable-forfeiture-amount")).toContainText(
      "24,600.00",
    );
    await expect(page.getByTestId("disable-return-amount")).toContainText(
      "1,267,497.00",
    );
    await expect(disableDialog).toContainText("Main Balance");
    await page.getByTestId("disable-reason").fill("Customer requested early closure.");
    await page.getByTestId("confirm-disable-account").click();

    await expect(drawer).toContainText("Disabled");
    await expect(page.getByTestId("customer-main-balance")).toContainText(
      "2,109,797.50",
    );
    await expect(page.getByTestId("target-pause-button")).toHaveCount(0);
    await expect(page.getByTestId("target-disable-button")).toHaveCount(0);
    await expect(page.getByTestId("contribution-schedule")).not.toContainText(
      "Scheduled",
    );

    // Interest history preserves prior records and shows separate forfeiture.
    const interest = page.getByTestId("interest-history");
    await expect(interest).toContainText("Account disable");
    await expect(interest).toContainText("Forfeited ₦24,600.00");
    await expect(interest).toContainText("Jul 2026");

    await drawer.getByRole("button", { name: "Close", exact: true }).last().click();
    // Remaining savings: 600,000 + 402,400 + 17,550 = 1,019,950.
    await expect(page.getByTestId("savings-total")).toContainText("1,019,950.00");
    await expect(page.getByTestId("disabled-return-note-sub_tgt_1001_1")).toContainText(
      "1,267,497.00 returned to Main Balance",
    );

    await page.getByTestId("customer-tab-transactions").click();
    await page.getByTestId("transaction-search").fill("SVR-");
    await expect(page.locator('[data-testid^="transaction-row-SVR-"]')).toHaveCount(1);
    await expect(page.locator('[data-testid^="transaction-row-SVR-"]')).toContainText(
      "Withdrawal",
    );
    await expect(page.locator('[data-testid^="transaction-row-SVR-"]')).toContainText(
      "1,267,497.00",
    );
    await page.getByTestId("transaction-search").fill("SVF-");
    await expect(page.locator('[data-testid^="transaction-row-SVF-"]')).toHaveCount(1);
    await expect(page.locator('[data-testid^="transaction-row-SVF-"]')).toContainText(
      "Penalty",
    );
    await expect(page.locator('[data-testid^="transaction-row-SVF-"]')).toContainText(
      "12,803.00",
    );

    await page.getByTestId("customer-tab-activity").click();
    const log = page.getByTestId("activity-log-section");
    await expect(log).toContainText("Savings account disabled");
    await expect(log).toContainText("Customer requested early closure.");
    await expect(log).toContainText("1,267,497.00");
    await expect(log).toContainText("Fee ₦12,803.00");
  });

  test("supports editing, pausing and disabling Spend & Save while preserving originals", async ({
    page,
  }) => {
    await openSavingsTab(page, "cus_1001");
    await page.getByTestId("open-subscription-sub_sns_1001_1").click();
    const drawer = page.getByTestId("savings-detail-drawer");
    await expect(page.getByTestId("spend-save-rule")).toContainText("10%");

    await page.getByTestId("edit-rule-button").click();
    const editDialog = page.getByTestId("edit-rule-dialog");
    await expect(editDialog).toBeVisible();
    await page.getByTestId("edit-rule-percentage").fill("40");
    await page.getByTestId("save-rule-button").click();
    await expect(editDialog).toContainText(
      "Savings percentage must be between 5% and 30%.",
    );

    await page.getByTestId("edit-rule-percentage").fill("15");
    await page.getByTestId("save-rule-button").click();
    await expect(editDialog).toHaveCount(0);
    await expect(page.getByTestId("spend-save-rule")).toContainText("15%");

    // Pause stops future deductions and keeps the wallet balance.
    await page.getByTestId("spend-save-pause-button").click();
    const pauseDialog = page.getByTestId("pause-savings-dialog");
    await expect(pauseDialog).toContainText("Pause Spend & Save?");
    await page.getByTestId("pause-reason").fill("Temporary stop on deductions.");
    await page.getByTestId("confirm-pause-action").click();
    await expect(drawer).toContainText("Paused");
    await expect(page.getByTestId("spend-save-total")).toContainText("17,550.00");
    await expect(page.getByTestId("customer-main-balance")).toContainText(
      "842,300.50",
    );

    await page.getByTestId("spend-save-resume-button").click();
    await page.getByTestId("pause-reason").fill("Deductions should resume.");
    await page.getByTestId("confirm-pause-action").click();
    await expect(page.getByTestId("spend-save-pause-button")).toBeVisible();

    // Disable returns the full wallet balance with no fee.
    await page.getByTestId("spend-save-disable-button").click();
    const disableDialog = page.getByTestId("disable-savings-dialog");
    await expect(disableDialog).toContainText("PayRep Spend & Save");
    await expect(disableDialog).toContainText("SSV-1001-01");
    await expect(disableDialog).toContainText("17,550.00");
    await expect(page.getByTestId("disable-fee-amount")).toContainText(
      "None configured",
    );
    await expect(page.getByTestId("disable-forfeiture-amount")).toContainText(
      "Not applicable",
    );
    await expect(page.getByTestId("disable-return-amount")).toContainText(
      "17,550.00",
    );
    await page.getByTestId("disable-reason").fill("Customer moved savings to another goal.");
    await page.getByTestId("confirm-disable-account").click();

    await expect(drawer).toContainText("Disabled");
    await expect(page.getByTestId("customer-main-balance")).toContainText(
      "859,850.50",
    );
    await expect(page.getByTestId("edit-rule-button")).toHaveCount(0);
    await expect(page.getByTestId("spend-save-disable-button")).toHaveCount(0);
    await expect(page.getByTestId("spend-save-pause-button")).toHaveCount(0);
    // Historical deductions and failed attempts remain visible.
    await expect(page.getByTestId("spend-save-successful-list")).toContainText(
      "SD-1001-01",
    );
    await expect(page.getByTestId("spend-save-failed-list")).toContainText(
      "SD-1001-07",
    );
    await expect(page.getByTestId("spend-save-successful")).toContainText("6");
    await expect(page.getByTestId("spend-save-failed")).toContainText("1");

    await drawer.getByRole("button", { name: "Close", exact: true }).last().click();
    await expect(page.getByTestId("savings-total")).toContainText("2,252,400.00");
    await expect(page.getByTestId("savings-active-count")).toContainText("3");

    await page.getByTestId("customer-tab-transactions").click();
    await page.getByTestId("transaction-search").fill("SVR-");
    await expect(page.locator('[data-testid^="transaction-row-SVR-"]')).toHaveCount(1);
    await expect(page.locator('[data-testid^="transaction-row-SVR-"]')).toContainText(
      "Spend & Save Wallet · SSV-1001-01",
    );
    await expect(page.locator('[data-testid^="transaction-row-SVR-"]')).toContainText(
      "Main Balance · 2014488720",
    );
    await page.getByTestId("transaction-search").fill("SD-1001-01");
    await expect(page.getByTestId("transaction-row-SD-1001-01")).toBeVisible();
    await page.getByTestId("transaction-search").fill("BNK-1001-007");
    await expect(page.getByTestId("transaction-row-BNK-1001-007")).toContainText(
      "Successful",
    );

    await page.getByTestId("customer-tab-activity").click();
    const log = page.getByTestId("activity-log-section");
    await expect(log).toContainText("Savings rule updated");
    await expect(log).toContainText("10% (percentage)");
    await expect(log).toContainText("15% (percentage)");
    await expect(log).toContainText("Savings account paused");
    await expect(log).toContainText("Savings account resumed");
    await expect(log).toContainText("Savings account disabled");
    await expect(log).toContainText("Customer moved savings to another goal.");
    await expect(log).toContainText("17,550.00");
  });

  test("shows Target Savings account detail sections, schedules, filtered history and interest", async ({
    page,
  }) => {
    await openSavingsTab(page, "cus_1001");
    await page.getByTestId("open-subscription-sub_tgt_1001_1").click();
    const drawer = page.getByTestId("savings-detail-drawer");
    await expect(drawer).toBeVisible();
    await expect(page.getByTestId("savings-detail-target")).toBeVisible();
    await expect(page.getByTestId("savings-detail-overview")).toContainText(
      "Rent for 2027",
    );
    await expect(page.getByTestId("savings-detail-overview")).toContainText(
      "1,250,000.00",
    );
    await expect(page.getByTestId("savings-detail-overview")).toContainText(
      "24,600.00",
    );
    await expect(page.getByTestId("savings-detail-overview")).toContainText(
      "30,300.00",
    );
    await expect(page.getByTestId("target-progress-section")).toContainText(
      "62.5%",
    );
    await expect(page.getByTestId("contribution-schedule")).toContainText(
      "TSA-1001-01-02",
    );
    await expect(page.getByTestId("contribution-schedule")).toContainText(
      "Scheduled",
    );
    await expect(page.getByTestId("contribution-history")).toContainText(
      "TSA-1001-01-06",
    );
    await expect(page.getByTestId("withdrawal-history-empty")).toBeVisible();

    // Filter contribution history by type and status.
    await page.getByTestId("history-filter-type").selectOption(
      "Automatic Contribution",
    );
    await expect(page.getByTestId("contribution-history-table")).toContainText(
      "TSA-1001-01-06",
    );
    await page.getByTestId("history-filter-status").selectOption("failed");
    await expect(page.getByTestId("contribution-history-table")).toContainText(
      "No records match the selected filters.",
    );
    await page.getByTestId("history-filter-type").selectOption("all");
    await page.getByTestId("history-filter-status").selectOption("all");
    await page.getByTestId("history-filter-from").fill("2026-12-01");
    await page.getByTestId("history-filter-to").fill("2026-12-31");
    await expect(page.getByTestId("contribution-history-table")).toContainText(
      "TSA-1001-01-06",
    );
    await expect(page.getByTestId("contribution-history-table")).not.toContainText(
      "TSF-1001-001",
    );

    // Interest history separates accrued and posted records.
    const interest = page.getByTestId("interest-history");
    await expect(interest).toContainText("Jul 2026");
    await expect(interest).toContainText("Not yet posted");
    await expect(interest).toContainText("12% p.a.");
    await expect(interest).toContainText("24,600.00");
    await expect(interest).toContainText("30,300.00");
  });

  test("unified transactions support categories, search, filters, sorting, pagination and details", async ({
    page,
  }) => {
    await openTransactionsTab(page, "cus_1001");

    const counts = page.getByTestId("transactions-tab");
    await expect(counts).toContainText("55 records");
    await expect(page.getByTestId("transaction-category-all")).toContainText(
      "55",
    );
    await expect(page.getByTestId("transaction-category-banking")).toContainText(
      "13",
    );
    await expect(page.getByTestId("transaction-category-savings")).toContainText(
      "42",
    );
    // 13 banking + 42 savings = 55 total, so no records are duplicated.

    // Default sort is newest first.
    await expect(
      page.locator('[data-testid^="transaction-row-"]').first(),
    ).toContainText("INT-SBX_1001_1-3");

    // Category filters.
    await page.getByTestId("transaction-category-banking").click();
    await expect(page.locator('[data-testid^="transaction-row-"]')).toHaveCount(8);
    await expect(page.getByTestId("transaction-row-BNK-1001-013")).toBeVisible();
    await page.getByTestId("transaction-category-savings").click();
    await expect(page.getByTestId("transaction-row-BNK-1001-013")).toHaveCount(0);
    await expect(page.getByTestId("transaction-row-SD-1001-07")).toBeVisible();

    // Search by reference.
    await page.getByTestId("transaction-search").fill("SD-1001-01");
    await expect(page.locator('[data-testid^="transaction-row-"]')).toHaveCount(1);
    await page.getByTestId("clear-transaction-filters").click();

    // Type, status and date filters.
    await page.getByTestId("transaction-type").selectOption("Savings Deduction");
    await expect(page.locator('[data-testid^="transaction-row-"]')).toHaveCount(6);
    await page.getByTestId("transaction-status").selectOption("failed");
    await expect(
      page.getByTestId("transactions-empty-state"),
    ).toContainText("No transactions match your filters");
    await page.getByTestId("transaction-status").selectOption("all");
    await page.getByTestId("clear-transaction-filters").click();

    await page.getByTestId("transaction-category-all").click();
    await page.getByTestId("transaction-status").selectOption("failed");
    await expect(page.getByTestId("transaction-row-BNK-1001-013")).toBeVisible();
    await expect(page.getByTestId("transaction-row-SD-1001-07")).toBeVisible();
    await page.getByTestId("transaction-status").selectOption("all");
    await page.getByTestId("transaction-from").fill("2027-01-01");
    await expect(page.getByTestId("transactions-empty-state")).toBeVisible();
    await page.getByTestId("clear-transaction-filters").click();

    // Sorting by amount descending puts the largest transaction first.
    await page.getByTestId("sort-amount").click();
    await expect(
      page.locator('[data-testid^="transaction-row-"]').first(),
    ).toContainText("TSF-1001-001");
    await page.getByTestId("sort-date").click();
    await expect(
      page.locator('[data-testid^="transaction-row-"]').first(),
    ).toContainText("INT-SBX_1001_1-3");
    await page.getByTestId("sort-date").click();
    await expect(
      page.locator('[data-testid^="transaction-row-"]').first(),
    ).toContainText("TSF-1001-002");

    // Pagination (restore newest-first ordering).
    await page.getByTestId("sort-date").click();
    await expect(page.getByTestId("transactions-page")).toContainText(
      "Page 1 of 7",
    );
    const firstPageFirstRow = await page
      .locator('[data-testid^="transaction-row-"]')
      .first()
      .getAttribute("data-testid");
    await page.getByTestId("transactions-next").click();
    await expect(page.getByTestId("transactions-page")).toContainText(
      "Page 2 of 7",
    );
    const secondPageFirstRow = await page
      .locator('[data-testid^="transaction-row-"]')
      .first()
      .getAttribute("data-testid");
    expect(secondPageFirstRow).not.toBe(firstPageFirstRow);
  });

  test("transaction detail traces Spend & Save deductions to original banking transactions", async ({
    page,
  }) => {
    await openTransactionsTab(page, "cus_1001");

    // Successful deduction.
    await page.getByTestId("transaction-search").fill("SD-1001-01");
    await page.getByTestId("view-transaction-SD-1001-01").click();
    let drawer = page.getByTestId("transaction-detail-drawer");
    await expect(drawer).toBeVisible();
    await expect(drawer).toContainText("SD-1001-01");
    await expect(drawer).toContainText("Savings Deduction");
    await expect(drawer).toContainText("2,500.00");
    await expect(drawer).toContainText("MegaMart Supermarket");
    await expect(drawer).toContainText("Main Balance · 2014488720");
    await expect(drawer).toContainText("Spend & Save Wallet · SSV-1001-01");
    const trace = page.getByTestId("transaction-savings-trace");
    await expect(trace).toContainText("BNK-1001-001");
    await expect(trace).toContainText("25,000.00");
    await expect(trace).toContainText("Percentage-Based");
    await expect(trace).toContainText("10%");
    await expect(trace).toContainText("2,500.00");
    await expect(trace).toContainText("Successful");
    await drawer.getByRole("button", { name: "Close", exact: true }).last().click();

    // Failed deduction keeps original transaction successful.
    await page.getByTestId("clear-transaction-filters").click();
    await page.getByTestId("transaction-search").fill("SD-1001-07");
    await page.getByTestId("view-transaction-SD-1001-07").click();
    drawer = page.getByTestId("transaction-detail-drawer");
    await expect(drawer).toContainText("Failed Savings Deduction");
    await expect(drawer).toContainText("Insufficient Main Balance");
    await expect(drawer).toContainText("did not increase the savings balance");
    await expect(drawer).toContainText("original banking transaction remains successful");
    await expect(page.getByTestId("transaction-savings-trace")).toContainText(
      "BNK-1001-007",
    );
    await expect(page.getByTestId("transaction-savings-trace")).toContainText(
      "Successful",
    );
    await drawer.getByRole("button", { name: "Close", exact: true }).last().click();

    // Banking transaction shows its linked failed deduction without reversal.
    await page.getByTestId("clear-transaction-filters").click();
    await page.getByTestId("transaction-search").fill("BNK-1001-007");
    await page.getByTestId("view-transaction-BNK-1001-007").click();
    drawer = page.getByTestId("transaction-detail-drawer");
    await expect(page.getByTestId("transaction-linked-deductions")).toContainText(
      "SD-1001-07",
    );
    await expect(page.getByTestId("transaction-linked-deductions")).toContainText(
      "Failed",
    );
    await drawer.getByRole("button", { name: "Close", exact: true }).last().click();

    // Interest transaction exposes rate and calculation period.
    await page.getByTestId("clear-transaction-filters").click();
    await page.getByTestId("transaction-search").fill("INT-TGT_1001_1-1");
    await page.getByTestId("view-transaction-INT-TGT_1001_1-1").click();
    drawer = page.getByTestId("transaction-detail-drawer");
    await expect(page.getByTestId("transaction-interest-details")).toContainText(
      "12% p.a.",
    );
    await expect(page.getByTestId("transaction-interest-details")).toContainText(
      "Jul 2026",
    );
  });

  test("customer details remain inside the viewport on narrow screens", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openCustomer(page, "cus_1001");
    for (const tab of ["overview", "accounts", "transactions", "savings", "activity"]) {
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
