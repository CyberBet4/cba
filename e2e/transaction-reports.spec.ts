import { expect, test, type Page } from "@playwright/test";

import { openWorkspace, setThemeFromAccountMenu } from "./helpers";

async function openReports(page: Page) {
  await openWorkspace(page, "/reports/transactions");
  await expect(
    page.getByRole("heading", { name: "Transaction Reports" }),
  ).toBeVisible();
  await expect(
    page.getByTestId("transaction-overview"),
  ).toBeVisible({ timeout: 8000 });
}

async function applyFilters(page: Page) {
  await page.getByRole("button", { name: "Apply filters" }).click();
  await expect(
    page.getByTestId("transaction-overview"),
  ).toBeVisible({ timeout: 8000 });
}

async function readReportMetrics(page: Page) {
  return page.evaluate(() => {
    const numeric = (testId: string) =>
      Number(
        document
          .querySelector(`[data-testid="${testId}"]`)
          ?.getAttribute("data-value") ?? 0,
      );
    const statusCount = (status: string) =>
      Number(
        document
          .querySelector(`[data-testid="status-${status}"]`)
          ?.getAttribute("data-value") ?? 0,
      );
    const sourceRows = [
      ...document.querySelectorAll<HTMLElement>(
        '[data-testid^="source-widget-"]',
      ),
    ].map((row) => ({
      count: Number(row.dataset.count ?? 0),
      successful: Number(row.dataset.successful ?? 0),
      pending: Number(row.dataset.pending ?? 0),
      failed: Number(row.dataset.failed ?? 0),
    }));

    return {
      total: numeric("metric-total"),
      successful: statusCount("successful"),
      pending: statusCount("pending"),
      failed: statusCount("failed"),
      disputes: numeric("metric-disputes"),
      sourceRows,
      sourceTotal: sourceRows.reduce((sum, row) => sum + row.count, 0),
    };
  });
}

