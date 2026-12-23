import { expect, test, type Locator, type Page } from "@playwright/test";

import { openWorkspace } from "./helpers";

async function motionInfo(locator: Locator) {
  return locator.evaluate((element) => {
    const style = getComputedStyle(element);
    const rawDuration = style.animationDuration.split(",")[0]?.trim() ?? "0s";
    const durationMs = rawDuration.endsWith("ms")
      ? parseFloat(rawDuration)
      : parseFloat(rawDuration) * 1000;
    return {
      name: style.animationName,
      durationMs,
      timing: style.animationTimingFunction,
      state: element.getAttribute("data-state"),
    };
  });
}

async function expectModalAnimation(
  page: Page,
  testId: string,
  expectedName: "cba-modal-in" | "cba-modal-out",
  expectedApproxMs: number,
) {
  const dialog = page.getByTestId(testId);
  const info = await motionInfo(dialog);
  expect(info.name).toContain(expectedName);
  expect(info.durationMs).toBeGreaterThanOrEqual(expectedApproxMs - 30);
  expect(info.durationMs).toBeLessThanOrEqual(expectedApproxMs + 30);
  expect(info.timing).toContain(expectedName.endsWith("out") ? "ease-in" : "ease-out");
  const overlay = page.locator('[data-slot="dialog-overlay"]').last();
  const overlayInfo = await motionInfo(overlay);
  expect(overlayInfo.name).toContain(
    expectedName.endsWith("out") ? "cba-overlay-out" : "cba-overlay-in",
  );
  return info;
}

async function expectDrawerAnimation(
  page: Page,
  locator: Locator,
  expectedName:
    | "cba-drawer-right-in"
    | "cba-drawer-right-out"
    | "cba-drawer-left-in"
    | "cba-drawer-left-out",
  expectedApproxMs: number,
) {
  const info = await motionInfo(locator);
  expect(info.name).toContain(expectedName);
  expect(info.durationMs).toBeGreaterThanOrEqual(expectedApproxMs - 40);
  expect(info.durationMs).toBeLessThanOrEqual(expectedApproxMs + 40);
  expect(info.timing).toContain(expectedName.endsWith("out") ? "ease-in" : "ease-out");
  const overlay = page.locator('[data-slot="dialog-overlay"]').last();
  const overlayInfo = await motionInfo(overlay);
  expect(overlayInfo.name).toContain(
    expectedName.endsWith("out") ? "cba-overlay-out" : "cba-overlay-in",
  );
  return info;
}

