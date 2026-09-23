import { defineConfig } from "vitest/config";

// The Neuro integration test talks to the sandbox over the network, so allow time for it.
export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    testTimeout: 60_000,
  },
});
