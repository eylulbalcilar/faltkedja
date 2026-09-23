import type { NextConfig } from "next";
import { resolve } from "node:path";

// The deployment file lives in packages/contracts, outside this app, so the bundler root
// is set to the monorepo root to allow that import.
const config: NextConfig = {
  reactStrictMode: true,
  // Next 16 otherwise writes tooling guidance files into the app folder on `next dev`.
  // This repo keeps only its own documentation (see docs/product.md rule 2).
  agentRules: false,
  // The AI service is a TypeScript workspace package without a build step.
  transpilePackages: ["@faltkedja/ai"],
  turbopack: {
    root: resolve(import.meta.dirname, "../.."),
  },
};

export default config;
