import { defineConfig } from "vitest/config";

// Integration tests start a local chain and deploy contracts, so they need a long timeout.
export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    testTimeout: 120_000,
    hookTimeout: 120_000,
  },
});
