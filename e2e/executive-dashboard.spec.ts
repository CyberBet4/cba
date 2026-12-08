import { expect, test } from "@playwright/test";

import { openWorkspace } from "./helpers";

async function openDashboard(page: import("@playwright/test").Page) {
  await openWorkspace(page, "/overview");
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await expect(page.getByTestId("dashboard-kpi-transactions")).toBeVisible({
    timeout: 10000,
  });
}

test.describe("Executive dashboard", () => {
  test("renders the compact platform overview and requested widgets", async ({
    page,
  }) => {
    await openDashboard(page);

    for (const id of [
      "dashboard-kpi-transactions",
      "dashboard-kpi-successful",
      "dashboard-kpi-value",
      "dashboard-kpi-customers",
      "dashboard-kpi-accounts",
      "dashboard-kpi-commissions",
    ]) {
      await expect(page.getByTestId(id)).toBeVisible();
    }
    expect(
      Number(
        await page
          .getByTestId("dashboard-kpi-transactions")
          .getAttribute("data-value"),
      ),
    ).toBeGreaterThan(0);
    await expect(page.getByTestId("dashboard-kpi-transactions-change")).toBeVisible();

    const activity = page.getByTestId("dashboard-activity-chart-card");
    const status = page.getByTestId("dashboard-transaction-status");
    await expect(activity).toBeVisible();
    await expect(status).toBeVisible();
    await expect(status.getByTestId("reporting-status-pie")).toBeVisible();
    const activityBox = await activity.boundingBox();
    const statusBox = await status.boundingBox();
    expect(
      Math.abs((activityBox?.height ?? 0) - (statusBox?.height ?? 0)),
    ).toBeLessThan(2);

    for (const channel of ["mobile-banking", "baas", "pos", "physical-bank"]) {
      await expect(page.getByTestId(`dashboard-channel-${channel}`)).toBeVisible();
    }

    const customers = page.getByTestId("dashboard-customers");
    await expect(customers.getByTestId("dashboard-customers-pie")).toBeVisible();
    await expect(customers.getByTestId("dashboard-customers-registered")).toContainText(
      "%",
    );
    await expect(
      customers.getByTestId("dashboard-customers-onboarding"),
    ).toContainText("%");
    await expect(page.getByTestId("dashboard-accounts")).toBeVisible();
    await expect(page.getByTestId("dashboard-disputes")).toBeVisible();

    await expect(page.getByTestId("dashboard-mobile-app")).toHaveCount(0);
    await expect(page.getByTestId("dashboard-financials")).toHaveCount(0);
    await expect(page.getByTestId("dashboard-alerts")).toHaveCount(0);
  });

  test("header date button opens a two-month range calendar", async ({ page }) => {
    await openDashboard(page);

    const before = Number(
      await page
        .getByTestId("dashboard-kpi-transactions")
        .getAttribute("data-value"),
    );
    const trigger = page.getByTestId("dashboard-date-range-button");
    await expect(trigger.locator("svg.lucide-chevron-down")).toBeVisible();
    await trigger.click();
    await expect(page.getByTestId("dashboard-date-range-popover")).toBeVisible();

    const dayCells = page.locator(
      '[data-testid^="dashboard-calendar-"][data-date]',
    );
    await expect(dayCells).toHaveCount(84);

    const presetButtons = ["Today", "Last 7 days", "Last 30 days", "Last 90 days"].map(
      (label) => page.getByRole("button", { name: label, exact: true }),
    );
    const widths: number[] = [];
    for (const preset of presetButtons) {
      await expect(preset).toBeVisible();
      const box = await preset.boundingBox();
      widths.push(box?.width ?? 0);
    }
    expect(Math.max(...widths) - Math.min(...widths)).toBeLessThan(1);

    await page.getByRole("button", { name: "Last 30 days", exact: true }).click();
    expect(
      await dayCells.evaluateAll((elements) =>
        elements.some((element) => element.className.includes("bg-primary/15")),
      ),
    ).toBe(true);

    await page.getByRole("button", { name: "Last 7 days", exact: true }).click();
    await page.getByRole("button", { name: "Apply period", exact: true }).click();
    await expect(page.getByTestId("dashboard-date-range-popover")).toBeHidden();

    await expect
      .poll(async () =>
        Number(
          await page
            .getByTestId("dashboard-kpi-transactions")
            .getAttribute("data-value"),
        ),
      )
      .toBeLessThan(before);
  });

  test("executive dashboard stays inside a 320px viewport", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await openDashboard(page);

    const hasOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(hasOverflow).toBe(false);
    await expect(page.getByTestId("dashboard-date-range-button")).toBeVisible();
    await expect(page.getByTestId("dashboard-activity-chart-card")).toBeVisible();
    await expect(page.getByTestId("dashboard-customers")).toBeVisible();
  });
});
