import { defineConfig } from "vitest/config";

// Tests run in Node and render components with react-dom/server, so no browser is needed.
// JSX is compiled by esbuild here because the Next tsconfig leaves it to Next.
export default defineConfig({
  esbuild: { jsx: "automatic" },
  resolve: { alias: { "@": new URL("./src", import.meta.url).pathname } },
  test: {
    include: ["test/**/*.test.ts", "test/**/*.test.tsx"],
  },
});
