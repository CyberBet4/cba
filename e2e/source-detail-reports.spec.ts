import { readFile } from "node:fs/promises";

import { expect, test, type Page } from "@playwright/test";

import { openWorkspace, setThemeFromAccountMenu } from "./helpers";

const SOURCES = [
  { slug: "baas", title: "BAAS Transaction Report", label: "BAAS" },
  {
    slug: "mobile-banking",
    title: "Mobile Banking Transaction Report",
    label: "Mobile Banking",
  },
  { slug: "pos", title: "POS Transaction Report", label: "POS" },
  {
    slug: "physical-bank",
    title: "Physical Bank Transaction Report",
    label: "Physical Bank",
  },
] as const;

async function openOverview(page: Page) {
  await openWorkspace(page, "/reports/transactions");
  await expect(page.getByTestId("transaction-overview")).toBeVisible({
    timeout: 8000,
  });
}

async function openSource(page: Page, slug: string) {
  await openWorkspace(page, `/reports/transactions/${slug}`);
  await expect(page.getByTestId("source-detail")).toBeVisible({
    timeout: 8000,
  });
  await expect(page.getByTestId("source-metric-volume")).toBeVisible({
    timeout: 8000,
  });
}

test.describe("Source report navigation", () => {
  test("overview exposes four clickable source widgets and opens the selected report", async ({
    page,
  }) => {
    await openOverview(page);

    await expect(
      page.locator('[data-testid^="source-widget-"]'),
    ).toHaveCount(4);
    await expect(page.getByTestId("source-widget-baas")).toBeVisible();
    await expect(page.getByTestId("source-widget-mobile-banking")).toBeVisible();
    await expect(page.getByTestId("source-widget-pos")).toBeVisible();
    await expect(page.getByTestId("source-widget-physical-bank")).toBeVisible();

    await page.getByTestId("source-widget-mobile-banking").click();
    await expect(page).toHaveURL(
      /\/reports\/transactions\/mobile-banking\?from=.+&to=.+/,
    );
    const detailFrom = await page.getByLabel("From date").inputValue();
    const detailTo = await page.getByLabel("To date").inputValue();
    await expect(
      page.getByRole("heading", {
        name: "Mobile Banking Transaction Report",
      }),
    ).toBeVisible();
    await expect(page.getByTestId("source-detail")).toBeVisible();
    await expect(page.getByTestId("source-metric-value")).toBeVisible();
    await expect(page.getByTestId("source-metric-volume")).toBeVisible();
    await expect(page.getByTestId("source-metric-success-rate")).toBeVisible();
    await expect(page.getByTestId("source-metric-revenue")).toBeVisible();
    await expect(page.getByTestId("source-trend-chart")).toBeVisible();
    await expect(page.getByTestId("source-trend-bars")).toBeVisible();
    await expect(page.getByTestId("status-distribution")).toBeVisible();
    await expect(page.getByTestId("status-pie")).toBeVisible();
    await page.getByTestId("status-pie").hover({ position: { x: 170, y: 70 } });
    await expect(page.getByRole("tooltip")).toContainText("Successful");
    await expect(page.getByTestId("mobile-service-contribution")).toBeVisible();
    await expect(page.getByTestId("mobile-banking-services")).toBeVisible();
    await expect(
      page
        .getByTestId("mobile-banking-services")
        .getByRole("columnheader", { name: /Success rate/i }),
    ).toBeVisible();
    await expect(
      page.getByTestId("mobile-banking-services").getByText(/% fail/),
    ).toHaveCount(0);
    const successBars = page.locator(
      '[data-testid^="mobile-service-success-bar-"]',
    );
    await expect(successBars).toHaveCount(5);
    const barValues = await successBars.evaluateAll((bars) =>
      bars.map((bar) => ({
        value: Number(bar.getAttribute("data-value")),
        tone: bar.getAttribute("data-tone"),
      })),
    );
    for (const bar of barValues) {
      expect(bar.tone).toBe(
        bar.value < 50 ? "red" : bar.value < 70 ? "yellow" : "green",
      );
    }
    await expect(
      page.getByTestId("source-financial-performance"),
    ).toBeVisible();
    await expect(page.getByTestId("source-transactions-table")).toBeVisible();

    const rows = page.locator('[data-testid="source-transaction-row"]');
    for (let index = 0; index < (await rows.count()); index += 1) {
      await expect(rows.nth(index)).toHaveAttribute(
        "data-source",
        "mobile-banking",
      );
    }

    await expect(
      page.getByRole("navigation", { name: "Breadcrumb" }),
    ).toContainText("Transaction Reports");

    await page.getByRole("link", { name: "Back to Transaction Reports" }).click();
    await expect(
      page.getByRole("heading", { name: "Transaction Reports" }),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/reports\/transactions\?from=.+&to=.+/);
    await expect(page.getByLabel("From date")).toHaveValue(detailFrom);
    await expect(page.getByLabel("To date")).toHaveValue(detailTo);
  });

  test("all source routes render only their own transactions", async ({
    page,
  }) => {
    for (const source of SOURCES) {
      await openSource(page, source.slug);

      await expect(
        page.getByRole("heading", { name: source.title }),
      ).toBeVisible();

      const rows = page.locator('[data-testid="source-transaction-row"]');
      expect(await rows.count()).toBeGreaterThan(0);

      for (let index = 0; index < (await rows.count()); index += 1) {
        await expect(rows.nth(index)).toHaveAttribute(
          "data-source",
          source.slug,
        );
      }

      const successBar = page.getByTestId("source-metric-success-rate-bar");
      await expect(successBar).toBeVisible();
      const barRate = Number(await successBar.getAttribute("data-value"));
      const expectedRate =
        Number(
          await page
            .getByTestId("source-metric-success-rate-value")
            .getAttribute("data-value"),
        ) * 100;
      expect(barRate).toBeCloseTo(expectedRate, 1);
      await expect(successBar).toHaveAttribute(
        "data-tone",
        barRate < 50 ? "red" : barRate < 70 ? "yellow" : "green",
      );

      if (source.slug === "mobile-banking") {
        await expect(
          page.getByTestId("mobile-banking-services"),
        ).toBeVisible();
        await expect(
          page.getByTestId("source-metric-revenue-value"),
        ).toHaveAttribute("data-available", "true");
        await expect(
          page.getByTestId("source-financial-performance"),
        ).toBeVisible();
        await expect(page.getByTestId("failure-by-type")).toBeVisible();
      } else {
        await expect(page.getByTestId("mobile-banking-services")).toHaveCount(0);
        await expect(
          page.getByTestId("source-breakdown-pending"),
        ).toHaveCount(0);
        await expect(
          page.getByTestId("transaction-type-analysis"),
        ).toBeVisible();
        await expect(page.getByTestId("failure-by-type")).toBeVisible();
        await expect(
          page.getByTestId("failure-response-codes"),
        ).toBeVisible();
        await expect(page.getByTestId("failure-reasons")).toHaveCount(0);

        if (source.slug === "baas") {
          await expect(
            page.getByTestId("source-metric-revenue-value"),
          ).toHaveAttribute("data-available", "true");
          await expect(
            page.getByTestId("source-financial-performance"),
          ).toBeVisible();
        } else {
          await expect(
            page.getByTestId("source-metric-revenue-value"),
          ).toHaveAttribute("data-available", "false");
          await expect(
            page.getByTestId("source-financial-performance"),
          ).toHaveCount(0);
        }
      }
    }
  });

  test("source reports show only their supported transaction types", async ({
    page,
  }) => {
    const expected: Record<string, string[]> = {
      baas: ["Interbank Transfer", "BaaS Collection"],
      "mobile-banking": [
        "Airtime",
        "Data",
        "Bill Payments",
        "Transfers",
        "Other Services",
      ],
      pos: ["POS Withdrawal", "POS Purchase"],
      "physical-bank": [
        "Cash Withdrawal",
        "Cash Deposit",
        "Interbank Transfer",
      ],
    };

    for (const [source, labels] of Object.entries(expected)) {
      await openSource(page, source);
      const card = page.getByTestId("transaction-type-analysis");
      await expect(card).toBeVisible();
      let seen = 0;
      for (const label of labels) {
        if (
          (await card
            .locator("tbody")
            .getByText(label, { exact: true })
            .count()) > 0
        ) {
          seen += 1;
        }
      }
      expect(seen).toBeGreaterThan(0);
    }

    await openSource(page, "pos");
    await expect(
      page
        .getByTestId("transaction-type-analysis")
        .locator("tbody")
        .getByText("Airtime", { exact: true }),
    ).toHaveCount(0);
  });

  test("POS detail states terminal reporting is unavailable without inventing data", async ({
    page,
  }) => {
    await openSource(page, "pos");

    await expect(
      page.getByRole("heading", { name: "POS Transaction Report" }),
    ).toBeVisible();
    await expect(
      page.getByText("Pending discovery", { exact: true }).first(),
    ).toBeVisible();
    await expect(page.getByTestId("source-breakdown-pending")).toHaveCount(0);
    await expect(
      page.getByTestId("source-financial-performance"),
    ).toHaveCount(0);
    await expect(
      page.getByTestId("transaction-type-analysis"),
    ).toBeVisible();
    await expect(page.getByTestId("failure-by-type")).toBeVisible();
    await expect(page.getByTestId("failure-response-codes")).toBeVisible();
    await expect(page.getByTestId("failure-reasons")).toHaveCount(0);
    await expect(page.getByTestId("mobile-banking-services")).toHaveCount(0);
  });
});

