import { expect, test, type Page } from "@playwright/test";

import { openWorkspace } from "./helpers";

const PROVIDER_INVENTORY: Array<{ name: string; category: string }> = [
  { name: "BUYPOWER", category: "Unclassified" },
  { name: "INTERSWITCH — 1", category: "Unclassified" },
  { name: "MONNIFY", category: "Disbursements" },
  { name: "NIBSS-FBN", category: "Bank Transfer" },
  { name: "NINEPSB", category: "Bank Transfer" },
  { name: "NIBSSEASYPAY", category: "Unclassified" },
  { name: "OPAY", category: "Unclassified" },
  { name: "REMITA", category: "Bank Transfer" },
  { name: "THERMOLINKS — 1", category: "Unclassified" },
  { name: "VTPASS", category: "Unclassified" },
  { name: "ZENITH", category: "Bank Transfer" },
  { name: "BLEEPRS", category: "SMS" },
  { name: "DOJAH", category: "Unclassified" },
  { name: "FIRSTCENTRAL", category: "Unclassified" },
  { name: "HUGGINGFACE", category: "OCR / Document Processing" },
  { name: "HYDROGEN", category: "Bank Transfer" },
  { name: "ICELL", category: "SMS" },
  { name: "INTERSWITCH — 2", category: "Unclassified" },
  { name: "IRECHARGE", category: "VAS" },
  { name: "MKEL", category: "Unclassified" },
  { name: "MOCKIDENTITY", category: "Identity Verification" },
  { name: "NIBSS_UBA", category: "Bank Transfer" },
  { name: "NIBSSNPS", category: "Bank Transfer" },
  { name: "NIP-FCMB", category: "Bank Transfer" },
  { name: "PADDLEOCR", category: "OCR / Document Processing" },
  { name: "PAYAZA", category: "Card Collection" },
  { name: "PREMBLY", category: "Unclassified" },
  { name: "THERMOLINKS — 2", category: "SMS" },
  { name: "TRANSFERBRIDGE", category: "Bank Transfer" },
  { name: "VFD", category: "Bank Transfer" },
  { name: "YOUVERIFY", category: "Facial Verification" },
];

async function openProviderPerformance(page: Page) {
  await openWorkspace(page, "/reports/provider-performance");
  await expect(page.getByTestId("provider-performance")).toBeVisible({
    timeout: 10000,
  });
  await expect(page.getByTestId("provider-summary")).toBeVisible();
}

async function readNumber(
  page: Page,
  testId: string,
  attribute = "data-value",
) {
  const value = await page.getByTestId(testId).getAttribute(attribute);
  return Number(value ?? "0");
}

async function healthCounts(page: Page) {
  const counts = {
    healthy: await readNumber(page, "provider-health-count-healthy"),
    degraded: await readNumber(page, "provider-health-count-degraded"),
    unavailable: await readNumber(page, "provider-health-count-unavailable"),
    noData: await readNumber(page, "provider-health-count-no-data"),
  };
  return counts;
}

