import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["engine-rpg/**/*.test.ts"],
  },
});
