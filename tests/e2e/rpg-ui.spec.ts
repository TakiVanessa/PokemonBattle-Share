import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { expect, test } from "@playwright/test";

const __dirname = dirname(fileURLToPath(import.meta.url));
const speciesE2eFixture = join(__dirname, "fixtures", "species-e2e.json");

test.describe("web-rpg UI", () => {
  test.beforeEach(async ({ page }) => {
    await page.route("**/data/rpg/species.json", async (route) => {
      await route.fulfill({
        path: speciesE2eFixture,
        contentType: "application/json",
      });
    });
  });

  test("组队页加载后可截图（全页）", async ({ page }) => {
    await page.goto("/");
    await page.waitForSelector(".draft", { timeout: 30_000 });
    await expect(page.getByRole("heading", { name: /组队/ })).toBeVisible();
    await page.screenshot({ path: "test-results/web-rpg-draft.png", fullPage: true });
  });

  test("抽取首张为梦幻时显示幻兽遮罩与中文名（固定种子 + 夹具卡池）", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      (window as unknown as { __E2E_DRAFT_SEED__?: number }).__E2E_DRAFT_SEED__ = 0;
    });
    await page.goto("/");
    await page.waitForSelector(".draft", { timeout: 30_000 });
    await page.getByRole("button", { name: /抽取 6 只宝可梦/ }).first().click();
    await expect(page.locator(".draft-reveal-overlay--mythical")).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByText("梦幻")).toBeVisible();
    await expect(page.locator(".draft-reveal-tag--mythical")).toBeVisible();
    await page.screenshot({ path: "test-results/web-rpg-draft-mythical.png", fullPage: true });
  });

  test("抽取首张为急冻鸟时显示传说遮罩（固定种子 1）", async ({ page }) => {
    await page.addInitScript(() => {
      (window as unknown as { __E2E_DRAFT_SEED__?: number }).__E2E_DRAFT_SEED__ = 1;
    });
    await page.goto("/");
    await page.waitForSelector(".draft", { timeout: 30_000 });
    await page.getByRole("button", { name: /抽取 6 只宝可梦/ }).first().click();
    await expect(page.locator(".draft-reveal-overlay--legendary")).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByText("急冻鸟")).toBeVisible();
    await expect(page.locator(".draft-reveal-tag--legendary")).toBeVisible();
  });
});