test.describe("Transaction Reports", () => {
  test.beforeEach(async ({ page }) => {
    await openReports(page);
  });

  test("renders reconciled overview metrics, analytics and source totals", async ({
    page,
  }) => {
    await expect(
      page.getByTestId("metric-total"),
    ).toBeVisible();
    await expect(page.getByTestId("source-count-chart")).toHaveCount(0);
    await expect(page.getByTestId("source-value-chart")).toHaveCount(0);
    await expect(page.getByTestId("status-distribution")).toBeVisible();
    await expect(page.getByTestId("transaction-trends-bar-chart")).toBeVisible();

    const metrics = await readReportMetrics(page);
    expect(metrics.total).toBeGreaterThan(0);
    expect(metrics.successful + metrics.pending + metrics.failed).toBe(
      metrics.total,
    );
    expect(
      metrics.sourceRows.reduce((sum, row) => sum + row.count, 0),
    ).toBe(metrics.total);
    expect(metrics.sourceTotal).toBe(metrics.total);
  });

  test("hourly activity shows hour counts and a type drill-down", async ({
    page,
  }) => {
    await expect(page.getByTestId("hourly-activity")).toBeVisible();
    const bars = page.locator(
      '[data-testid^="hourly-activity-chart-bar-"]',
    );
    expect(await bars.count()).toBe(24);

    const firstActiveIndex = await bars.evaluateAll((elements) =>
      elements.findIndex((element) => Number(element.getAttribute("data-value")) > 0),
    );
    expect(firstActiveIndex).toBeGreaterThanOrEqual(0);
    const activeBar = bars.nth(firstActiveIndex);
    await activeBar.hover();
    await expect(page.getByRole("tooltip")).toContainText("transactions");

    await activeBar.click();
    const breakdown = page.getByTestId("hourly-type-breakdown");
    await expect(breakdown).toBeVisible();
    expect(await breakdown.locator("li").count()).toBeGreaterThan(0);

    await page.getByLabel("Source", { exact: true }).selectOption("baas");
    await page.getByRole("button", { name: "Apply filters" }).click();
    await expect(page.getByTestId("hourly-activity")).toBeVisible({
      timeout: 8000,
    });

    const baasBars = page.locator(
      '[data-testid^="hourly-activity-chart-bar-"]',
    );
    const baasActiveIndex = await baasBars.evaluateAll((elements) =>
      elements.findIndex((element) => Number(element.getAttribute("data-value")) > 0),
    );
    expect(baasActiveIndex).toBeGreaterThanOrEqual(0);
    await baasBars.nth(baasActiveIndex).click();
    await expect(page.getByTestId("hourly-type-breakdown")).toContainText(
      /Interbank Transfer|BaaS Collection/,
    );
  });

  test("uses prominent overview KPIs, channel sections and a full-width volume chart", async ({
    page,
  }) => {
    await expect(page.getByTestId("metric-total")).toBeVisible();
    await expect(page.getByTestId("metric-successful")).toBeVisible();
    await expect(page.getByTestId("metric-value")).toBeVisible();
    await expect(page.getByTestId("metric-disputes")).toBeVisible();

    // Failed/pending and disputed amount remain outside the initial KPI row.
    await expect(page.getByTestId("metric-pending")).toHaveCount(0);
    await expect(page.getByTestId("metric-failed")).toHaveCount(0);
    await expect(page.getByTestId("metric-disputed-value")).toHaveCount(0);

    const metrics = await readReportMetrics(page);
    await expect(page.getByTestId("metric-successful")).toHaveAttribute(
      "data-value",
      String(metrics.successful),
    );

    // Simplified filters only: dates and source.
    await expect(page.getByLabel("Service or activity")).toHaveCount(0);
    await expect(page.getByLabel("Status", { exact: true })).toHaveCount(0);
    await expect(page.getByLabel("Transaction reference")).toHaveCount(0);
    await expect(page.getByLabel("Account or customer")).toHaveCount(0);
    const channelTotals = await page.evaluate(() => {
      const widgets = [
        ...document.querySelectorAll<HTMLElement>(
          '[data-testid^="source-widget-"]',
        ),
      ];
      return {
        disputed: widgets.reduce(
          (sum, widget) => sum + Number(widget.dataset.disputed ?? 0),
          0,
        ),
        disputedMinor: widgets.reduce(
          (sum, widget) => sum + Number(widget.dataset.disputedMinor ?? 0),
          0,
        ),
      };
    });
    expect(metrics.disputes).toBeGreaterThan(0);
    expect(channelTotals.disputed).toBe(metrics.disputes);
    expect(channelTotals.disputedMinor).toBeGreaterThan(0);

    await expect(page.getByTestId("source-widget-baas")).toContainText(
      "Disputed transactions",
    );
    await expect(page.getByTestId("source-widget-mobile-banking")).toContainText(
      "Successful",
    );

    const chart = page.getByTestId("transaction-trends-bar-chart");
    await expect(chart).toBeVisible();
    const box = await chart.boundingBox();
    expect(box?.width ?? 0).toBeGreaterThan(700);
    const groups = page.locator('[data-testid^="transaction-trends-bars-group-"]');
    expect(await groups.count()).toBeGreaterThan(0);
    const firstGroupBars = groups.first().locator("rect[data-series]");
    await expect(firstGroupBars).toHaveCount(4);
    const sourceIds = await firstGroupBars.evaluateAll((bars) =>
      bars.map((bar) => bar.getAttribute("data-series")),
    );
    expect(sourceIds).toEqual([
      "baas",
      "mobile-banking",
      "pos",
      "physical-bank",
    ]);

    await firstGroupBars.first().hover();
    const tooltip = page.getByRole("tooltip");
    await expect(tooltip).toBeVisible();
    await expect(tooltip).toContainText("BAAS");
    await expect(tooltip).toContainText("transactions");
  });

  test("status pie tooltip shows per-channel status counts", async ({ page }) => {
    await expect(page.getByTestId("status-pie")).toBeVisible();
    await page.getByTestId("status-pie").hover({ position: { x: 170, y: 70 } });

    const tooltip = page.getByRole("tooltip");
    await expect(tooltip).toBeVisible();
    await expect(tooltip).toContainText("Successful");
    await expect(tooltip).toContainText("BAAS:");
    await expect(tooltip).toContainText("Mobile Banking:");
    await expect(tooltip).toContainText("POS:");
    await expect(tooltip).toContainText("Physical Bank:");
    await expect(tooltip).toContainText("%");
  });

  test("status pie reflects the source filter", async ({ page }) => {
    await page.getByLabel("Source", { exact: true }).selectOption("baas");
    await page.getByRole("button", { name: "Apply filters" }).click();
    await expect(page.getByTestId("transaction-overview")).toBeVisible({
      timeout: 8000,
    });

    await page.getByTestId("status-pie").hover({ position: { x: 170, y: 70 } });
    const tooltip = page.getByRole("tooltip");
    await expect(tooltip).toContainText("BAAS:");
    await expect(tooltip).toContainText("Mobile Banking: 0");
    await expect(tooltip).toContainText("POS: 0");
    await expect(tooltip).toContainText("Physical Bank: 0");
  });

  test("renders reconciled dispute resolution metrics, status pie and channel breakdown", async ({
    page,
  }) => {
    await expect(
      page.getByTestId("dispute-resolution-analysis"),
    ).toBeVisible();

    const total = Number(
      await page.getByTestId("dispute-kpi-total").getAttribute("data-value"),
    );
    const open = Number(
      await page.getByTestId("dispute-kpi-open").getAttribute("data-value"),
    );
    const resolved = Number(
      await page.getByTestId("dispute-kpi-resolved").getAttribute("data-value"),
    );
    const rate = Number(
      await page.getByTestId("dispute-kpi-rate").getAttribute("data-value"),
    );
    expect(total).toBeGreaterThan(0);
    expect(open + resolved).toBe(total);
    expect(rate).toBeCloseTo((resolved / total) * 100, 1);
    await expect(page.getByTestId("dispute-kpi-rate")).toBeVisible();

    let channelTotal = 0;
    let channelOpen = 0;
    let channelResolved = 0;
    for (const source of ["baas", "mobile-banking", "pos", "physical-bank"]) {
      const row = page.getByTestId(`dispute-channel-${source}`);
      channelTotal += Number(await row.getAttribute("data-total"));
      channelOpen += Number(await row.getAttribute("data-open"));
      channelResolved += Number(await row.getAttribute("data-resolved"));
    }
    expect(channelTotal).toBe(total);
    expect(channelOpen).toBe(open);
    expect(channelResolved).toBe(resolved);

    await expect(page.getByTestId("dispute-status-pie")).toBeVisible();
    await page.getByTestId("dispute-status-pie").hover({
      position: { x: 170, y: 70 },
    });
    const tooltip = page.getByRole("tooltip");
    await expect(tooltip).toBeVisible();
    await expect(tooltip).toContainText(/Open|Resolved/);
    await expect(tooltip).toContainText("disputes");
    await expect(tooltip).toContainText("%");
  });

  test("dispute resolution trend tooltips break down by channel", async ({
    page,
  }) => {
    const openBar = page
      .locator(
        '[data-testid^="dispute-resolution-bars-bar-"][data-series="open"]:not([data-value="0"])',
      )
      .first();
    await expect(openBar).toBeVisible();
    await openBar.hover();
    let tooltip = page.getByRole("tooltip");
    await expect(tooltip).toContainText("Open");
    await expect(tooltip).toContainText("BAAS:");
    await expect(tooltip).toContainText("Mobile Banking:");
    await expect(tooltip).toContainText("POS:");
    await expect(tooltip).toContainText("Physical Bank:");
    await expect(tooltip).toContainText("Total Open:");

    const resolvedBar = page
      .locator(
        '[data-testid^="dispute-resolution-bars-bar-"][data-series="resolved"]:not([data-value="0"])',
      )
      .first();
    await resolvedBar.hover();
    tooltip = page.getByRole("tooltip");
    await expect(tooltip).toContainText("Resolved");
    await expect(tooltip).toContainText("Total Resolved:");

    await expect(
      page.getByTestId("dispute-channel-baas").getByRole("link"),
    ).toHaveAttribute("href", /\/reports\/disputes\?from=.+channel=api/);
  });

  test("places resolution trend and status breakdown side by side", async ({
    page,
  }) => {
    const trend = await page
      .getByTestId("dispute-resolution-trend")
      .boundingBox();
    const status = await page.getByTestId("status-distribution").boundingBox();
    expect(trend).not.toBeNull();
    expect(status).not.toBeNull();
    expect(Math.abs((trend?.y ?? 0) - (status?.y ?? 0))).toBeLessThan(2);
    expect(
      Math.abs((trend?.height ?? 0) - (status?.height ?? 0)),
    ).toBeLessThan(2);
    expect((trend?.width ?? 0) / (status?.width ?? 1)).toBeGreaterThan(1.5);
  });

  test("applies the source filter to metrics, channel sections and chart", async ({
    page,
  }) => {
    await page.getByLabel("Source", { exact: true }).selectOption("baas");
    await page.getByRole("button", { name: "Apply filters" }).click();
    await expect(page.getByTestId("report-loading")).toBeVisible();
    await expect(
      page.getByTestId("transaction-overview"),
    ).toBeVisible({ timeout: 8000 });

    const metrics = await readReportMetrics(page);
    const baas = metrics.sourceRows[0];
    expect(baas.count).toBeGreaterThan(0);
    expect(metrics.total).toBe(baas.count);
    expect(metrics.sourceRows[1].count).toBe(0);
    expect(metrics.sourceRows[2].count).toBe(0);
    expect(metrics.sourceTotal).toBe(metrics.total);

    const nonBaasBars = page.locator(
      '[data-testid^="trend-bar-"] rect[data-source]:not([data-source="baas"])',
    );
    for (let index = 0; index < (await nonBaasBars.count()); index += 1) {
      await expect(nonBaasBars.nth(index)).toHaveAttribute("data-count", "0");
    }
  });

  test("shows an honest empty state for an empty date range", async ({
    page,
  }) => {
    await page.getByLabel("From date").fill("2099-01-01");
    await page.getByLabel("To date").fill("2099-01-02");
    await applyFilters(page);

    await expect(page.getByTestId("metric-total")).toHaveAttribute(
      "data-value",
      "0",
    );
    await expect(
      page
        .getByTestId("transaction-trends-bar-chart")
        .getByText("No data in this period."),
    ).toBeVisible();

    await page.getByRole("button", { name: "Reset", exact: true }).click();
    await expect(
      page.getByTestId("transaction-overview"),
    ).toBeVisible({ timeout: 8000 });
    await expect(page.getByTestId("metric-total")).not.toHaveAttribute(
      "data-value",
      "0",
    );
  });

  test("validates the date range", async ({ page }) => {
    await page.getByLabel("From date").fill("2026-12-20");
    await page.getByLabel("To date").fill("2026-12-01");
    await page.getByRole("button", { name: "Apply filters" }).click();

    await expect(
      page.getByText("The start date must be on or before the end date."),
    ).toBeVisible();
    await expect(page.getByTestId("transaction-overview")).toBeVisible();
  });

  test("renders analytics and chart in dark theme", async ({ page }) => {
    await setThemeFromAccountMenu(page, "Dark");
    await expect(page.locator("html")).toHaveClass(/dark/);
    await expect(page.getByTestId("transaction-overview")).toBeVisible();
    await expect(page.getByTestId("transaction-trends-bar-chart")).toBeVisible();
    await expect(page.getByTestId("overview-period-comparison")).toBeVisible();
    await expect(page.getByTestId("overview-failure-summary")).toBeVisible();
  });

  test("expands distinct financial measures with category breakdowns", async ({
    page,
  }) => {
    await expect(page.getByTestId("financial-summary")).toBeVisible();

    const financials = await page.evaluate(() => {
      const read = (id: string) => {
        const element = document.querySelector<HTMLElement>(
          `[data-testid="financial-${id}"]`,
        );
        return {
          available: element?.dataset.available === "true",
          value: Number(element?.dataset.valueMinor ?? 0),
        };
      };
      const breakdown = (metric: string, category: string) =>
        Number(
          document.querySelector<HTMLElement>(
            `[data-testid="financial-breakdown-${metric}-${category}"]`,
          )?.dataset.valueMinor ?? 0,
        );
      const transactionValue = [
        ...document.querySelectorAll<HTMLElement>(
          '[data-testid^="source-widget-"]',
        ),
      ].reduce((sum, row) => sum + Number(row.dataset.valueMinor ?? 0), 0);

      return {
        revenue: read("revenue"),
        commissions: read("commissions"),
        fees: read("fees"),
        costs: read("provider-costs"),
        transactionValue,
        revenueBreakdown: {
          transfers: breakdown("revenue", "transfers"),
          baas: breakdown("revenue", "baas"),
        },
        commissionBreakdown: {
          airtime: breakdown("commissions", "airtime"),
          data: breakdown("commissions", "data"),
          bills: breakdown("commissions", "bill-payments"),
        },
        feeBreakdown: breakdown("fees", "transfers"),
        costBreakdown: {
          airtime: breakdown("provider-costs", "airtime"),
          data: breakdown("provider-costs", "data"),
          bills: breakdown("provider-costs", "bill-payments"),
        },
      };
    });

    expect(financials.revenue.available).toBe(true);
    expect(financials.commissions.available).toBe(true);
    expect(financials.fees.available).toBe(true);
    expect(financials.costs.available).toBe(true);
    expect(financials.revenue.value).toBeGreaterThan(0);
    expect(financials.revenue.value).not.toBe(financials.transactionValue);

    expect(
      financials.revenueBreakdown.transfers + financials.revenueBreakdown.baas,
    ).toBe(financials.revenue.value);
    expect(
      financials.commissionBreakdown.airtime +
        financials.commissionBreakdown.data +
        financials.commissionBreakdown.bills,
    ).toBe(financials.commissions.value);
    expect(financials.feeBreakdown).toBe(financials.fees.value);
    expect(
      financials.costBreakdown.airtime +
        financials.costBreakdown.data +
        financials.costBreakdown.bills,
    ).toBe(financials.costs.value);

    await expect(
      page.getByText(
        "Money received from transfers, loans and BAAS system activities.",
      ),
    ).toBeVisible();
    await expect(
      page.getByText(
        "Income earned by PayRep from airtime, data and bill payment services.",
      ),
    ).toBeVisible();
    await expect(
      page.getByText("Transaction fees charged on transfers."),
    ).toBeVisible();
    await expect(page.getByTestId("financial-gross-profit")).toHaveCount(0);
  });

  test("removes Mobile Banking services and other overview-only sections", async ({
    page,
  }) => {
    await expect(page.getByTestId("mobile-banking-services")).toHaveCount(0);
    await expect(page.getByTestId("source-comparison")).toHaveCount(0);
    await expect(page.getByTestId("pending-source-baas")).toHaveCount(0);
    await expect(page.getByTestId("pending-source-pos")).toHaveCount(0);
    await expect(
      page.getByTestId("pending-source-physical-bank"),
    ).toHaveCount(0);
    await expect(page.getByText("Pending discovery", { exact: true })).toHaveCount(0);
    await expect(page.getByTestId("transactions-table")).toHaveCount(0);
    await expect(page.getByTestId("export-transactions")).toHaveCount(0);
    await expect(page.getByText("Consolidated transactions")).toHaveCount(0);
  });

  test("filters a single source and clears the scope", async ({ page }) => {
    const metrics = await readReportMetrics(page);
    const baasCount = Number(
      await page.getByTestId("source-widget-baas").getAttribute("data-count"),
    );

    await page.getByLabel("Source", { exact: true }).selectOption("baas");
    await page.getByRole("button", { name: "Apply filters" }).click();
    await expect(
      page.getByTestId("transaction-overview"),
    ).toBeVisible({ timeout: 8000 });

    await expect(page.getByLabel("Source", { exact: true })).toHaveValue("baas");
    await expect(page.getByTestId("source-scope")).toContainText(
      "Source drill-down: BAAS",
    );
    await expect(page.getByTestId("metric-total")).toHaveAttribute(
      "data-value",
      String(baasCount),
    );
    expect(baasCount).toBeLessThan(metrics.total);

    await page.getByRole("button", { name: "Clear source scope" }).click();
    await expect(
      page.getByTestId("transaction-overview"),
    ).toBeVisible({ timeout: 8000 });
    await expect(page.getByTestId("source-scope")).toHaveCount(0);
    await expect(page.getByLabel("Source", { exact: true })).toHaveValue("all");
  });
});

test.describe("Transaction Reports on a narrow viewport", () => {
  test.use({ viewport: { width: 320, height: 720 } });

  test("keeps the page and chart inside the viewport", async ({ page }) => {
    await openReports(page);

    const hasPageOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(hasPageOverflow).toBe(false);

    await expect(page.getByLabel("From date")).toBeVisible();
    await expect(page.getByRole("button", { name: "Apply filters" })).toBeVisible();

    await expect(
      page.getByTestId("transaction-trends-bar-chart"),
    ).toBeVisible();
    await expect(page.getByTestId("transactions-table")).toHaveCount(0);

    const trendBox = await page
      .getByTestId("dispute-resolution-trend")
      .boundingBox();
    const statusBox = await page
      .getByTestId("status-distribution")
      .boundingBox();
    expect(statusBox?.y ?? 0).toBeGreaterThan(
      (trendBox?.y ?? 0) + (trendBox?.height ?? 0),
    );
  });
});
