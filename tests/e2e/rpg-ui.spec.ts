import { expect, test } from "@playwright/test";

/**
 * 与本地参考 /Users/Shared/pok 做视觉对比时：可在此截图后并排查看。
 * 首次运行前：npm run sync:species（生成 data/rpg/species.json）
 */
test.describe("web-rpg UI", () => {
  test("组队页加载后可截图（全页）", async ({ page }) => {
    await page.goto("/");
    await page.waitForSelector(".draft", { timeout: 30_000 });
    await expect(page.getByRole("heading", { name: /组队/ })).toBeVisible();
    await page.screenshot({ path: "test-results/web-rpg-draft.png", fullPage: true });
  });
});