test.describe("Source detail filters and states", () => {
  test("service and status breakdown filters scope the transaction table", async ({
    page,
  }) => {
    await openSource(page, "mobile-banking");

    const table = page.getByTestId("source-transactions-table");
    const rows = table.locator('[data-testid="source-transaction-row"]');
    const initialRows = await rows.count();
    expect(initialRows).toBeGreaterThan(0);

    await page.getByTestId("select-service-airtime").click();
    await expect(table.getByLabel("Service", { exact: true })).toHaveValue(
      "airtime",
    );

    for (let index = 0; index < (await rows.count()); index += 1) {
      await expect(rows.nth(index)).toHaveAttribute("data-service", "airtime");
    }

    const airtimeRows = await rows.count();
    expect(airtimeRows).toBeGreaterThan(0);

    await page.getByTestId("status-filter-failed").click();
    await expect(table.getByLabel("Status", { exact: true })).toHaveValue(
      "failed",
    );
    await expect(page.getByTestId("status-filter-failed")).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    for (let index = 0; index < (await rows.count()); index += 1) {
      await expect(rows.nth(index)).toHaveAttribute("data-status", "failed");
      await expect(rows.nth(index)).toHaveAttribute("data-service", "airtime");
    }

    await table.getByRole("button", { name: "Clear filters" }).click();
    await expect(table.getByLabel("Status", { exact: true })).toHaveValue("all");
    await expect(table.getByLabel("Service", { exact: true })).toHaveValue(
      "all",
    );
    await expect(rows).toHaveCount(10);
  });

  test("date filters update summary, trend and records; empty state is honest", async ({
    page,
  }) => {
    await openSource(page, "mobile-banking");

    const initialVolume = Number(
      await page
        .getByTestId("source-metric-volume-value")
        .getAttribute("data-value"),
    );
    expect(initialVolume).toBeGreaterThan(0);

    const toDate = await page.getByLabel("To date").inputValue();
    await page.getByLabel("From date").fill(toDate);
    await page.getByRole("button", { name: "Apply dates" }).click();
    await expect(page.getByTestId("source-detail-loading")).toHaveCount(0, {
      timeout: 8000,
    });

    const singleDayVolume = Number(
      await page
        .getByTestId("source-metric-volume-value")
        .getAttribute("data-value"),
    );
    expect(singleDayVolume).toBeGreaterThan(0);
    expect(singleDayVolume).toBeLessThan(initialVolume);
    await expect(page.getByTestId("source-trend-chart")).toBeVisible();

    await page.getByLabel("From date").fill("2099-01-01");
    await page.getByLabel("To date").fill("2099-01-02");
    await page.getByRole("button", { name: "Apply dates" }).click();
    await expect(page.getByTestId("source-detail-loading")).toHaveCount(0, {
      timeout: 8000,
    });

    await expect(
      page.getByTestId("source-metric-volume-value"),
    ).toHaveAttribute("data-value", "0");
    await expect(
      page.getByText("No transactions in this reporting period"),
    ).toBeVisible();
    await expect(
      page.getByText("No transactions match these filters"),
    ).toBeVisible();
    await expect(
      page.getByTestId("source-metric-revenue-value"),
    ).toHaveAttribute("data-available", "false");
  });

  test("validates the date range and switches trend metric", async ({
    page,
  }) => {
    await openSource(page, "mobile-banking");

    await expect(page.getByTestId("trend-volume")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await page.getByTestId("trend-value").click();
    await expect(page.getByTestId("trend-value")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(page.getByText(/Bars: daily transaction value/)).toBeVisible();

    await page.getByLabel("From date").fill("2026-12-20");
    await page.getByLabel("To date").fill("2026-12-01");
    await page.getByRole("button", { name: "Apply dates" }).click();
    await expect(
      page.getByText("The start date must be on or before the end date."),
    ).toBeVisible();
    await expect(page.getByTestId("source-detail")).toBeVisible();
  });

  test("exports the filtered records from the source table", async ({ page }) => {
    await openSource(page, "mobile-banking");
    await page.getByTestId("select-service-airtime").click();

    const table = page.getByTestId("source-transactions-table");
    const matchingText = await table
      .getByText(/matching transactions/)
      .textContent();
    const count = Number(matchingText?.match(/[\d,]+/)?.[0].replaceAll(",", ""));

    const downloadPromise = page.waitForEvent("download");
    await page.getByTestId("export-source-transactions").click();
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toMatch(
      /^cba-transactions-\d{4}-\d{2}-\d{2}\.csv$/,
    );
    const path = await download.path();
    expect(path).toBeTruthy();
    const csv = await readFile(path!, "utf8");
    const lines = csv.split("\r\n");

    expect(lines).toHaveLength(count + 1);
    expect(csv).toContain("Mobile Banking,Airtime");
    expect(csv).not.toContain("Mobile Banking,Data");
  });
});

test.describe("Source detail responsive and theme behaviour", () => {
  test("renders in dark theme", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await openSource(page, "mobile-banking");
    await setThemeFromAccountMenu(page, "Dark");

    await expect(page.locator("html")).toHaveClass(/dark/);
    await expect(page.getByTestId("source-metric-value")).toBeVisible();
    await expect(page.getByTestId("source-trend-chart")).toBeVisible();
    await expect(page.getByTestId("failure-analysis")).toBeVisible();
    await expect(page.getByTestId("failure-trend-bars")).toBeVisible();
    await expect(page.getByTestId("source-transactions-table")).toBeVisible();
  });

  test("keeps the source detail inside a 320px viewport", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await openSource(page, "mobile-banking");

    const hasPageOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(hasPageOverflow).toBe(false);

    await expect(page.getByLabel("From date")).toBeVisible();
    await expect(page.getByRole("button", { name: "Apply dates" })).toBeVisible();

    const tableScroller = page
      .getByTestId("source-transactions-table")
      .locator("div.overflow-x-auto")
      .first();
    await expect(tableScroller).toBeVisible();
    expect(
      await tableScroller.evaluate(
        (element) => element.scrollWidth > element.clientWidth,
      ),
    ).toBe(true);
  });
});
