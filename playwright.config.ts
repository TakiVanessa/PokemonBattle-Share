import { defineConfig, devices } from "@playwright/test";

/** 与本地 `vite` 默认 5173 错开，避免「端口被占用」导致 Playwright 一直等不到就绪 URL。 */
const E2E_PORT = process.env.PW_TEST_PORT ?? "4173";
const e2eOrigin = `http://127.0.0.1:${E2E_PORT}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: "list",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: e2eOrigin,
    trace: "on-first-retry",
  },
  webServer: {
    command: `npx vite --config ./vite.config.rpg.ts --host 127.0.0.1 --port ${E2E_PORT}`,
    url: e2eOrigin,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
