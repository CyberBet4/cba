import { expect, test, type Page } from "@playwright/test";

import { openWorkspace } from "./helpers";

const SOURCES = [
  { slug: "baas", revenue: false },
  { slug: "mobile-banking", revenue: true },
  { slug: "pos", revenue: false },
  { slug: "physical-bank", revenue: false },
] as const;

async function openOverview(page: Page) {
  await openWorkspace(page, "/reports/transactions");
  await expect(page.getByTestId("transaction-overview")).toBeVisible({
    timeout: 10000,
  });
}

async function openSource(page: Page, slug: string) {
  await openWorkspace(page, `/reports/transactions/${slug}`);
  await expect(page.getByTestId("source-metric-volume")).toBeVisible({
    timeout: 10000,
  });
  await expect(page.getByTestId("comparison-current-volume")).toBeVisible();
  await expect(page.getByTestId("failure-analysis")).toBeVisible();
}

function daysAgo(days: number) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function num(value: string | null) {
  return Number(value ?? 0);
}

test.describe("Period-over-period comparison", () => {
  test("overview compares all four sources and calculates value, volume, success and revenue changes", async ({
    page,
  }) => {
    await openOverview(page);

    await expect(
      page.getByTestId("overview-period-comparison"),
    ).toBeVisible();
    for (const source of SOURCES) {
      await expect(
        page.getByTestId(`overview-comparison-${source.slug}`),
      ).toBeVisible();
    }

    const baasValue = page.getByTestId("overview-comparison-value-baas");
    const currentValue = num(await baasValue.getAttribute("data-current"));
    const previousValue = num(await baasValue.getAttribute("data-previous"));
    const valueChange = num(await baasValue.getAttribute("data-change"));
    expect(currentValue).toBeGreaterThan(0);
    expect(previousValue).toBeGreaterThan(0);
    expect(valueChange).toBeCloseTo(
      ((currentValue - previousValue) / previousValue) * 100,
      1,
    );

    const volume = page.getByTestId("overview-comparison-volume-baas");
    const currentVolume = num(await volume.getAttribute("data-current"));
    const previousVolume = num(await volume.getAttribute("data-previous"));
    expect(currentVolume).toBeGreaterThan(previousVolume);
    expect(num(await volume.getAttribute("data-change"))).toBeCloseTo(
      ((currentVolume - previousVolume) / previousVolume) * 100,
      1,
    );

    const success = page.getByTestId("overview-comparison-success-baas");
    const currentRate = num(await success.getAttribute("data-current"));
    const previousRate = num(await success.getAttribute("data-previous"));
    expect(num(await success.getAttribute("data-change"))).toBeCloseTo(
      currentRate - previousRate,
      1,
    );
    await expect(
      page.getByTestId("overview-comparison-success-baas-change"),
    ).toContainText("pp");

    await expect(
      page.getByTestId("overview-comparison-revenue-mobile-banking"),
    ).toHaveAttribute("data-current", /^[0-9]/);
    await expect(
      page.getByTestId("overview-comparison-revenue-baas"),
    ).not.toHaveAttribute("data-change", "unavailable");
    await expect(
      page.getByTestId("overview-comparison-revenue-physical-bank"),
    ).toHaveAttribute("data-change", "unavailable");
  });

  test("overview comparison updates when the date range changes", async ({
    page,
  }) => {
    await openOverview(page);

    const before = num(
      await page
        .getByTestId("overview-comparison-volume-baas")
        .getAttribute("data-current"),
    );

    await page.getByLabel("From date").fill(daysAgo(6));
    await page.getByRole("button", { name: "Apply filters" }).click();
    await expect(page.getByTestId("transaction-overview")).toBeVisible({
      timeout: 10000,
    });

    const after = num(
      await page
        .getByTestId("overview-comparison-volume-baas")
        .getAttribute("data-current"),
    );
    expect(after).toBeGreaterThan(0);
    expect(after).toBeLessThan(before);
  });

  test("source detail uses percentage-point changes and adapts to dates", async ({
    page,
  }) => {
    await openSource(page, "mobile-banking");

    const success = page.getByTestId("comparison-change-success");
    await expect(success).toContainText("pp");

    const currentRate = num(
      await page
        .getByTestId("comparison-current-success")
        .getAttribute("data-value"),
    );
    const previousRate = num(
      await page
        .getByTestId("comparison-previous-success")
        .getAttribute("data-value"),
    );
    expect(num(await success.getAttribute("data-change"))).toBeCloseTo(
      currentRate - previousRate,
      1,
    );

    const value = page.getByTestId("comparison-change-value");
    const currentValue = num(
      await page
        .getByTestId("comparison-current-value")
        .getAttribute("data-value"),
    );
    const previousValue = num(
      await page
        .getByTestId("comparison-previous-value")
        .getAttribute("data-value"),
    );
    expect(num(await value.getAttribute("data-change"))).toBeCloseTo(
      ((currentValue - previousValue) / previousValue) * 100,
      1,
    );

    await expect(
      page.getByTestId("comparison-current-revenue"),
    ).not.toHaveText("Unavailable");

    const volumeBefore = num(
      await page
        .getByTestId("comparison-current-volume")
        .getAttribute("data-value"),
    );

    await page.getByLabel("From date").fill(daysAgo(6));
    await page.getByRole("button", { name: "Apply dates" }).click();
    await expect(page.getByTestId("source-detail-loading")).toHaveCount(0, {
      timeout: 10000,
    });

    const volumeAfter = num(
      await page
        .getByTestId("comparison-current-volume")
        .getAttribute("data-value"),
    );
    expect(volumeAfter).toBeGreaterThan(0);
    expect(volumeAfter).toBeLessThan(volumeBefore);
  });

  test("zero or missing previous periods do not show misleading percentages", async ({
    page,
  }) => {
    const from = daysAgo(89);
    const to = daysAgo(83);

    await openWorkspace(
      page,
      `/reports/transactions/mobile-banking?from=${from}&to=${to}`,
    );
    await expect(page.getByTestId("comparison-current-volume")).toBeVisible({
      timeout: 10000,
    });

    await expect(
      page.getByTestId("comparison-previous-volume"),
    ).toHaveAttribute("data-value", "0");
    await expect(page.getByTestId("comparison-change-volume")).toHaveAttribute(
      "data-change",
      "unavailable",
    );
    await expect(page.getByTestId("comparison-change-volume")).toContainText(
      "No baseline",
    );
    await expect(
      page.getByTestId("comparison-previous-revenue"),
    ).toHaveText("Unavailable");
  });
});