test.describe("Modal and drawer motion", () => {
  test("animates create permission modal and right-side drawers on enter and exit", async ({
    page,
  }) => {
    await openWorkspace(page, "/user-management/permissions");
    await expect(page.getByTestId("permissions-view")).toBeVisible();
    await page.getByTestId("create-permission-button").click();
    const permissionDialog = page.getByTestId("create-permission-dialog");
    await expect(permissionDialog).toBeVisible();
    await expectModalAnimation(page, "create-permission-dialog", "cba-modal-in", 220);
    await page.waitForTimeout(260);
    const dialogBox = await permissionDialog.boundingBox();
    const viewport = page.viewportSize();
    expect(dialogBox).not.toBeNull();
    expect(
      Math.abs(
        (dialogBox?.x ?? 0) +
          (dialogBox?.width ?? 0) / 2 -
          (viewport?.width ?? 0) / 2,
      ),
    ).toBeLessThan(2);
    expect(
      Math.abs(
        (dialogBox?.y ?? 0) +
          (dialogBox?.height ?? 0) / 2 -
          (viewport?.height ?? 0) / 2,
      ),
    ).toBeLessThan(2);

    const exitModal = await dialogBox;
    expect(exitModal).not.toBeNull();
    await page.getByTestId("create-permission-cancel").click();
    const modalExitInfo = await permissionDialog.evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        name: style.animationName,
        state: element.getAttribute("data-state"),
      };
    });
    expect(modalExitInfo.state).toBe("closed");
    expect(modalExitInfo.name).toContain("cba-modal-out");
    await expect(permissionDialog).toHaveCount(0);

    // Create Role and Staff Details use the shared right-side slide drawer.
    await openWorkspace(page, "/user-management/roles");
    await expect(page.getByTestId("roles-view")).toBeVisible();
    await page.getByTestId("create-role-button").click();
    const createRoleDrawer = page.getByTestId("create-role-drawer");
    await expect(createRoleDrawer).toBeVisible();
    await expectDrawerAnimation(page, createRoleDrawer, "cba-drawer-right-in", 280);
    await page.getByTestId("create-role-cancel").click();
    expect((await motionInfo(createRoleDrawer)).name).toContain(
      "cba-drawer-right-out",
    );
    await expect(createRoleDrawer).toHaveCount(0);

    await openWorkspace(page, "/user-management/staff");
    await expect(page.getByTestId("staff-directory")).toBeVisible();
    await page.getByTestId("staff-search").fill("Amaka Nwosu");
    await page.getByTestId("staff-row-staff_006").click();
    const staffDrawer = page.getByTestId("staff-detail-drawer");
    await expect(staffDrawer).toBeVisible();
    await expectDrawerAnimation(page, staffDrawer, "cba-drawer-right-in", 280);
    await page.waitForTimeout(300);
    const staffBox = await staffDrawer.boundingBox();
    expect(staffBox).not.toBeNull();
    expect(
      Math.abs(
        (staffBox?.x ?? 0) +
          (staffBox?.width ?? 0) -
          (page.viewportSize()?.width ?? 0),
      ),
    ).toBeLessThan(2);
    await page.keyboard.press("Escape");
    expect((await motionInfo(staffDrawer)).name).toContain(
      "cba-drawer-right-out",
    );
    await expect(staffDrawer).toHaveCount(0);

    // Provider Details also uses the shared right-side drawer animation.
    await openWorkspace(page, "/reports/provider-performance");
    await expect(page.getByTestId("provider-summary")).toBeVisible();
    await page.getByTestId("provider-health-row-monnify").click();
    const providerDrawer = page.getByTestId("provider-detail-drawer");
    await expect(providerDrawer).toBeVisible();
    await expectDrawerAnimation(page, providerDrawer, "cba-drawer-right-in", 280);
    await page.keyboard.press("Escape");
    expect((await motionInfo(providerDrawer)).name).toContain(
      "cba-drawer-right-out",
    );
    await expect(providerDrawer).toHaveCount(0);
  });

  test("animates the left-side mobile navigation drawer in and out", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openWorkspace(page, "/overview");
    await expect(page.getByTestId("executive-dashboard")).toBeVisible();
    await page.getByRole("button", { name: "Open navigation" }).click();
    const mobileDrawer = page.locator('[role="dialog"]').filter({
      has: page.locator("#mobile-navigation"),
    });
    await expect(mobileDrawer).toBeVisible();
    await expectDrawerAnimation(page, mobileDrawer, "cba-drawer-left-in", 280);
    await page.waitForTimeout(300);
    const box = await mobileDrawer.boundingBox();
    expect(box).not.toBeNull();
    expect(Math.abs(box?.x ?? -1)).toBeLessThan(2);
    await page.keyboard.press("Escape");
    expect((await motionInfo(mobileDrawer)).name).toContain(
      "cba-drawer-left-out",
    );
    await expect(mobileDrawer).toHaveCount(0);
  });

  test("respects reduced motion and prevents background scrolling while drawers are open", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 520 });
    await openWorkspace(page, "/user-management/staff");
    await expect(page.getByTestId("staff-directory")).toBeVisible();
    const scrollable = await page.evaluate(
      () => document.documentElement.scrollHeight > window.innerHeight,
    );
    expect(scrollable).toBe(true);
    await page.locator('[data-testid^="staff-row-"]').first().click();
    await expect(page.getByTestId("staff-detail-drawer")).toBeVisible();
    const scrollBefore = await page.evaluate(() => window.scrollY);
    await page.mouse.move(40, 300);
    await page.mouse.wheel(0, 700);
    await page.waitForTimeout(80);
    expect(await page.evaluate(() => window.scrollY)).toBe(scrollBefore);
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("staff-detail-drawer")).toHaveCount(0);

    await page.emulateMedia({ reducedMotion: "reduce" });
    await openWorkspace(page, "/user-management/permissions");
    await expect(page.getByTestId("permissions-view")).toBeVisible();
    await page.getByTestId("create-permission-button").click();
    const dialog = page.getByTestId("create-permission-dialog");
    await expect(dialog).toBeVisible();
    expect((await motionInfo(dialog)).name).toBe("none");
    expect(
      (await motionInfo(page.locator('[data-slot="dialog-overlay"]').last()))
        .name,
    ).toBe("none");
    await page.getByTestId("create-permission-cancel").click();
    await expect(dialog).toHaveCount(0);

    await openWorkspace(page, "/user-management/staff");
    await page.getByTestId("staff-search").fill("Amaka Nwosu");
    await page.getByTestId("staff-row-staff_006").click();
    const drawer = page.getByTestId("staff-detail-drawer");
    await expect(drawer).toBeVisible();
    expect((await motionInfo(drawer)).name).toBe("none");
    await page.keyboard.press("Escape");
    await expect(drawer).toHaveCount(0);
  });
});
