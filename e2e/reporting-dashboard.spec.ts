import { expect, test, type Page } from "@playwright/test";

import { openWorkspace, setThemeFromAccountMenu } from "./helpers";

async function openDashboard(page: Page) {
  await openWorkspace(page, "/reports");
  await expect(page.getByTestId("reporting-dashboard")).toBeVisible({
    timeout: 10000,
  });
  await expect(page.getByTestId("dashboard-metric-transactions")).toBeVisible();
}

async function openChannel(page: Page, channel: string) {
  await openWorkspace(page, `/reports/transactions/channels/${channel}`);
  await expect(page.getByTestId("reporting-channel-detail")).toBeVisible({
    timeout: 10000,
  });
  await expect(page.getByTestId("channel-metric-volume")).toBeVisible();
}

async function openCategory(page: Page, category: string) {
  await openWorkspace(page, `/reports/${category}`);
  await expect(page.getByTestId(`reporting-category-${category}`)).toBeVisible({
    timeout: 10000,
  });
}

async function openCommissionReport(page: Page) {
  await openWorkspace(page, "/reports/commissions");
  await expect(page.getByTestId("commission-report")).toBeVisible({
    timeout: 10000,
  });
  await expect(page.getByTestId("commission-report-total")).toBeVisible();
}

async function openMobileAppVersions(page: Page) {
  await openWorkspace(page, "/reports/mobile-app-versions");
  await expect(page.getByTestId("mobile-app-versions-report")).toBeVisible({
    timeout: 10000,
  });
  await expect(page.getByTestId("mobile-app-total-users")).toBeVisible();
}