test.describe("Failure analysis", () => {
  test("every source exposes failure metrics, trends, reasons and type availability", async ({
    page,
  }) => {
    for (const source of SOURCES) {
      await openSource(page, source.slug);

      await expect(page.getByTestId("failure-analysis")).toBeVisible();
      const failed = num(
        await page
          .getByTestId("failure-metric-failed-value")
          .getAttribute("data-value"),
      );
      const rate = num(
        await page
          .getByTestId("failure-metric-rate-value")
          .getAttribute("data-value"),
      );
      expect(failed).toBeGreaterThan(0);
      expect(rate).toBeGreaterThan(0);
      expect(rate).toBeLessThanOrEqual(100);

      await expect(page.getByTestId("failure-trend")).toBeVisible();
      await expect(page.getByTestId("failure-reasons")).toHaveCount(0);
      await expect(page.getByTestId("failure-response-codes")).toBeVisible();
      await expect(
        page.getByTestId("transaction-type-analysis"),
      ).toBeVisible();
      expect(
        await page
          .locator('[data-testid^="transaction-type-"][data-count]')
          .count(),
      ).toBeGreaterThan(0);
      expect(
        await page.locator('[data-testid^="failure-code-"]').count(),
      ).toBeGreaterThan(0);

      const failureBars = page.locator(
        '[data-testid^="failure-trend-bars-bar-"]',
      );
      const failureIndex = await failureBars.evaluateAll((bars) =>
        bars.findIndex(
          (bar) => Number(bar.getAttribute("data-value")) > 0,
        ),
      );
      expect(failureIndex).toBeGreaterThanOrEqual(0);
      await failureBars.nth(failureIndex).hover();
      await expect(page.getByRole("tooltip")).toContainText("failed");

      if (source.slug === "mobile-banking") {
        await expect(page.getByTestId("failure-by-type")).toBeVisible();
        await expect(
          page.locator('[data-testid^="failure-type-"]'),
        ).toHaveCount(5);
      } else {
        await expect(page.getByTestId("failure-by-type")).toBeVisible();
        expect(
          await page.locator('[data-testid^="failure-type-"]').count(),
        ).toBeGreaterThan(0);
      }
    }
  });

  test("failure rate uses finalised transactions and comparison uses percentage points", async ({
    page,
  }) => {
    await openSource(page, "mobile-banking");

    const failed = num(
      await page
        .getByTestId("failure-metric-failed-value")
        .getAttribute("data-value"),
    );
    const rate = num(
      await page
        .getByTestId("failure-metric-rate-value")
        .getAttribute("data-value"),
    );

    const status = page.getByTestId("status-distribution");
    const successful = num(
      await status.getByTestId("status-successful").getAttribute("data-value"),
    );
    const pending = num(
      await status.getByTestId("status-pending").getAttribute("data-value"),
    );
    expect(rate).toBeCloseTo((failed / (successful + failed)) * 100, 1);
    expect(rate).not.toBeCloseTo((failed / (successful + failed + pending)) * 100, 1);

    const change = page.getByTestId("failure-change");
    const changeCard = page.getByTestId("failure-metric-change");
    const currentRate = num(
      await changeCard.locator("[data-current-rate]").getAttribute("data-current-rate"),
    );
    const previousRate = num(
      await changeCard
        .locator("[data-previous-rate]")
        .getAttribute("data-previous-rate"),
    );
    await expect(change).toContainText("pp");
    expect(num(await change.getAttribute("data-change"))).toBeCloseTo(
      currentRate - previousRate,
      1,
    );
  });

  test("mobile failure type and failed-record actions scope the transaction table", async ({
    page,
  }) => {
    await openSource(page, "mobile-banking");

    const failedRows = page.getByTestId("failure-type-airtime");
    const expectedFailed = num(await failedRows.getAttribute("data-failed"));
    expect(expectedFailed).toBeGreaterThan(0);

    await page.getByTestId("failure-service-airtime").click();
    const table = page.getByTestId("source-transactions-table");
    await expect(table.getByLabel("Status", { exact: true })).toHaveValue(
      "failed",
    );
    await expect(table.getByLabel("Service", { exact: true })).toHaveValue(
      "airtime",
    );

    const rows = table.locator('[data-testid="source-transaction-row"]');
    expect(await rows.count()).toBeGreaterThan(0);
    for (let index = 0; index < (await rows.count()); index += 1) {
      await expect(rows.nth(index)).toHaveAttribute("data-status", "failed");
      await expect(rows.nth(index)).toHaveAttribute("data-service", "airtime");
    }

    await page.getByRole("button", { name: "View failed transactions" }).click();
    await expect(table.getByLabel("Status", { exact: true })).toHaveValue(
      "failed",
    );
    await expect(table.getByLabel("Service", { exact: true })).toHaveValue(
      "all",
    );

    const allFailedCount = num(
      await page
        .getByTestId("failure-metric-failed-value")
        .getAttribute("data-value"),
    );
    const headerText = await table
      .getByText(/matching transactions/)
      .textContent();
    expect(num(headerText?.match(/[\d,]+/)?.[0].replaceAll(",", "") ?? "0")).toBe(
      allFailedCount,
    );
  });

  test("failure trend switches between volume, rate and value", async ({
    page,
  }) => {
    await openSource(page, "mobile-banking");

    await expect(page.getByTestId("failure-trend-volume")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await page.getByTestId("failure-trend-rate").click();
    await expect(page.getByTestId("failure-trend-rate")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await page.getByTestId("failure-trend-value").click();
    await expect(page.getByTestId("failure-trend-value")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  test("overview failure summary reconciles and links to source investigation", async ({
    page,
  }) => {
    await openOverview(page);

    const summary = page.getByTestId("overview-failure-summary");
    const totalFailed = num(await summary.getAttribute("data-failed"));
    expect(totalFailed).toBeGreaterThan(0);

    let sourceFailed = 0;
    let sourceEligible = 0;
    for (const source of SOURCES) {
      const row = page.getByTestId(`source-widget-${source.slug}`);
      const failed = num(await row.getAttribute("data-failed"));
      const successful = num(await row.getAttribute("data-successful"));
      sourceFailed += failed;
      sourceEligible += successful + failed;
    }
    expect(sourceFailed).toBe(totalFailed);
    await expect(page.getByTestId("status-failed")).toHaveAttribute(
      "data-value",
      String(totalFailed),
    );

    const overallRate = num(
      await page
        .getByTestId("overview-failure-rate")
        .getAttribute("data-value"),
    );
    expect(overallRate).toBeCloseTo((sourceFailed / sourceEligible) * 100, 1);

    const highest = page.getByTestId("overview-highest-failure-source");
    const highestRate = num(await highest.getAttribute("data-rate"));
    expect(highestRate).toBeGreaterThan(0);

    await page.getByTestId("failure-summary-source-baas").click();
    await expect(page).toHaveURL(/\/reports\/transactions\/baas\?from=.+#failure-analysis/);
    await expect(page.getByTestId("failure-analysis")).toBeVisible({
      timeout: 10000,
    });
  });
});