test.describe("Provider Performance dashboard", () => {
  test("appears under Reports and represents all 31 provider configurations", async ({
    page,
  }) => {
    await openWorkspace(page, "/reports");
    const primaryNav = page.getByRole("navigation", { name: "Primary" });
    const reportsButton = primaryNav.getByRole("button", { name: "Reports" });
    if ((await reportsButton.getAttribute("aria-expanded")) !== "true") {
      await reportsButton.click();
    }
    const providerLink = primaryNav.getByRole("link", {
      name: "Provider Performance",
    });
    await expect(providerLink).toBeVisible();
    await providerLink.click();
    await expect(page).toHaveURL(/\/reports\/provider-performance$/);
    await expect(
      page.getByRole("heading", { name: "Provider Performance", exact: true }),
    ).toBeVisible();
    await expect(page.getByTestId("provider-summary")).toBeVisible();
    await expect(
      page.getByTestId("reports-tab-provider-performance"),
    ).toHaveAttribute("data-active", "true");
    await expect(providerLink).toHaveAttribute("aria-current", "page");
    await expect(primaryNav.getByRole("link", { name: "Platform Overview" })).toBeVisible();

    await expect(page.getByTestId("provider-table-count")).toHaveText(
      "31 providers",
    );
    await expect(
      page.getByTestId("provider-health-breakdown").locator("tbody tr"),
    ).toHaveCount(31);
    const counts = await healthCounts(page);
    expect(
      counts.healthy +
        counts.degraded +
        counts.unavailable +
        counts.noData,
    ).toBe(31);

    // Duplicate provider configurations remain separate, with independent categories.
    const search = page.getByTestId("provider-search");
    const rows = page.locator('[data-testid^="provider-row-"]');
    await search.fill("INTERSWITCH");
    await expect(rows).toHaveCount(2);
    await expect(page.getByTestId("provider-table-count")).toHaveText(
      "2 providers",
    );
    await expect(page.getByTestId("provider-row-interswitch-1")).toContainText(
      "INTERSWITCH — 1",
    );
    await expect(page.getByTestId("provider-row-interswitch-2")).toContainText(
      "INTERSWITCH — 2",
    );
    await expect(page.getByTestId("provider-row-interswitch-1")).toContainText(
      "Unclassified",
    );
    await expect(page.getByTestId("provider-row-interswitch-2")).toContainText(
      "Unclassified",
    );

    await search.fill("THERMOLINKS");
    await expect(rows).toHaveCount(2);
    await expect(
      page.getByTestId("provider-row-thermolinks-1"),
    ).toContainText("THERMOLINKS — 1");
    await expect(
      page.getByTestId("provider-row-thermolinks-1"),
    ).toContainText("Unclassified");
    await expect(
      page.getByTestId("provider-row-thermolinks-2"),
    ).toContainText("THERMOLINKS — 2");
    await expect(
      page.getByTestId("provider-row-thermolinks-2"),
    ).toContainText("SMS");

    // Every supplied provider is represented with its initial classification.
    for (const provider of PROVIDER_INVENTORY) {
      await search.fill(provider.name);
      await expect(rows).toHaveCount(1);
      await expect(rows.first()).toHaveAttribute(
        "data-provider-name",
        provider.name,
      );
      await expect(rows.first()).toContainText(provider.category);
    }
  });

  test("reconciles KPI cards with the provider table and updates the whole dashboard with filters", async ({
    page,
  }) => {
    await openProviderPerformance(page);

    const total24 = await readNumber(page, "provider-kpi-total-requests");
    const failed24 = await readNumber(page, "provider-kpi-failed-requests");
    const successRate24 = await page
      .getByTestId("provider-kpi-success-rate")
      .getAttribute("data-value");
    expect(total24).toBeGreaterThan(0);
    expect(failed24).toBeGreaterThan(0);
    expect(Number(successRate24)).toBeGreaterThan(0);
    const baselineCounts = await healthCounts(page);
    expect(baselineCounts.healthy).toBeGreaterThan(0);
    expect(baselineCounts.degraded).toBeGreaterThan(0);
    expect(baselineCounts.unavailable).toBe(2);
    expect(baselineCounts.noData).toBe(5);

    // No Data and Unavailable remain distinct.
    const statusFilter = page.getByTestId("provider-status-filter");
    await statusFilter.selectOption("no-data");
    await expect(page.getByTestId("provider-table-count")).toHaveText(
      "5 providers",
    );
    let rows = page.locator('[data-testid^="provider-row-"]');
    await expect(rows).toHaveCount(5);
    for (let index = 0; index < 5; index += 1) {
      await expect(rows.nth(index)).toHaveAttribute(
        "data-health-status",
        "no-data",
      );
    }
    await expect(page.getByTestId("provider-kpi-active")).toHaveAttribute(
      "data-value",
      "0",
    );
    await expect(
      page.getByTestId("provider-kpi-total-requests"),
    ).toHaveAttribute("data-value", "0");
    await expect(
      page.getByTestId("provider-kpi-success-rate"),
    ).toContainText("—");
    await expect(rows.first()).toContainText("—");

    await statusFilter.selectOption("unavailable");
    await expect(page.getByTestId("provider-table-count")).toHaveText(
      "2 providers",
    );
    rows = page.locator('[data-testid^="provider-row-"]');
    await expect(rows).toHaveCount(2);
    await expect(page.getByTestId("provider-row-opay")).toBeVisible();
    await expect(
      page.getByTestId("provider-row-thermolinks-2"),
    ).toBeVisible();
    for (let index = 0; index < 2; index += 1) {
      await expect(rows.nth(index)).toHaveAttribute(
        "data-health-status",
        "unavailable",
      );
    }
    await expect(
      page.getByTestId("provider-health-count-unavailable"),
    ).toHaveAttribute("data-value", "2");

    await statusFilter.selectOption("healthy");
    const healthyTotal = (await healthCounts(page)).healthy;
    await expect(page.getByTestId("provider-table-count")).toHaveText(
      `${healthyTotal} providers`,
    );

    await page.getByTestId("provider-clear-filters").click();
    await expect(page.getByTestId("provider-table-count")).toHaveText(
      "31 providers",
    );

    // Search narrows every KPI, chart, health breakdown and failure row.
    await page.getByTestId("provider-search").fill("NIBSS-FBN");
    await expect(page.getByTestId("provider-table-count")).toHaveText(
      "1 provider",
    );
    rows = page.locator('[data-testid^="provider-row-"]');
    await expect(rows).toHaveCount(1);
    const row = rows.first();
    await expect(row).toHaveAttribute("data-provider-name", "NIBSS-FBN");
    const rowTotal = Number(await row.getAttribute("data-total-requests"));
    const rowFailed = Number(await row.getAttribute("data-failed"));
    const rowSuccess = Number(await row.getAttribute("data-success-rate"));
    await expect(
      page.getByTestId("provider-kpi-total-requests"),
    ).toHaveAttribute("data-value", String(rowTotal));
    await expect(
      page.getByTestId("provider-kpi-failed-requests"),
    ).toHaveAttribute("data-value", String(rowFailed));
    await expect(
      page.getByTestId("provider-kpi-success-rate"),
    ).toHaveAttribute("data-value", rowSuccess.toFixed(4));
    await expect(page.getByTestId("provider-kpi-active")).toHaveAttribute(
      "data-value",
      "1",
    );
    const filteredCounts = await healthCounts(page);
    expect(
      filteredCounts.healthy +
        filteredCounts.degraded +
        filteredCounts.unavailable +
        filteredCounts.noData,
    ).toBe(1);
    await expect(
      page.getByTestId("provider-health-breakdown").locator("tbody tr"),
    ).toHaveCount(1);
    await expect(
      page.getByTestId("provider-health-breakdown"),
    ).toContainText("NIBSS-FBN");

    // Category filter narrows the table, charts, health breakdown and failures.
    await page.getByTestId("provider-search").fill("");
    await page.getByTestId("provider-category-filter").selectOption(
      "bank-transfer",
    );
    await expect(page.getByTestId("provider-table-count")).toHaveText(
      "10 providers",
    );
    rows = page.locator('[data-testid^="provider-row-"]');
    await expect(rows).toHaveCount(10);
    for (let index = 0; index < 10; index += 1) {
      await expect(rows.nth(index)).toHaveAttribute(
        "data-category",
        "bank-transfer",
      );
      await expect(rows.nth(index)).toContainText("Bank Transfer");
    }
    const categoryCounts = await healthCounts(page);
    expect(
      categoryCounts.healthy +
        categoryCounts.degraded +
        categoryCounts.unavailable +
        categoryCounts.noData,
    ).toBe(10);
    await expect(
      page.getByTestId("provider-health-breakdown").locator("tbody tr"),
    ).toHaveCount(10);
    const barCount = await page
      .locator('[data-testid^="provider-requests-chart-bar-"]')
      .count();
    expect(barCount).toBeGreaterThan(0);
    expect(barCount).toBeLessThanOrEqual(6);

    await page.getByTestId("provider-clear-filters").click();
    await page.getByTestId("provider-search").fill("NIBSS");
    await expect(page.getByTestId("provider-table-count")).toHaveText(
      "4 providers",
    );

    await page.getByTestId("provider-clear-filters").click();
    await page.getByTestId("provider-search").fill("no-such-provider");
    await expect(page.getByTestId("provider-table-count")).toHaveText(
      "0 providers",
    );
    await expect(
      page.getByText("No providers match the current filters.").first(),
    ).toBeVisible();
  });

  test("supports sorting, pagination and row detail actions", async ({
    page,
  }) => {
    await openProviderPerformance(page);

    // Default sort prioritises unavailable providers.
    const rows = page.locator('[data-testid^="provider-row-"]');
    await expect(rows.first()).toHaveAttribute(
      "data-health-status",
      "unavailable",
    );
    await expect(page.getByTestId("provider-page-label")).toHaveText(
      "Page 1 of 4",
    );

    await page.getByTestId("provider-sort-provider").click();
    await expect(rows.first()).toHaveAttribute("data-provider-name", "BLEEPRS");
    await expect(
      page.getByTestId("provider-sort-provider").locator(".."),
    ).toHaveAttribute("aria-sort", "ascending");
    await page.getByTestId("provider-sort-provider").click();
    await expect(rows.first()).toHaveAttribute(
      "data-provider-name",
      "ZENITH",
    );

    await page.getByTestId("provider-sort-totalRequests").click();
    await expect(rows.first()).toHaveAttribute("data-provider-name", "THERMOLINKS — 2");
    await expect(rows.first()).toHaveAttribute("data-total-requests", "220");
    await page.getByTestId("provider-sort-totalRequests").click();
    await expect(rows.first()).toHaveAttribute("data-total-requests", "0");

    await page.getByTestId("provider-sort-provider").click();
    await expect(rows.first()).toHaveAttribute("data-provider-name", "BLEEPRS");
    const firstPageName = await rows.first().getAttribute("data-provider-name");
    await page.getByTestId("provider-next-page").click();
    await expect(page.getByTestId("provider-page-label")).toHaveText(
      "Page 2 of 4",
    );
    await expect(rows.first()).not.toHaveAttribute(
      "data-provider-name",
      firstPageName ?? "",
    );
    await page.getByTestId("provider-prev-page").click();
    await expect(page.getByTestId("provider-page-label")).toHaveText(
      "Page 1 of 4",
    );

    await page.getByTestId("provider-row-buypower").click();
    const drawer = page.getByTestId("provider-detail-drawer");
    await expect(drawer).toBeVisible();
    await expect(drawer.getByRole("heading", { name: "BUYPOWER" })).toBeVisible();
    await page.getByRole("button", { name: "Close details" }).click();
    await expect(drawer).toHaveCount(0);

    await page.getByTestId("view-provider-buypower").click();
    await expect(drawer).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(drawer).toHaveCount(0);
  });

  test("keeps reporting period and refresh frequency independent and updates timestamps", async ({
    page,
  }) => {
    await openProviderPerformance(page);

    const periodSelect = page.getByTestId("provider-period-select");
    const frequencySelect = page.getByTestId("provider-refresh-frequency");
    const total24 = await readNumber(page, "provider-kpi-total-requests");

    await expect(page.getByTestId("provider-last-refreshed")).toHaveAttribute(
      "data-refreshed-at",
      /.+/,
    );
    const refreshedAt = await page
      .getByTestId("provider-last-refreshed")
      .getAttribute("data-refreshed-at");
    const nextAt30 = await page
      .getByTestId("provider-next-refresh")
      .getAttribute("data-refresh-at");
    expect(new Date(nextAt30 ?? "").getTime() - new Date(refreshedAt ?? "").getTime()).toBe(
      30 * 60 * 1000,
    );

    await frequencySelect.selectOption("1h");
    await expect(periodSelect).toHaveValue("24h");
    const nextAt60 = await page
      .getByTestId("provider-next-refresh")
      .getAttribute("data-refresh-at");
    expect(new Date(nextAt60 ?? "").getTime() - new Date(refreshedAt ?? "").getTime()).toBe(
      60 * 60 * 1000,
    );

    await periodSelect.selectOption("30m");
    await expect(frequencySelect).toHaveValue("1h");
    const total30 = await readNumber(page, "provider-kpi-total-requests");
    expect(total30).toBeGreaterThan(0);
    expect(total30).toBeLessThan(total24);
    await expect(
      page.getByTestId("provider-performance-analysis-heading").locator(".."),
    ).toContainText("Last 30 minutes");
    await expect(page.getByTestId("provider-failure-analysis-section")).toContainText(
      "Last 30 minutes",
    );

    await periodSelect.selectOption("1h");
    const total1h = await readNumber(page, "provider-kpi-total-requests");
    expect(total1h).toBeGreaterThan(total30);
    await periodSelect.selectOption("6h");
    const total6h = await readNumber(page, "provider-kpi-total-requests");
    expect(total6h).toBeGreaterThan(total1h);
    await periodSelect.selectOption("24h");
    const total24Again = await readNumber(page, "provider-kpi-total-requests");
    expect(total24Again).toBeGreaterThan(total6h);
    expect(total24Again).toBe(total24);

    // Custom range includes the full generated 24h dataset.
    await periodSelect.selectOption("custom");
    const customFrom = page.getByTestId("provider-custom-from");
    const customTo = page.getByTestId("provider-custom-to");
    await expect(customFrom).toBeVisible();
    await customFrom.fill("2020-01-01T00:00");
    await customTo.fill("2030-01-01T00:00");
    await expect(page.getByTestId("provider-custom-error")).toHaveCount(0);
    expect(await readNumber(page, "provider-kpi-total-requests")).toBe(total24);
    await expect(page.getByTestId("provider-failure-analysis-section")).toContainText(
      "Custom range",
    );

    await customFrom.fill("2030-01-01T00:00");
    await customTo.fill("2020-01-01T00:00");
    await expect(page.getByTestId("provider-custom-error")).toHaveText(
      "From must be before To.",
    );
    await expect(
      page.getByTestId("provider-kpi-total-requests"),
    ).toHaveAttribute("data-value", "0");
    await expect(page.getByTestId("provider-table-count")).toHaveText(
      "0 providers",
    );

    await periodSelect.selectOption("24h");
    await frequencySelect.selectOption("30m");
    const beforeRefresh = await page
      .getByTestId("provider-last-refreshed")
      .getAttribute("data-refreshed-at");
    await page.waitForTimeout(30);
    await page.getByTestId("provider-refresh-button").click();
    const afterRefresh = await page
      .getByTestId("provider-last-refreshed")
      .getAttribute("data-refreshed-at");
    expect(afterRefresh).not.toBe(beforeRefresh);
    await expect(page.getByTestId("provider-summary")).toBeVisible();
    expect(await readNumber(page, "provider-kpi-total-requests")).toBe(total24);
    const nextAfterRefresh = await page
      .getByTestId("provider-next-refresh")
      .getAttribute("data-refresh-at");
    expect(
      new Date(nextAfterRefresh ?? "").getTime() -
        new Date(afterRefresh ?? "").getTime(),
    ).toBe(30 * 60 * 1000);
  });

  test("uses bar and pie charts only and filters performance and failure analysis consistently", async ({
    page,
  }) => {
    await openProviderPerformance(page);

    await expect(page.getByTestId("provider-health-pie")).toBeVisible();
    await expect(page.getByTestId("provider-requests-chart")).toBeVisible();
    await expect(page.getByTestId("provider-worst-performing")).toBeVisible();
    await expect(page.getByTestId("provider-top-performing")).toBeVisible();
    await expect(
      page.getByTestId("provider-failure-reason-chart"),
    ).toHaveCount(0);
    await expect(page.locator("polyline")).toHaveCount(0);
    const requestBars = await page
      .locator('[data-testid^="provider-requests-chart-bar-"]')
      .count();
    expect(requestBars).toBeGreaterThan(0);
    expect(requestBars).toBeLessThanOrEqual(6);

    const failureTable = page.getByTestId("provider-failure-table");
    for (const header of [
      "Failure reason",
      "Provider",
      "Service",
      "Occurrences",
      "% of failures",
      "Reporting period",
    ]) {
      await expect(
        failureTable.getByRole("columnheader", { name: header }),
      ).toBeVisible();
    }
    const failureRows = page.locator('[data-testid="provider-failure-row"]');
    await expect(failureRows.first()).toContainText("Last 24 hours");
    await expect(page.getByTestId("provider-failure-next")).toBeEnabled();
    await page.getByTestId("provider-failure-next").click();
    await expect(page.getByTestId("provider-failure-prev")).toBeEnabled();

    // Category filter updates charts, table and failure analysis together.
    await page.getByTestId("provider-category-filter").selectOption("sms");
    await expect(page.getByTestId("provider-table-count")).toHaveText(
      "3 providers",
    );
    const smsRows = page.locator('[data-testid^="provider-row-"]');
    await expect(smsRows).toHaveCount(3);
    for (let index = 0; index < 3; index += 1) {
      await expect(smsRows.nth(index)).toHaveAttribute("data-category", "sms");
    }
    const smsRequestBars = await page
      .locator('[data-testid^="provider-requests-chart-bar-"]')
      .count();
    expect(smsRequestBars).toBe(3);
    const smsFailureProviders = await page
      .locator('[data-testid="provider-failure-row"]')
      .evaluateAll((elements) =>
        elements.map((element) =>
          element.getAttribute("data-failure-provider"),
        ),
      );
    expect(smsFailureProviders.length).toBeGreaterThan(0);
    for (const providerId of smsFailureProviders) {
      expect(["bleeprs", "icell", "thermolinks-2"]).toContain(providerId);
    }
  });

  test("opens failure occurrence details from a clickable failure row and reconciles individual occurrences", async ({
    page,
  }) => {
    await openProviderPerformance(page);
    await expect(page.getByTestId("provider-failure-reason-chart")).toHaveCount(0);

    const row = page.locator(
      '[data-testid="provider-failure-row"][data-failure-provider="opay"][data-failure-reason="Provider timeout"]',
    );
    await expect(row).toBeVisible();
    const expectedOccurrences = Number(
      await row.getAttribute("data-failure-occurrences"),
    );
    const expectedService = await row.getAttribute("data-failure-service");
    expect(expectedOccurrences).toBeGreaterThan(0);
    expect(expectedService).toBeTruthy();

    await row.click();
    const drawer = page.getByTestId("failure-detail-drawer");
    await expect(drawer).toBeVisible();
    await expect(
      drawer.getByRole("heading", { name: "Failure detail" }),
    ).toBeVisible();
    const summary = page.getByTestId("failure-detail-summary");
    await expect(page.getByTestId("failure-detail-reason")).toHaveText(
      "Provider timeout",
    );
    await expect(page.getByTestId("failure-detail-provider")).toHaveText("OPAY");
    await expect(
      page.getByTestId("failure-detail-total-occurrences"),
    ).toHaveText(String(expectedOccurrences));
    await expect(page.getByTestId("failure-detail-period")).toHaveText(
      "Last 24 hours",
    );
    await expect(summary).toContainText("Failure reason");
    await expect(summary).toContainText("Total occurrences");

    const occurrenceRows = drawer.locator(
      '[data-testid="failure-occurrence-row"]',
    );
    await expect(occurrenceRows).toHaveCount(expectedOccurrences);
    await expect(
      page.getByTestId("failure-detail-occurrence-count"),
    ).toHaveText(String(expectedOccurrences));
    const occurrenceData = await occurrenceRows.evaluateAll((rows) =>
      rows.map((row) => {
        const cells = [...row.querySelectorAll("td")].map(
          (cell) => cell.textContent?.trim() ?? "",
        );
        return {
          dataId: row.getAttribute("data-occurrence-id"),
          service: cells[0],
          timestamp: cells[1],
        };
      }),
    );
    for (const occurrence of occurrenceData) {
      expect(occurrence.dataId).toBeTruthy();
      expect(occurrence.service).toBe(expectedService);
      expect(occurrence.timestamp).toMatch(/\d{2} \w{3} \d{4}, \d{2}:\d{2}/);
    }
    expect(new Set(occurrenceData.map((entry) => entry.timestamp)).size).toBe(
      expectedOccurrences,
    );

    await page.getByRole("button", { name: "Close details" }).click();
    await expect(drawer).toHaveCount(0);
    await expect(row).toBeVisible();

    // Row selection uses the current reporting period.
    await page.getByTestId("provider-period-select").selectOption("30m");
    const periodRow = page
      .locator('[data-testid="provider-failure-row"]')
      .first();
    const periodOccurrences = Number(
      await periodRow.getAttribute("data-failure-occurrences"),
    );
    await periodRow.click();
    await expect(page.getByTestId("failure-detail-period")).toHaveText(
      "Last 30 minutes",
    );
    await expect(
      page.getByTestId("failure-detail-total-occurrences"),
    ).toHaveText(String(periodOccurrences));
    await expect(
      page.locator('[data-testid="failure-occurrence-row"]'),
    ).toHaveCount(periodOccurrences);
    await page.getByRole("button", { name: "Close details" }).click();
  });

  test("applies shared success and failure rate threshold colours consistently", async ({
    page,
  }) => {
    await openProviderPerformance(page);

    const kpiSuccess = page.getByTestId("provider-kpi-success-rate-value");
    const kpiFailure = page.getByTestId("provider-kpi-failure-rate-value");
    await expect(kpiSuccess).toHaveAttribute("data-rate-kind", "success");
    await expect(kpiSuccess).toHaveAttribute("data-rate-tone", "good");
    await expect(kpiSuccess).toContainText("%");
    await expect(kpiFailure).toHaveAttribute("data-rate-kind", "failure");
    await expect(kpiFailure).toHaveAttribute("data-rate-tone", "good");
    await expect(kpiFailure).toContainText("%");
    await expect(
      page.getByTestId("provider-health-success-rate-nibss-fbn"),
    ).toHaveAttribute("data-rate-tone", "good");

    // Warning range and inverse failure-rate colouring.
    await page.getByTestId("provider-search").fill("OPAY");
    const opayRate = page.getByTestId("provider-table-success-rate-opay");
    await expect(opayRate).toHaveAttribute("data-rate-kind", "success");
    await expect(opayRate).toHaveAttribute("data-rate-tone", "warning");
    await expect(kpiSuccess).toHaveAttribute("data-rate-tone", "warning");
    await expect(kpiFailure).toHaveAttribute("data-rate-tone", "warning");
    await expect(page.getByTestId("provider-top-rate-opay")).toHaveAttribute(
      "data-rate-tone",
      "warning",
    );
    await expect(page.getByTestId("provider-top-bar-opay")).toHaveAttribute(
      "data-color",
      "var(--warning)",
    );
    await page.getByTestId("provider-requests-chart-bar-opay-requests").focus();
    const tooltip = page.getByRole("tooltip");
    await expect(tooltip).toContainText("success rate");
    await expect(tooltip.locator(".text-warning")).toContainText("success rate");

    await page.getByTestId("provider-row-opay").click();
    const drawer = page.getByTestId("provider-detail-drawer");
    await expect(drawer).toBeVisible();
    await expect(page.getByTestId("provider-detail-success-rate")).toHaveAttribute(
      "data-rate-tone",
      "warning",
    );
    await expect(page.getByTestId("provider-detail-failure-rate")).toHaveAttribute(
      "data-rate-tone",
      "warning",
    );
    await expect(
      page.getByTestId("provider-service-success-rate-all-services"),
    ).toHaveAttribute("data-rate-tone", "warning");
    await expect(
      page.getByTestId("provider-detail-response-time"),
    ).not.toHaveAttribute("data-rate-tone", /.*/);
    await page.getByRole("button", { name: "Close details" }).click();

    // Critical range at 30 minutes: recent failures have 0% success / 100% failure.
    await page.getByTestId("provider-search").fill("THERMOLINKS — 2");
    await page.getByTestId("provider-period-select").selectOption("30m");
    const criticalRate = page.getByTestId(
      "provider-table-success-rate-thermolinks-2",
    );
    await expect(criticalRate).toHaveAttribute("data-rate-tone", "critical");
    await expect(criticalRate).toContainText("%");
    await page.getByTestId("provider-row-thermolinks-2").click();
    await expect(page.getByTestId("provider-detail-success-rate")).toHaveAttribute(
      "data-rate-tone",
      "critical",
    );
    await expect(page.getByTestId("provider-detail-failure-rate")).toHaveAttribute(
      "data-rate-tone",
      "critical",
    );
    await page.getByRole("button", { name: "Close details" }).click();

    // Category failure rate uses inverse logic and success rate uses success logic.
    await page.getByTestId("provider-period-select").selectOption("24h");
    await page.getByTestId("provider-search").fill("PAYAZA");
    await page.getByTestId("provider-row-payaza").click();
    await expect(page.getByTestId("provider-category-rate")).toHaveAttribute(
      "data-rate-kind",
      "failure",
    );
    await expect(page.getByTestId("provider-category-rate")).toHaveAttribute(
      "data-rate-tone",
      "good",
    );
    await expect(page.getByTestId("provider-detail-success-rate")).toHaveAttribute(
      "data-rate-kind",
      "success",
    );
    await expect(page.getByTestId("provider-detail-success-rate")).toHaveAttribute(
      "data-rate-tone",
      "good",
    );
  });

  test("ranks worst and top performing providers with synced period controls and clickable details", async ({
    page,
  }) => {
    await openProviderPerformance(page);

    const worstCard = page.getByTestId("provider-worst-performing");
    await expect(
      worstCard.getByRole("heading", { name: "Worst Performing Providers" }),
    ).toBeVisible();
    const topCard = page.getByTestId("provider-top-performing");
    await expect(
      topCard.getByRole("heading", { name: "Top Performing Providers" }),
    ).toBeVisible();
    await expect(
      page.getByText("Failed requests by provider"),
    ).toHaveCount(0);
    await expect(
      page.getByText("Success rate by provider"),
    ).toHaveCount(0);
    await expect(page.getByTestId("provider-worst-period-select")).toHaveValue(
      "24h",
    );
    await expect(page.getByTestId("provider-top-period-select")).toHaveValue(
      "24h",
    );
    await expect(page.getByTestId("provider-failed-chart")).toHaveCount(0);

    const topRows = page.locator('[data-testid^="provider-top-row-"]');
    const successRates = await topRows.evaluateAll((rows) =>
      rows.map((row) => Number(row.getAttribute("data-success-rate"))),
    );
    expect(successRates.length).toBeGreaterThan(0);
    expect(successRates.length).toBeLessThanOrEqual(6);
    expect(successRates).toEqual([...successRates].sort((a, b) => b - a));
    const topSuccessRow = topRows.first();
    const topSuccessId = await topSuccessRow.getAttribute("data-provider-id");
    await expect(
      page.getByTestId(`provider-top-rate-${topSuccessId}`),
    ).toContainText("%");
    await expect(
      page.getByTestId(`provider-top-bar-${topSuccessId}`),
    ).toHaveAttribute("data-color", "var(--success)");

    const worstRows = page.locator('[data-testid^="provider-worst-row-"]');
    const failureRates = await worstRows.evaluateAll((rows) =>
      rows.map((row) => Number(row.getAttribute("data-failure-rate"))),
    );
    expect(failureRates.length).toBeGreaterThan(0);
    expect(failureRates.length).toBeLessThanOrEqual(6);
    expect(failureRates).toEqual([...failureRates].sort((a, b) => b - a));
    await expect(worstCard).not.toContainText("Success rate");
    await expect(worstCard).not.toContainText("Healthy");
    await expect(worstCard).not.toContainText("Warning");
    await expect(worstCard).not.toContainText("Critical");

    const topRow = worstRows.first();
    const topProviderId = await topRow.getAttribute("data-provider-id");
    const topFailed = Number(await topRow.getAttribute("data-failed"));
    const topTotal = Number(await topRow.getAttribute("data-total-requests"));
    const topFailureRate = (topFailed / topTotal) * 100;
    expect((await topRow.getAttribute("data-failure-rate"))).toBe(
      topFailureRate.toFixed(4),
    );
    const topRate = page.getByTestId(
      `provider-worst-failure-rate-${topProviderId}`,
    );
    await expect(topRate).toHaveText(`${topFailureRate.toFixed(1)}%`);
    await expect(topRate).toHaveClass(/text-destructive/);
    await expect(
      page.getByTestId(`provider-worst-bar-${topProviderId}`),
    ).toHaveAttribute(
      "data-width",
      Math.min(100, Math.max(4, topFailureRate)).toFixed(1),
    );
    await expect(
      page.getByTestId(`provider-worst-failed-${topProviderId}`),
    ).toContainText(`${topFailed.toLocaleString("en-GB")} failed`);
    await expect(
      page.getByTestId(`provider-worst-failed-${topProviderId}`),
    ).toHaveClass(/text-destructive/);

    const thermolinks = page.getByTestId("provider-worst-row-thermolinks-2");
    await expect(thermolinks).toBeVisible();

    // Row click opens the corresponding provider detail view.
    await thermolinks.click();
    const drawer = page.getByTestId("provider-detail-drawer");
    await expect(drawer).toBeVisible();
    await expect(
      drawer.getByRole("heading", { name: "THERMOLINKS — 2" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Close details" }).click();
    await expect(drawer).toHaveCount(0);

    // Both widget period selectors are synchronised with the dashboard period.
    const failedOnLoad = Number(
      await worstRows.first().getAttribute("data-failed"),
    );
    await page.getByTestId("provider-worst-period-select").selectOption("30m");
    await expect(page.getByTestId("provider-worst-period-select")).toHaveValue(
      "30m",
    );
    await expect(page.getByTestId("provider-top-period-select")).toHaveValue(
      "30m",
    );
    await expect(page.getByTestId("provider-period-select")).toHaveValue("30m");
    const topAt30m = page
      .locator('[data-testid^="provider-worst-row-"]')
      .first();
    const failedAt30m = Number(await topAt30m.getAttribute("data-failed"));
    const totalAt30m = Number(
      await topAt30m.getAttribute("data-total-requests"),
    );
    const failureRateAt30m = Number(
      await topAt30m.getAttribute("data-failure-rate"),
    );
    expect(failedAt30m).toBeLessThan(failedOnLoad);
    expect(failureRateAt30m).toBe((failedAt30m / totalAt30m) * 100);
    await expect(page.getByTestId("provider-worst-list")).toBeVisible();

    await page
      .getByTestId("provider-top-period-select")
      .selectOption("6h");
    await expect(page.getByTestId("provider-worst-period-select")).toHaveValue(
      "6h",
    );
    await expect(page.getByTestId("provider-top-period-select")).toHaveValue(
      "6h",
    );
    await expect(page.getByTestId("provider-period-select")).toHaveValue("6h");

    // Top Performing Providers rows are clickable and open details.
    await page.getByTestId("provider-period-select").selectOption("24h");
    await page.getByTestId("provider-search").fill("OPAY");
    await page.getByTestId("provider-top-row-opay").click();
    await expect(page.getByTestId("provider-detail-drawer")).toBeVisible();
    await expect(
      page.getByTestId("provider-detail-drawer").getByRole("heading", {
        name: "OPAY",
      }),
    ).toBeVisible();
  });

  test("provider health overview rows open details, sorts status and success rate, and follows the shared period", async ({
    page,
  }) => {
    await openProviderPerformance(page);

    const healthCard = page.getByTestId("provider-health-overview");
    await expect(healthCard).toBeVisible();
    await expect(page.getByTestId("provider-health-period-select")).toHaveValue(
      "24h",
    );
    await expect(page.getByTestId("provider-health-pie")).toBeVisible();

    // Clicking a provider row opens its matching detail drawer.
    await page.getByTestId("provider-health-row-monnify").click();
    let drawer = page.getByTestId("provider-detail-drawer");
    await expect(drawer).toBeVisible();
    await expect(
      drawer.getByRole("heading", { name: "MONNIFY" }),
    ).toBeVisible();
    await expect(drawer).toContainText("Disbursements · Last 24 hours");
    await expect(drawer.getByTestId("provider-detail-success-rate")).toContainText("%");
    await expect(drawer.getByTestId("provider-service-breakdown")).toContainText(
      "Single Transfer",
    );
    await expect(drawer.getByTestId("provider-failure-distribution")).toBeVisible();
    const failureCount = Number(
      await drawer.getByTestId("provider-detail-failure-count").innerText(),
    );
    expect(failureCount).toBeGreaterThan(0);
    await expect(
      drawer.getByTestId("provider-failure-occurrences-count"),
    ).toHaveText(String(failureCount));
    const occurrenceRows = drawer.locator(
      '[data-testid="provider-failure-occurrence-row"]',
    );
    await expect(occurrenceRows).toHaveCount(failureCount);
    const firstOccurrenceCells = await occurrenceRows
      .first()
      .locator("td")
      .allTextContents();
    expect(firstOccurrenceCells[0]).toBeTruthy();
    expect(firstOccurrenceCells[1]).toBeTruthy();
    expect(firstOccurrenceCells[2]).toMatch(
      /\d{2} \w{3} \d{4}, \d{2}:\d{2}/,
    );
    await page.getByRole("button", { name: "Close details" }).click();
    await expect(drawer).toHaveCount(0);

    // Status sort: Healthy, Degraded, Unavailable, No Data.
    const statusRank: Record<string, number> = {
      healthy: 0,
      degraded: 1,
      unavailable: 2,
      "no-data": 3,
    };
    const healthRows = page.locator(
      '[data-testid="provider-health-breakdown"] tbody tr[data-testid^="provider-health-row-"]',
    );
    const statuses = await healthRows.evaluateAll((rows) =>
      rows.map((row) => row.getAttribute("data-health-status") ?? ""),
    );
    const ascRanks = statuses.map((status) => statusRank[status]);
    expect(ascRanks).toEqual([...ascRanks].sort((a, b) => a - b));
    await expect(
      page.getByTestId("provider-health-sort-status").locator(".."),
    ).toHaveAttribute("aria-sort", "ascending");

    await page.getByTestId("provider-health-sort-status").click();
    const descStatuses = await healthRows.evaluateAll((rows) =>
      rows.map((row) => row.getAttribute("data-health-status") ?? ""),
    );
    const descRanks = descStatuses.map((status) => statusRank[status]);
    expect(descRanks).toEqual([...descRanks].sort((a, b) => b - a));
    await expect(
      page.getByTestId("provider-health-sort-status").locator(".."),
    ).toHaveAttribute("aria-sort", "descending");

    // Success-rate sort places No Data values consistently at the bottom.
    await page.getByTestId("provider-health-sort-success-rate").click();
    await expect(
      page.getByTestId("provider-health-sort-success-rate").locator(".."),
    ).toHaveAttribute("aria-sort", "ascending");
    const ascRates = await healthRows.evaluateAll((rows) =>
      rows.map((row) => row.getAttribute("data-success-rate") ?? ""),
    );
    const ascNumeric = ascRates.filter((value) => value !== "").map(Number);
    expect(ascNumeric).toEqual([...ascNumeric].sort((a, b) => a - b));
    expect(ascRates.slice(ascNumeric.length).every((value) => value === "")).toBe(
      true,
    );

    await page.getByTestId("provider-health-sort-success-rate").click();
    await expect(
      page.getByTestId("provider-health-sort-success-rate").locator(".."),
    ).toHaveAttribute("aria-sort", "descending");
    const descRates = await healthRows.evaluateAll((rows) =>
      rows.map((row) => row.getAttribute("data-success-rate") ?? ""),
    );
    const descNumeric = descRates.filter((value) => value !== "").map(Number);
    expect(descNumeric).toEqual([...descNumeric].sort((a, b) => b - a));
    expect(
      descRates.slice(descNumeric.length).every((value) => value === ""),
    ).toBe(true);

    const ratesBeforePeriod = await healthRows.evaluateAll((rows) =>
      Object.fromEntries(
        rows.map((row) => [
          row.getAttribute("data-testid"),
          row.getAttribute("data-success-rate"),
        ]),
      ),
    );
    const countsBefore = await Promise.all(
      ["healthy", "degraded", "unavailable", "no-data"].map((status) =>
        readNumber(page, `provider-health-count-${status}`),
      ),
    );

    await page.getByTestId("provider-health-period-select").selectOption("30m");
    await expect(page.getByTestId("provider-health-period-select")).toHaveValue(
      "30m",
    );
    await expect(page.getByTestId("provider-worst-period-select")).toHaveValue(
      "30m",
    );
    await expect(page.getByTestId("provider-top-period-select")).toHaveValue(
      "30m",
    );
    await expect(page.getByTestId("provider-period-select")).toHaveValue("30m");
    const ratesAfterPeriod = await healthRows.evaluateAll((rows) =>
      Object.fromEntries(
        rows.map((row) => [
          row.getAttribute("data-testid"),
          row.getAttribute("data-success-rate"),
        ]),
      ),
    );
    const countsAfter = await Promise.all(
      ["healthy", "degraded", "unavailable", "no-data"].map((status) =>
        readNumber(page, `provider-health-count-${status}`),
      ),
    );
    expect(ratesAfterPeriod).not.toEqual(ratesBeforePeriod);
    expect(countsAfter).not.toEqual(countsBefore);
    await expect(
      page.getByTestId("provider-health-sort-success-rate").locator(".."),
    ).toHaveAttribute("aria-sort", "descending");

    const filteredRates = Object.values(ratesAfterPeriod).filter(
      (value): value is string => Boolean(value),
    );
    expect(filteredRates.length).toBeGreaterThan(0);

    // Detail view opened from the widget uses the selected period.
    await page.getByTestId("provider-health-row-nibss-fbn").click();
    drawer = page.getByTestId("provider-detail-drawer");
    await expect(drawer).toBeVisible();
    await expect(drawer).toContainText("Last 30 minutes");
    const rowRate = await page
      .getByTestId("provider-health-row-nibss-fbn")
      .getAttribute("data-success-rate");
    await expect(drawer.getByTestId("provider-detail-success-rate")).toHaveText(
      `${Number(rowRate).toFixed(1)}%`,
    );
    await page.getByRole("button", { name: "Close details" }).click();
  });

  test("shows provider detail overview, category metrics, service breakdown, failures and history", async ({
    page,
  }) => {
    await openProviderPerformance(page);
    const search = page.getByTestId("provider-search");

    await search.fill("MONNIFY");
    await page.getByTestId("provider-row-monnify").click();
    const drawer = page.getByTestId("provider-detail-drawer");
    await expect(drawer).toBeVisible();
    await expect(
      drawer.getByRole("heading", { name: "MONNIFY" }),
    ).toBeVisible();
    await expect(drawer).toContainText("Disbursements");
    await expect(drawer.getByTestId("provider-detail-category")).toHaveText(
      "Disbursements",
    );
    await expect(drawer.getByTestId("provider-detail-health")).toContainText(
      "Degraded",
    );
    await expect(
      drawer.getByTestId("provider-detail-success-rate"),
    ).not.toHaveText("—");
    await expect(
      drawer.getByTestId("provider-detail-total-requests"),
    ).not.toHaveText("—");
    await expect(
      drawer.getByTestId("provider-detail-successful"),
    ).not.toHaveText("—");
    await expect(drawer.getByTestId("provider-detail-failed")).not.toHaveText(
      "—",
    );
    await expect(
      drawer.getByTestId("provider-detail-response-time"),
    ).toContainText("ms");
    await expect(
      drawer.getByTestId("provider-detail-last-activity"),
    ).not.toHaveText("—");

    const categoryMetrics = drawer.getByTestId("provider-category-metrics");
    await expect(categoryMetrics).toContainText("Successful disbursements");
    await expect(categoryMetrics).toContainText("Failed disbursements");
    await expect(categoryMetrics).toContainText("Pending disbursements");
    await expect(categoryMetrics).not.toContainText("Messages submitted");

    const services = drawer.getByTestId("provider-service-breakdown");
    for (const service of ["Name Enquiry", "Single Transfer", "TSQ"]) {
      await expect(services).toContainText(service);
    }
    await expect(
      services.getByTestId("provider-service-row-name-enquiry"),
    ).toBeVisible();
    await expect(
      services.getByTestId("provider-service-row-single-transfer"),
    ).toBeVisible();
    await expect(
      services.getByTestId("provider-service-row-tsq"),
    ).toBeVisible();

    const failure = drawer.getByTestId("provider-failure-analysis");
    await expect(
      failure.getByTestId("provider-detail-failure-count"),
    ).not.toHaveText("—");
    await expect(
      failure.getByTestId("provider-detail-failure-rate"),
    ).toContainText("%");
    await expect(
      failure.getByTestId("provider-failure-distribution"),
    ).toBeVisible();
    await expect(failure.getByTestId("provider-failure-reasons-pie")).toBeVisible();

    await expect(
      drawer.getByTestId("provider-performance-history"),
    ).toHaveCount(0);
    await expect(drawer.getByText("Performance history")).toHaveCount(0);
    await expect(drawer.getByText("Requests by interval")).toHaveCount(0);
    await expect(drawer.getByText("Success rate by interval")).toHaveCount(0);
    await expect(drawer.getByTestId("provider-history-requests")).toHaveCount(0);
    await expect(
      drawer.getByTestId("provider-history-success-rate"),
    ).toHaveCount(0);
    await page.getByRole("button", { name: "Close details" }).click();
    await expect(drawer).toHaveCount(0);

    // Known multi-service providers retain their individual service breakdowns.
    await search.fill("HYDROGEN");
    await page.getByTestId("provider-row-hydrogen").click();
    await expect(page.getByTestId("provider-detail-drawer")).toContainText(
      "Settlement Balance",
    );
    await expect(
      page.getByTestId("provider-service-row-settlement-balance"),
    ).toBeVisible();
    await page.keyboard.press("Escape");

    await search.fill("MOCKIDENTITY");
    await page.getByTestId("provider-row-mockidentity").click();
    await expect(
      page.getByTestId("provider-detail-drawer"),
    ).toContainText("Identity Verification");
    await expect(
      page.getByTestId("provider-service-row-bvn-lookup"),
    ).toBeVisible();
    await expect(
      page.getByTestId("provider-service-row-nin-lookup"),
    ).toBeVisible();
    await expect(page.getByTestId("provider-category-metrics")).toContainText(
      "Successful lookups",
    );
    await page.keyboard.press("Escape");

    // Unclassified providers do not show fabricated category metrics.
    await search.fill("BUYPOWER");
    await page.getByTestId("provider-row-buypower").click();
    await expect(page.getByTestId("provider-category-metrics")).toHaveCount(0);
    await expect(
      page.getByTestId("provider-service-row-all-services"),
    ).toBeVisible();
    await page.keyboard.press("Escape");

    // No Data providers show unavailable values rather than misleading zeros.
    await search.fill("PREMBLY");
    await page.getByTestId("provider-row-prembly").click();
    await expect(page.getByTestId("provider-detail-health")).toContainText(
      "No Data",
    );
    await expect(
      page.getByTestId("provider-detail-success-rate"),
    ).toHaveText("—");
    await expect(
      page.getByTestId("provider-detail-total-requests"),
    ).toHaveText("—");
    await expect(
      page.getByTestId("provider-detail-successful"),
    ).toHaveText("—");
    await expect(page.getByTestId("provider-detail-failed")).toHaveText("—");
    await expect(
      page.getByTestId("provider-detail-response-time"),
    ).toHaveText("—");
    await expect(
      page.getByTestId("provider-detail-last-activity"),
    ).toHaveText("—");
    await expect(page.getByTestId("provider-failure-analysis")).toContainText(
      "No data in this period.",
    );
    await expect(
      page.getByTestId("provider-failure-reasons-pie"),
    ).toHaveCount(0);
    await expect(
      page.getByTestId("provider-performance-history"),
    ).toHaveCount(0);
    await expect(page.getByText("Performance history")).toHaveCount(0);
  });

  test("updates provider detail metrics when the reporting period changes", async ({
    page,
  }) => {
    await openProviderPerformance(page);
    await page.getByTestId("provider-search").fill("NIBSS-FBN");
    await page.getByTestId("provider-row-nibss-fbn").click();
    const drawer = page.getByTestId("provider-detail-drawer");
    await expect(drawer).toBeVisible();
    const total24Text = await drawer
      .getByTestId("provider-detail-total-requests")
      .innerText();
    await page.keyboard.press("Escape");
    await page.getByTestId("provider-period-select").selectOption("30m");
    await page.getByTestId("provider-row-nibss-fbn").click();
    await expect(drawer).toBeVisible();
    await expect(drawer).toContainText("Last 30 minutes");
    const total30Text = await drawer
      .getByTestId("provider-detail-total-requests")
      .innerText();
    expect(total30Text).not.toBe(total24Text);
  });

  test("stays inside narrow viewports including the provider detail drawer", async ({
    page,
  }) => {
    for (const width of [320, 390, 768, 1024]) {
      await page.setViewportSize({ width, height: 900 });
      await openProviderPerformance(page);
      const hasOverflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      );
      expect(hasOverflow, `overflow at ${width}px`).toBe(false);
    }

    await page.setViewportSize({ width: 390, height: 844 });
    await openProviderPerformance(page);
    await page
      .locator('[data-testid^="provider-row-"]')
      .first()
      .locator("td")
      .first()
      .click();
    const drawer = page.getByTestId("provider-detail-drawer");
    await expect(drawer).toBeVisible();
    const drawerOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(drawerOverflow).toBe(false);
    await page.keyboard.press("Escape");
  });
});