test.describe("Central reporting dashboard", () => {
  test("reports section tabs expose all reporting sections", async ({
    page,
  }) => {
    await openDashboard(page);

    await expect(page.getByTestId("reports-section-tabs")).toBeVisible();
    await expect(page.getByTestId("reports-tab-overview")).toHaveAttribute(
      "data-active",
      "true",
    );
    await expect(page.getByTestId("reports-tab-overview")).toHaveAttribute(
      "aria-current",
      "page",
    );
    const primaryNav = page.getByRole("navigation", { name: "Primary" });
    await expect(
      primaryNav.getByRole("link", { name: "Platform Overview" }),
    ).toHaveAttribute("aria-current", "page");
    await expect(
      primaryNav.getByRole("link", { name: "Transaction Reports" }),
    ).not.toHaveAttribute("aria-current", "page");
    await expect(page.getByTestId("reports-tab-transactions")).toHaveAttribute(
      "data-active",
      "false",
    );

    await page.getByTestId("reports-tab-transactions").click();
    await expect(page).toHaveURL(/\/reports\/transactions$/);
    await expect(page.getByTestId("reports-section-tabs")).toBeVisible();
    await expect(page.getByTestId("reports-tab-transactions")).toHaveAttribute(
      "data-active",
      "true",
    );
    await expect(
      page.getByRole("link", { name: /Reporting dashboard/i }),
    ).toHaveCount(0);

    await expect(page.getByTestId("reports-tab-commissions")).toBeVisible();
    await page.getByTestId("reports-tab-commissions").click();
    await expect(page).toHaveURL(/\/reports\/commissions$/);
    await expect(page.getByTestId("commission-report")).toBeVisible();
    await expect(page.getByTestId("reports-tab-commissions")).toHaveAttribute(
      "data-active",
      "true",
    );
    await expect(page.getByTestId("reports-tab-transactions")).toHaveAttribute(
      "data-active",
      "false",
    );

    await expect(
      page.getByTestId("reports-tab-mobile-app-versions"),
    ).toBeVisible();
    await page.getByTestId("reports-tab-mobile-app-versions").click();
    await expect(page).toHaveURL(/\/reports\/mobile-app-versions$/);
    await expect(page.getByTestId("mobile-app-versions-report")).toBeVisible();
    await expect(
      page.getByTestId("reports-tab-mobile-app-versions"),
    ).toHaveAttribute("data-active", "true");

    await page.getByTestId("reports-tab-overview").click();
    await expect(page).toHaveURL(/\/reports$/);
    await expect(page.getByTestId("reporting-dashboard")).toBeVisible();
  });

  test("platform overview status and customer-state widgets use pie charts", async ({
    page,
  }) => {
    await openDashboard(page);

    const status = page.getByTestId("dashboard-transaction-status");
    await expect(status).toContainText("Transaction status");
    await expect(status).toContainText(
      "All channels share the prototype's normalised status model.",
    );
    const statusPie = status.getByTestId("reporting-status-pie");
    await expect(statusPie).toBeVisible();
    for (const label of ["Successful", "Pending", "Failed"]) {
      await expect(status).toContainText(label);
    }
    await expect(status).toContainText("%");
    await statusPie.hover({ position: { x: 70, y: 35 } });
    await expect(page.getByRole("tooltip")).toContainText("transactions");
    await expect(page.getByRole("tooltip")).toContainText("%");
    const statusTrendBox = await page
      .getByTestId("dashboard-transaction-trend")
      .boundingBox();
    const statusBox = await status.boundingBox();
    expect(
      Math.abs(
        (statusTrendBox?.height ?? 0) - (statusBox?.height ?? 0),
      ),
    ).toBeLessThan(2);

    const customers = page.getByTestId("dashboard-customer-state");
    await expect(customers).toContainText("Registered vs onboarding");
    await expect(customers).toContainText("Current customer-state snapshot.");
    await expect(
      customers.getByTestId("dashboard-customer-state-pie"),
    ).toBeVisible();
    const customerTrendBox = await page
      .getByTestId("dashboard-customer-trend")
      .boundingBox();
    const customerStateBox = await customers.boundingBox();
    expect(
      Math.abs(
        (customerTrendBox?.height ?? 0) - (customerStateBox?.height ?? 0),
      ),
    ).toBeLessThan(2);
    await expect(
      customers.getByTestId("dashboard-customer-state-registered"),
    ).toContainText("%");
    await expect(
      customers.getByTestId("dashboard-customer-state-onboarding"),
    ).toContainText("%");

    await customers
      .getByTestId("dashboard-customer-state-pie")
      .hover({ position: { x: 70, y: 35 } });
    await expect(page.getByRole("tooltip")).toContainText("customers");
    await expect(page.getByRole("tooltip")).toContainText("%");

    const accounts = page.getByTestId("dashboard-account-status");
    await expect(accounts).toContainText("Active vs inactive");
    await expect(accounts).toContainText("Current account inventory.");
    await expect(
      accounts.getByTestId("dashboard-account-status-pie"),
    ).toBeVisible();
    await expect(accounts.getByTestId("dashboard-account-status-active")).toContainText(
      "%",
    );
    await expect(
      accounts.getByTestId("dashboard-account-status-inactive"),
    ).toContainText("%");
    await accounts
      .getByTestId("dashboard-account-status-pie")
      .hover({ position: { x: 70, y: 35 } });
    await expect(page.getByRole("tooltip")).toContainText("accounts");
    await expect(page.getByRole("tooltip")).toContainText("%");
  });

  test("transaction overview status pie uses the shared horizontal layout", async ({
    page,
  }) => {
    await openWorkspace(page, "/reports/transactions/overview");
    await expect(
      page.getByTestId("reporting-transactions-overview"),
    ).toBeVisible({ timeout: 10000 });
    await expect(page.getByTestId("reporting-transactions-overview")).toContainText(
      "Transaction status",
    );

    const trend = page.getByTestId("transactions-trend");
    const status = page.getByTestId("transactions-status");
    const statusPie = status.getByTestId("reporting-status-pie");
    await expect(trend).toBeVisible();
    await expect(statusPie).toBeVisible();

    const trendBox = await trend.boundingBox();
    const statusBox = await status.boundingBox();
    expect(trendBox).not.toBeNull();
    expect(statusBox).not.toBeNull();
    expect(Math.abs((trendBox?.height ?? 0) - (statusBox?.height ?? 0))).toBeLessThan(
      2,
    );

    await statusPie.hover({ position: { x: 70, y: 35 } });
    await expect(page.getByRole("tooltip")).toContainText("transactions");
    await expect(page.getByRole("tooltip")).toContainText("%");
  });

  test("renders all six reporting categories and clickable platform metrics", async ({
    page,
  }) => {
    await openDashboard(page);

    await expect(page.getByTestId("dashboard-metric-transactions")).toBeVisible();
    await expect(page.getByTestId("dashboard-metric-value")).toBeVisible();
    await expect(page.getByTestId("dashboard-metric-customers")).toBeVisible();
    await expect(page.getByTestId("dashboard-metric-accounts")).toBeVisible();

    for (const channel of ["mobile", "pos", "api", "ussd", "teller"]) {
      await expect(
        page.getByTestId(`dashboard-channel-${channel}`),
      ).toBeVisible();
    }

    await expect(page.getByTestId("dashboard-dispute-total")).toBeVisible();
    await expect(page.getByTestId("dashboard-customer-registered")).toBeVisible();
    await expect(page.getByTestId("dashboard-tier-requests")).toBeVisible();
    await expect(page.getByTestId("dashboard-account-total")).toBeVisible();
    for (const category of [
      "virtual",
      "savings",
      "current",
      "corporate-current",
      "pos-static",
      "other",
    ]) {
      await expect(
        page.getByTestId(`dashboard-account-category-${category}`),
      ).toBeVisible();
    }
    await expect(page.getByTestId("dashboard-product-total-products")).toBeVisible();
    await expect(page.getByTestId("dashboard-teller-deposits")).toBeVisible();
    await expect(page.getByTestId("dashboard-teller-trend")).toBeVisible();

    await expect(
      page.getByTestId("dashboard-metric-transactions"),
    ).toHaveAttribute("data-value", /^\d+$/);

    await expect(
      page.getByTestId("dashboard-metric-customers").locator(".."),
    ).toHaveAttribute("href", /\/reports\/customers/);
    await expect(
      page.getByTestId("dashboard-metric-accounts").locator(".."),
    ).toHaveAttribute("href", /\/reports\/accounts/);
    await expect(
      page.getByTestId("dashboard-product-total-products").locator(".."),
    ).toHaveAttribute("href", "/reports/products");
    await expect(
      page.getByTestId("dashboard-teller-deposits"),
    ).toHaveAttribute("href", /\/reports\/teller-operations/);
  });

  test("global date filter updates activity metrics and trends", async ({ page }) => {
    await openDashboard(page);

    const before = Number(
      await page
        .getByTestId("dashboard-metric-transactions")
        .getAttribute("data-value"),
    );
    expect(before).toBeGreaterThan(0);

    await page.getByLabel("Date range").selectOption("last7");
    await page.getByRole("button", { name: "Apply", exact: true }).click();
    await expect(page.getByTestId("reporting-dashboard")).toBeVisible();

    const after = Number(
      await page
        .getByTestId("dashboard-metric-transactions")
        .getAttribute("data-value"),
    );
    expect(after).toBeGreaterThan(0);
    expect(after).toBeLessThan(before);
  });

  test("channel widgets open the correct channel detail and preserve dates", async ({
    page,
  }) => {
    await openDashboard(page);
    await page.getByTestId("dashboard-channel-mobile").click();

    await expect(page).toHaveURL(
      /\/reports\/transactions\/channels\/mobile\?from=.+&to=.+/,
    );
    await expect(
      page.getByRole("heading", { name: "Mobile Transactions" }),
    ).toBeVisible();
    await expect(page.getByTestId("reporting-failure-analysis")).toBeVisible();
    await expect(page.getByTestId("channel-trend")).toBeVisible();
    await expect(page.getByTestId("channel-trend-bars")).toBeVisible();
    await expect(page.getByTestId("channel-status")).toBeVisible();
    await expect(page.getByTestId("reporting-status-pie")).toBeVisible();
    const trendBox = await page.getByTestId("channel-trend").boundingBox();
    const statusBox = await page.getByTestId("channel-status").boundingBox();
    expect(trendBox).not.toBeNull();
    expect(statusBox).not.toBeNull();
    expect(
      Math.abs((trendBox?.height ?? 0) - (statusBox?.height ?? 0)),
    ).toBeLessThan(2);
    await page.getByTestId("reporting-status-pie").hover({ position: { x: 90, y: 40 } });
    await expect(page.getByRole("tooltip")).toContainText("Successful");
    await expect(page.getByTestId("reporting-failure-trend-bars")).toBeVisible();
    await expect(page.getByTestId("channel-records")).toBeVisible();

    const rows = page.locator('[data-testid="channel-records-row"]');
    expect(await rows.count()).toBeGreaterThan(0);
  });

  test("mobile failure type filters the record table", async ({ page }) => {
    await openChannel(page, "mobile");

    await expect(
      page.getByTestId("reporting-failure-types"),
    ).toHaveAttribute("data-available", "true");
    const failed = Number(
      await page
        .getByTestId("reporting-failure-type-airtime")
        .getAttribute("data-failed"),
    );
    expect(failed).toBeGreaterThan(0);

    await page.getByTestId("reporting-failure-select-airtime").click();
    const table = page.getByTestId("channel-records");
    await expect(table.getByLabel("Status", { exact: true })).toHaveValue(
      "failed",
    );
    await expect(
      table.getByLabel("Type / service", { exact: true }),
    ).toHaveValue("airtime");

    const rows = table.locator('[data-testid="channel-records-row"]');
    expect(await rows.count()).toBeGreaterThan(0);
  });

  test("non-Mobile channels do not receive Mobile service categories", async ({
    page,
  }) => {
    for (const channel of ["pos", "api", "ussd"]) {
      await openChannel(page, channel);
      await expect(
        page.getByTestId("reporting-failure-types"),
      ).toHaveAttribute("data-available", "false");
      await expect(
        page.getByTestId("reporting-failure-types"),
      ).toContainText("Categories are not confirmed");
      await expect(page.getByText("Airtime", { exact: true })).toHaveCount(0);
    }

    await openChannel(page, "teller");
    await expect(page.getByTestId("reporting-failure-types")).toHaveAttribute(
      "data-available",
      "true",
    );
    await expect(
      page.getByTestId("reporting-failure-type-deposits"),
    ).toBeVisible();
  });

  test("channel period comparison uses current and previous ranges", async ({
    page,
  }) => {
    await openChannel(page, "mobile");

    await expect(page.getByTestId("reporting-comparison")).toBeVisible();
    await expect(
      page.getByTestId("reporting-comparison-change-success"),
    ).toContainText("pp");

    const volume = page.getByTestId("reporting-comparison-volume");
    expect(Number(await volume.getAttribute("data-current"))).toBeGreaterThan(0);
    expect(Number(await volume.getAttribute("data-previous"))).toBeGreaterThan(0);

    await page.getByLabel("Date range").selectOption("last7");
    await page.getByRole("button", { name: "Apply", exact: true }).click();
    await expect(page.getByTestId("reporting-channel-detail")).toBeVisible();
    await expect(
      page.getByTestId("reporting-comparison-volume"),
    ).toBeVisible();
  });

  test("failure and teller widgets preserve drill-down context", async ({
    page,
  }) => {
    await openDashboard(page);

    await page.getByTestId("dashboard-channel-failures-pos").click();
    await expect(page).toHaveURL(
      /\/reports\/transactions\/channels\/pos\?from=.+status=failed/,
    );
    await expect(
      page.getByTestId("channel-records").getByLabel("Status", { exact: true }),
    ).toHaveValue("failed");

    await openDashboard(page);
    await page.getByTestId("dashboard-teller-deposits").click();
    await expect(page).toHaveURL(/\/reports\/teller-operations\?from=.+operation=deposits/);
    await expect(page.getByLabel("Operation", { exact: true })).toHaveValue(
      "deposits",
    );
  });

  test("dispute drill-down preserves status and channel filters", async ({
    page,
  }) => {
    await openDashboard(page);
    await page.getByTestId("dashboard-dispute-open").click();

    await expect(page).toHaveURL(/\/reports\/disputes\?from=.+status=open/);
    await expect(
      page.getByRole("heading", { name: "Disputes", exact: true }),
    ).toBeVisible();
    await expect(page.getByLabel("Status", { exact: true })).toHaveValue("open");

    const rows = page.locator('[data-testid="dispute-records-row"]');
    expect(await rows.count()).toBeGreaterThan(0);
    for (let index = 0; index < (await rows.count()); index += 1) {
      await expect(rows.nth(index)).toContainText("Open");
    }
  });

  test("customer, account and tier detail pages keep entities distinct", async ({
    page,
  }) => {
    await openCategory(page, "customers");
    await expect(page.getByTestId("category-customer-registered")).toBeVisible();
    await expect(page.getByTestId("category-customer-onboarding")).toBeVisible();
    await expect(page.getByTestId("category-customer-new")).toBeVisible();
    await expect(page.getByTestId("category-customer-state-pie")).toBeVisible();
    await expect(
      page.getByTestId("category-customer-state-registered"),
    ).toContainText("%");
    await expect(
      page.getByTestId("category-customer-state-onboarding"),
    ).toContainText("%");
    await expect(page.getByTestId("customer-records")).toBeVisible();

    await openCategory(page, "tier-upgrades");
    await expect(page.getByTestId("category-tier-total")).toBeVisible();
    await expect(page.getByTestId("category-tier-approved")).toBeVisible();
    await expect(page.getByTestId("tier-records")).toBeVisible();

    await openCategory(page, "accounts");
    await expect(page.getByTestId("category-account-total")).toBeVisible();
    await expect(page.getByTestId("category-account-active")).toBeVisible();
    await expect(page.getByTestId("category-account-inactive")).toBeVisible();
    await expect(page.getByTestId("category-account-created")).toHaveCount(0);
    await expect(page.getByTestId("account-category-virtual")).toBeVisible();
    await expect(page.getByTestId("account-category-savings")).toBeVisible();
    await expect(page.getByTestId("account-category-other")).toBeVisible();
    await expect(page.getByTestId("account-records")).toBeVisible();
    await expect(page.getByText(/customers may hold several/i)).toHaveCount(0);
  });

  test("accounts report reconciles six categories, status and drill-down", async ({
    page,
  }) => {
    await openCategory(page, "accounts");

    const total = Number(
      await page
        .getByTestId("category-account-total")
        .getAttribute("data-value"),
    );
    const active = Number(
      await page
        .getByTestId("category-account-active")
        .getAttribute("data-value"),
    );
    const inactive = Number(
      await page
        .getByTestId("category-account-inactive")
        .getAttribute("data-value"),
    );
    expect(total).toBeGreaterThan(0);
    expect(active + inactive).toBe(total);

    const categories = [
      "virtual",
      "savings",
      "current",
      "corporate-current",
      "pos-static",
      "other",
    ];
    const labels = [
      "Virtual Accounts",
      "Savings Accounts",
      "Current Accounts",
      "Corporate Current Accounts",
      "POS Static Accounts",
      "Other Accounts",
    ];

    let categoryTotal = 0;
    for (const [index, category] of categories.entries()) {
      const card = page.getByTestId(`account-category-${category}`);
      await expect(card).toBeVisible();
      await expect(card).toContainText(labels[index]);

      const value = Number(await card.getAttribute("data-value"));
      const categoryActive = Number(await card.getAttribute("data-active"));
      const categoryInactive = Number(
        await card.getAttribute("data-inactive"),
      );
      const share = Number(await card.getAttribute("data-share"));

      expect(value).toBeGreaterThan(0);
      expect(categoryActive + categoryInactive).toBe(value);
      expect(share).toBeGreaterThan(0);
      categoryTotal += value;

      await expect(
        page.getByTestId(`account-category-chart-bar-${category}-accounts`),
      ).toBeVisible();
    }
    expect(categoryTotal).toBe(total);
    expect(
      await page
        .locator('[data-testid^="account-category-chart-bar-"]')
        .count(),
    ).toBe(6);

    await page
      .getByTestId("account-category-chart-bar-virtual-accounts")
      .hover({ position: { x: 5, y: 5 } });
    const tooltip = page.getByRole("tooltip");
    await expect(tooltip).toContainText("Virtual");
    await expect(tooltip).toContainText("active");
    await expect(tooltip).toContainText("inactive");

    await expect(
      page.getByTestId("account-status-visual-active"),
    ).toBeVisible();
    await expect(
      page.getByTestId("account-status-visual-inactive"),
    ).toBeVisible();
    await expect(
      page.getByTestId("account-status-visual-pie-segment-active"),
    ).toBeVisible();

    await page.getByTestId("account-category-savings").click();
    await expect(page).toHaveURL(
      /\/reports\/accounts\/savings\?from=.+&to=.+/,
    );
    await expect(
      page.getByRole("heading", { name: "Savings Accounts", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByTestId("account-category-detail-total"),
    ).toBeVisible();
    await expect(page.getByTestId("account-category-records")).toBeVisible();

    await page
      .getByRole("link", { name: /Back to Platform Overview/ })
      .click();
    await expect(page).toHaveURL(/\/reports\?from=/);
    await expect(page.getByTestId("reporting-dashboard")).toBeVisible();
  });

  test("accounts date filter keeps category and status totals reconciled", async ({
    page,
  }) => {
    await openCategory(page, "accounts");

    const before = Number(
      await page
        .getByTestId("category-account-total")
        .getAttribute("data-value"),
    );
    expect(before).toBeGreaterThan(0);

    await page.getByLabel("Date range").selectOption("last7");
    await page.getByRole("button", { name: "Apply", exact: true }).click();

    await expect
      .poll(async () =>
        Number(
          await page
            .getByTestId("category-account-total")
            .getAttribute("data-value"),
        ),
      )
      .toBeLessThan(before);

    const total = Number(
      await page
        .getByTestId("category-account-total")
        .getAttribute("data-value"),
    );
    const active = Number(
      await page
        .getByTestId("category-account-active")
        .getAttribute("data-value"),
    );
    const inactive = Number(
      await page
        .getByTestId("category-account-inactive")
        .getAttribute("data-value"),
    );
    expect(total).toBeGreaterThan(0);
    expect(active + inactive).toBe(total);

    let categoryTotal = 0;
    for (const category of [
      "virtual",
      "savings",
      "current",
      "corporate-current",
      "pos-static",
      "other",
    ]) {
      categoryTotal += Number(
        await page
          .getByTestId(`account-category-${category}`)
          .getAttribute("data-value"),
      );
    }
    expect(categoryTotal).toBe(total);
  });

  test("commission reporting ranks accounts by commission only", async ({
    page,
  }) => {
    await openCategory(page, "accounts");

    const totalCommission = Number(
      await page.getByTestId("commission-total").getAttribute("data-value"),
    );
    expect(totalCommission).toBeGreaterThan(0);
    expect(
      Number(
        await page
          .getByTestId("commission-accounts")
          .getAttribute("data-value"),
      ),
    ).toBeGreaterThan(0);
    expect(
      Number(
        await page
          .getByTestId("commission-transactions")
          .getAttribute("data-value"),
      ),
    ).toBeGreaterThan(0);

    await expect(
      page.getByTestId("commission-category-chart-card"),
    ).toBeVisible();
    const categoryBars = page.locator(
      '[data-testid^="commission-category-chart-bar-"]',
    );
    expect(await categoryBars.count()).toBe(6);
    await categoryBars.first().hover();
    await expect(page.getByRole("tooltip")).toContainText("Commission");

    for (const category of [
      "virtual",
      "savings",
      "current",
      "corporate-current",
      "pos-static",
      "other",
    ]) {
      await expect(
        page.getByTestId(`commission-contribution-${category}`),
      ).toBeVisible();
    }

    await expect(page.getByTestId("commission-trend-card")).toBeVisible();
    expect(
      await page
        .locator('[data-testid^="commission-trend-chart-bar-"]')
        .count(),
    ).toBeGreaterThan(0);

    await expect(page.getByTestId("commission-top-accounts")).toBeVisible();
    await expect(page.getByTestId("commission-lowest-accounts")).toBeVisible();

    const topValues = await page
      .locator('[data-testid="commission-top-accounts-row"]')
      .evaluateAll((rows) =>
        rows.map((row) => Number(row.getAttribute("data-commission"))),
      );
    expect(topValues.length).toBeGreaterThan(0);
    expect(topValues).toEqual([...topValues].sort((a, b) => b - a));

    const lowestValues = await page
      .locator('[data-testid="commission-lowest-accounts-row"]')
      .evaluateAll((rows) =>
        rows.map((row) => Number(row.getAttribute("data-commission"))),
      );
    expect(lowestValues.length).toBeGreaterThan(0);
    expect(lowestValues).toEqual([...lowestValues].sort((a, b) => a - b));

    await page
      .getByLabel("Account category", { exact: true })
      .selectOption("savings");
    const filteredRows = page.locator(
      '[data-testid="commission-top-accounts-row"], [data-testid="commission-lowest-accounts-row"]',
    );
    expect(await filteredRows.count()).toBeGreaterThan(0);
    for (let index = 0; index < (await filteredRows.count()); index += 1) {
      await expect(filteredRows.nth(index)).toHaveAttribute(
        "data-category",
        "savings",
      );
    }

    await page.getByLabel("Date range").selectOption("last7");
    await page.getByRole("button", { name: "Apply", exact: true }).click();
    await expect
      .poll(async () =>
        Number(
          await page
            .getByTestId("commission-total")
            .getAttribute("data-value"),
        ),
      )
      .toBeLessThan(totalCommission);
  });

  test("commission rankings hide when account-level commission is unavailable", async ({
    page,
  }) => {
    await openCategory(page, "accounts");

    await page.getByLabel("From date").fill("2020-01-01");
    await page.getByLabel("To date").fill("2020-01-31");
    await page.getByRole("button", { name: "Apply", exact: true }).click();

    await expect(
      page.getByTestId("commission-rankings-unavailable"),
    ).toBeVisible();
    await expect(page.getByTestId("commission-top-accounts")).toHaveCount(0);
    await expect(page.getByTestId("commission-lowest-accounts")).toHaveCount(0);
    expect(
      Number(
        await page.getByTestId("commission-total").getAttribute("data-value"),
      ),
    ).toBe(0);
  });

  test("dedicated commission report separates all-time and period commission", async ({
    page,
  }) => {
    await openCommissionReport(page);

    const allTime = Number(
      await page.getByTestId("commission-report-total").getAttribute("data-value"),
    );
    const periodBefore = Number(
      await page
        .getByTestId("commission-report-period")
        .getAttribute("data-value"),
    );
    expect(allTime).toBeGreaterThan(0);
    expect(periodBefore).toBeGreaterThan(0);
    expect(allTime).toBeGreaterThanOrEqual(periodBefore);

    await expect(
      page.getByTestId("commission-report-highest-category"),
    ).toContainText("Accounts");
    await expect(page.getByTestId("commission-report-change")).toContainText(
      "%",
    );
    await expect(
      page.getByTestId("commission-report-trend-change"),
    ).toBeVisible();

    const categoryBars = page.locator(
      '[data-testid^="commission-report-category-chart-bar-"]',
    );
    expect(await categoryBars.count()).toBe(6);
    await categoryBars.first().hover();
    await expect(page.getByRole("tooltip")).toContainText("Commission");

    for (const category of [
      "virtual",
      "savings",
      "current",
      "corporate-current",
      "pos-static",
      "other",
    ]) {
      await expect(
        page.getByTestId(`commission-report-contribution-${category}`),
      ).toBeVisible();
    }

    const trendBars = page.locator(
      '[data-testid^="commission-report-trend-chart-bar-"]',
    );
    expect(await trendBars.count()).toBeGreaterThan(0);
    await trendBars.first().hover();
    await expect(page.getByRole("tooltip")).toContainText("Commission");

    await expect(
      page.getByTestId("commission-report-channel-mobile"),
    ).toBeVisible();
    await expect(
      page.getByTestId("commission-report-channel-pos"),
    ).toHaveCount(0);

    await expect(page.getByTestId("commission-records")).toBeVisible();
    const recordRows = page.locator('[data-testid="commission-records-row"]');
    expect(await recordRows.count()).toBeGreaterThan(0);
    await expect(page.getByTestId("commission-records")).toContainText(
      "Transaction reference",
    );
    await expect(page.getByTestId("commission-records")).toContainText(
      "Account category",
    );
    await expect(page.getByTestId("commission-records")).toContainText(
      "Commission",
    );

    await page
      .getByLabel("Account category", { exact: true })
      .selectOption("savings");
    const filteredRows = page.locator('[data-testid="commission-records-row"]');
    expect(await filteredRows.count()).toBeGreaterThan(0);
    for (let index = 0; index < (await filteredRows.count()); index += 1) {
      await expect(filteredRows.nth(index)).toContainText("Savings Accounts");
    }

    await page.getByLabel("Date range").selectOption("last7");
    await page.getByRole("button", { name: "Apply", exact: true }).click();
    await expect
      .poll(async () =>
        Number(
          await page
            .getByTestId("commission-report-period")
            .getAttribute("data-value"),
        ),
      )
      .toBeLessThan(periodBefore);
    expect(
      Number(
        await page
          .getByTestId("commission-report-total")
          .getAttribute("data-value"),
      ),
    ).toBe(allTime);
  });

  test("commission report handles an empty period honestly", async ({ page }) => {
    await openCommissionReport(page);
    const allTime = Number(
      await page.getByTestId("commission-report-total").getAttribute("data-value"),
    );

    await page.getByLabel("From date").fill("2020-01-01");
    await page.getByLabel("To date").fill("2020-01-31");
    await page.getByRole("button", { name: "Apply", exact: true }).click();

    await expect(
      page.getByTestId("commission-report-period"),
    ).toHaveAttribute("data-value", "0");
    expect(
      Number(
        await page
          .getByTestId("commission-report-total")
          .getAttribute("data-value"),
      ),
    ).toBe(allTime);
    await expect(
      page.getByTestId("commission-report-category-chart-card"),
    ).toContainText("No commission was recorded in this period.");
    await expect(page.getByTestId("commission-report-channels")).toContainText(
      "No channel-level commission attribution in this period.",
    );
    await expect(
      page.locator('[data-testid="commission-records-row"]'),
    ).toHaveCount(0);
  });

  test("account category detail separates current inventory from period activity", async ({
    page,
  }) => {
    await openWorkspace(page, "/reports/accounts/savings");
    await expect(
      page.getByTestId("account-category-report-savings"),
    ).toBeVisible({ timeout: 10000 });

    const inventoryBefore = Number(
      await page
        .getByTestId("account-category-detail-total")
        .getAttribute("data-value"),
    );
    expect(inventoryBefore).toBeGreaterThan(0);
    expect(
      Number(
        await page
          .getByTestId("account-category-detail-active")
          .getAttribute("data-value"),
      ) +
        Number(
          await page
            .getByTestId("account-category-detail-inactive")
            .getAttribute("data-value"),
        ),
    ).toBe(inventoryBefore);

    const activityBefore = Number(
      await page
        .getByTestId("account-category-activity-total")
        .getAttribute("data-value"),
    );
    expect(activityBefore).toBeGreaterThan(0);
    await expect(
      page.getByTestId("account-category-activity-volume"),
    ).toBeVisible();
    await expect(
      page.getByTestId("account-category-activity-accounts"),
    ).toBeVisible();
    await expect(
      page.getByTestId("account-category-activity-chart-card"),
    ).toBeVisible();
    await expect(
      page.getByTestId("account-category-activity-types"),
    ).toBeVisible();
    await expect(
      page.getByTestId("account-category-records"),
    ).toBeVisible();

    const typeRows = page.locator(
      '[data-testid^="account-category-activity-type-"]',
    );
    expect(await typeRows.count()).toBeGreaterThan(0);

    const activityBars = page.locator(
      '[data-testid^="account-category-activity-chart-bar-"]',
    );
    expect(await activityBars.count()).toBeGreaterThan(0);
    await activityBars.first().hover();
    await expect(page.getByRole("tooltip")).toContainText("Transactions");
    await expect(page.getByRole("tooltip")).toContainText("Value:");

    await page.getByLabel("Date range").selectOption("last7");
    await page.getByRole("button", { name: "Apply", exact: true }).click();

    await expect
      .poll(async () =>
        Number(
          await page
            .getByTestId("account-category-activity-total")
            .getAttribute("data-value"),
        ),
      )
      .toBeLessThan(activityBefore);

    expect(
      Number(
        await page
          .getByTestId("account-category-detail-total")
          .getAttribute("data-value"),
      ),
    ).toBe(inventoryBefore);

    await page
      .getByRole("link", { name: /Back to Platform Overview/ })
      .click();
    await expect(page).toHaveURL(/\/reports\?from=/);
    await expect(page.getByTestId("reporting-dashboard")).toBeVisible();
  });

  test("all six account category reports render inventory and activity", async ({
    page,
  }) => {
    for (const category of [
      "virtual",
      "savings",
      "current",
      "corporate-current",
      "pos-static",
      "other",
    ]) {
      await openWorkspace(page, `/reports/accounts/${category}`);
      await expect(
        page.getByTestId(`account-category-report-${category}`),
      ).toBeVisible({ timeout: 10000 });
      await expect(
        page.getByTestId("account-category-detail-total"),
      ).toBeVisible();
      await expect(
        page.getByTestId("account-category-activity-total"),
      ).toBeVisible();
      await expect(
        page.getByTestId("account-category-activity-chart-card"),
      ).toBeVisible();
      await expect(
        page.getByTestId("account-category-activity-types"),
      ).toBeVisible();
      await expect(
        page.getByTestId("account-category-status-pie"),
      ).toBeVisible();
      await expect(
        page.getByTestId("account-category-records"),
      ).toBeVisible();
      await expect(
        page.getByRole("link", { name: /Back to Platform Overview/ }),
      ).toBeVisible();
    }
  });

  test("mobile app versions overview reconciles, filters and opens profiles", async ({
    page,
  }) => {
    await openMobileAppVersions(page);

    const total = Number(
      await page
        .getByTestId("mobile-app-total-users")
        .getAttribute("data-value"),
    );
    const latest = Number(
      await page
        .getByTestId("mobile-app-latest-users")
        .getAttribute("data-value"),
    );
    const outdated = Number(
      await page
        .getByTestId("mobile-app-outdated-users")
        .getAttribute("data-value"),
    );
    const adoption = Number(
      await page.getByTestId("mobile-app-adoption").getAttribute("data-value"),
    );
    expect(total).toBeGreaterThan(0);
    expect(latest).toBeGreaterThan(0);
    expect(latest + outdated).toBeLessThanOrEqual(total);
    expect(adoption).toBeCloseTo((latest / total) * 100, 1);

    await expect(page.getByTestId("mobile-app-release-android")).toContainText(
      "2.4.0",
    );
    await expect(page.getByTestId("mobile-app-release-ios")).toContainText(
      "2.4.1",
    );

    await page.getByLabel("Version status", { exact: true }).selectOption(
      "outdated",
    );
    await expect(page.getByTestId("mobile-app-total-users")).toHaveAttribute(
      "data-value",
      String(outdated),
    );
    await expect(page.getByTestId("mobile-app-latest-users")).toHaveAttribute(
      "data-value",
      "0",
    );
    await expect(page.getByTestId("mobile-app-adoption")).toHaveAttribute(
      "data-value",
      "0.00",
    );
    await page.getByRole("button", { name: "Reset filters" }).click();
    await expect(page.getByTestId("mobile-app-total-users")).toHaveAttribute(
      "data-value",
      String(total),
    );

    const androidLatestBar = page.getByTestId(
      "mobile-app-version-chart-bar-android:2.4.0-users",
    );
    await expect(androidLatestBar).toBeVisible();
    await androidLatestBar.hover();
    await expect(page.getByRole("tooltip")).toContainText("users");
    await expect(page.getByRole("tooltip")).toContainText("%");
    await expect(page.getByRole("tooltip")).toContainText("Latest");

    const platformPie = page.getByTestId("mobile-app-platform-chart-pie");
    await expect(platformPie).toBeVisible();
    await expect(
      page.getByTestId("mobile-app-platform-chart-android"),
    ).toContainText("%");
    await expect(
      page.getByTestId("mobile-app-platform-chart-ios"),
    ).toContainText("%");
    await platformPie.hover({ position: { x: 90, y: 40 } });
    await expect(page.getByRole("tooltip")).toContainText("users");
    await expect(page.getByRole("tooltip")).toContainText("%");

    const trendBars = page.locator(
      '[data-testid^="mobile-app-adoption-trend-bar-"]',
    );
    expect(await trendBars.count()).toBeGreaterThan(0);
    const trendIndex = await trendBars.evaluateAll((bars) =>
      bars.findIndex((bar) => Number(bar.getAttribute("data-value")) > 0),
    );
    expect(trendIndex).toBeGreaterThanOrEqual(0);
    await trendBars.nth(trendIndex).hover();
    await expect(page.getByRole("tooltip")).toContainText("adoption");

    const rows = page.locator('[data-testid="mobile-app-customer-row"]');
    expect(await rows.count()).toBeGreaterThan(0);
    await expect(rows.first()).toContainText("•••");

    await androidLatestBar.click();
    await expect(page.getByLabel("Platform", { exact: true })).toHaveValue(
      "android",
    );
    await expect(page.getByLabel("App version", { exact: true })).toHaveValue(
      "2.4.0",
    );
    await expect(page.getByTestId("mobile-app-selected-version")).toContainText(
      "not available",
    );
    await expect(
      page.getByTestId("mobile-app-selected-version-adoption"),
    ).toContainText("%");

    const filteredRows = page.locator(
      '[data-testid="mobile-app-customer-row"]',
    );
    expect(await filteredRows.count()).toBeGreaterThan(0);
    for (let index = 0; index < (await filteredRows.count()); index += 1) {
      await expect(filteredRows.nth(index)).toHaveAttribute(
        "data-platform",
        "android",
      );
      await expect(filteredRows.nth(index)).toHaveAttribute(
        "data-version",
        "2.4.0",
      );
    }

    const customerId = await filteredRows
      .first()
      .getAttribute("data-customer-id");
    expect(customerId).toBeTruthy();
    await page.getByLabel("Search customers").fill(customerId!);
    await expect(
      page.locator('[data-testid="mobile-app-customer-row"]'),
    ).toHaveCount(1);

    await page
      .locator('[data-testid="mobile-app-customer-row"]')
      .first()
      .click();
    await expect(page).toHaveURL(/\/customers\/cus_\d+/);
    await expect(page.getByTestId("customer-profile")).toBeVisible();
    await expect(page.getByTestId("customer-mobile-app-info")).toContainText(
      "Mobile App & Device Information",
    );
    await expect(page.getByTestId("customer-mobile-app-info")).toContainText(
      "App version",
    );
    await expect(page.getByTestId("customer-mobile-app-info")).toContainText(
      "2.4.0",
    );

    await page
      .getByRole("link", { name: /Back to Mobile App Versions/ })
      .click();
    await expect(page).toHaveURL(/\/reports\/mobile-app-versions/);

    await page.getByLabel("Date range").selectOption("last7");
    await page.getByRole("button", { name: "Apply", exact: true }).click();
    await expect
      .poll(async () =>
        Number(
          await page
            .getByTestId("mobile-app-total-users")
            .getAttribute("data-value"),
        ),
      )
      .toBeLessThan(total);
  });

  test("unknown mobile app versions are shown without inferred values", async ({
    page,
  }) => {
    await openMobileAppVersions(page);

    await page.getByLabel("App version", { exact: true }).selectOption(
      "unknown",
    );
    await expect(page.getByTestId("mobile-app-selected-version")).toContainText(
      "Unknown",
    );
    const rows = page.locator('[data-testid="mobile-app-customer-row"]');
    expect(await rows.count()).toBeGreaterThan(0);
    for (let index = 0; index < (await rows.count()); index += 1) {
      await expect(rows.nth(index)).toHaveAttribute("data-version", "unknown");
      await expect(rows.nth(index)).toHaveAttribute("data-status", "unknown");
    }

    await rows.first().click();
    await expect(page.getByTestId("customer-profile")).toBeVisible();
    await expect(page.getByTestId("customer-mobile-app-info")).toContainText(
      "App version",
    );
    await expect(page.getByTestId("customer-mobile-app-info")).toContainText(
      "Unavailable",
    );
    await expect(page.getByTestId("customer-mobile-app-info")).toContainText(
      "Unknown",
    );
  });

  test("products are a current snapshot with configuration fields", async ({
    page,
  }) => {
    await openCategory(page, "products");

    await expect(page.getByTestId("reporting-date-filter")).toHaveCount(0);
    await expect(page.getByTestId("category-product-total")).toBeVisible();
    await expect(page.getByTestId("product-records")).toBeVisible();
    await expect(page.getByText("Stamp duty", { exact: true })).toBeVisible();
    await expect(page.getByText("CAMF", { exact: true })).toBeVisible();
    await expect(page.getByText("Accounting code", { exact: true })).toBeVisible();

    await page.getByLabel("Type").selectOption("savings");
    const rows = page.locator('[data-testid="product-records-row"]');
    for (let index = 0; index < (await rows.count()); index += 1) {
      await expect(rows.nth(index)).toContainText("Savings");
    }
  });

  test("teller operations is a breakdown, not a sixth channel", async ({
    page,
  }) => {
    await openCategory(page, "teller-operations");

    await expect(page.getByTestId("category-teller-deposits")).toBeVisible();
    await expect(page.getByTestId("category-teller-withdrawals")).toBeVisible();
    await expect(page.getByTestId("category-teller-transfers")).toBeVisible();
    await expect(page.getByTestId("category-teller-cheques")).toBeVisible();
    await expect(
      page.getByText(/not a sixth transaction channel/i),
    ).toBeVisible();
    await expect(page.getByTestId("teller-records")).toBeVisible();

    await page.getByRole("link", { name: /Open Teller Transactions/ }).click();
    await expect(page).toHaveURL(/\/reports\/transactions\/channels\/teller/);
    await expect(
      page.getByRole("heading", { name: "Teller Transactions" }),
    ).toBeVisible();
  });
});

test.describe("Reporting responsive and theme behaviour", () => {
  test("dashboard and channel detail render in dark theme", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await openDashboard(page);
    await setThemeFromAccountMenu(page, "Dark");
    await expect(page.locator("html")).toHaveClass(/dark/);
    await expect(page.getByTestId("dashboard-channel-mobile")).toBeVisible();
    await expect(page.getByTestId("dashboard-dispute-total")).toBeVisible();

    await openChannel(page, "mobile");
    await expect(page.getByTestId("reporting-failure-analysis")).toBeVisible();

    await openCategory(page, "accounts");
    await expect(
      page.getByTestId("account-category-chart-card"),
    ).toBeVisible();
    await expect(page.getByTestId("account-status-visual")).toBeVisible();
  });

  test("accounts report stays inside a 320px viewport", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await openCategory(page, "accounts");

    const hasOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(hasOverflow).toBe(false);
    await expect(page.getByTestId("category-account-total")).toBeVisible();
    await expect(
      page.getByTestId("account-category-chart-card"),
    ).toBeVisible();
    await expect(
      page.getByTestId("commission-category-chart-card"),
    ).toBeVisible();
    await expect(page.getByTestId("commission-top-accounts")).toBeVisible();
  });

  test("account category detail stays inside a 320px viewport", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await openWorkspace(page, "/reports/accounts/savings");
    await expect(
      page.getByTestId("account-category-report-savings"),
    ).toBeVisible({ timeout: 10000 });

    const hasOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(hasOverflow).toBe(false);
    await expect(
      page.getByTestId("account-category-activity-chart-card"),
    ).toBeVisible();
    await expect(
      page.getByTestId("account-category-activity-types"),
    ).toBeVisible();
  });

  test("commission report stays inside a 320px viewport", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await openCommissionReport(page);

    const hasOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(hasOverflow).toBe(false);
    await expect(
      page.getByTestId("commission-report-category-chart-card"),
    ).toBeVisible();
    await expect(page.getByTestId("commission-report-trend-card")).toBeVisible();
    await expect(page.getByTestId("commission-records")).toBeVisible();
  });

  test("mobile app versions report stays inside a 320px viewport", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await openMobileAppVersions(page);

    const hasOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(hasOverflow).toBe(false);
    await expect(
      page.getByTestId("mobile-app-version-chart-card"),
    ).toBeVisible();
    await expect(page.getByTestId("mobile-app-platform-chart")).toBeVisible();
    await expect(
      page.getByTestId("mobile-app-adoption-trend-card"),
    ).toBeVisible();
    await expect(page.getByTestId("mobile-app-customer-table")).toBeVisible();
  });

  test("dashboard stays inside a 320px viewport", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await openDashboard(page);

    const hasOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(hasOverflow).toBe(false);
    await expect(page.getByLabel("Date range")).toBeVisible();
  });
});
