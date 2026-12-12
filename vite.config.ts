import { defineConfig, coverageConfigDefaults } from "vitest/config";
import { devtools } from "@tanstack/devtools-vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import viteTsConfigPaths from "vite-tsconfig-paths";
import tailwindcss from "@tailwindcss/vite";
import { nitro } from "nitro/vite";

const isTest = process.env.NODE_ENV === "test" || process.env.VITEST;

const config = defineConfig({
  plugins: [
    devtools(),
    // Skip SSR plugins during testing to prevent hanging processes
    ...(!isTest ? [nitro(), tanstackStart()] : []),
    // this is the plugin that enables path aliases
    viteTsConfigPaths({
      projects: ["./tsconfig.json"],
    }),
    tailwindcss(),
    viteReact(),
  ],
  test: {
    environment: "jsdom",
    // Vitest 5 removed `environmentMatchGlobs`; inline projects are the
    // supported per-area environment routing. Convex backend tests never
    // touch a DOM, so they run under node and skip the jsdom setup tax
    // (~46% of suite Duration); src/** tests stay on jsdom. Includes mirror
    // Vitest's default test patterns so no future test file in either area
    // is silently dropped from the suite or coverage.
    projects: [
      {
        extends: true,
        test: {
          name: "convex",
          include: ["convex/**/*.{test,spec}.{ts,tsx,js,jsx}"],
          environment: "node",
        },
      },
      {
        extends: true,
        test: {
          name: "src",
          include: ["src/**/*.{test,spec}.{ts,tsx,js,jsx}"],
          environment: "jsdom",
        },
      },
    ],
    globals: true,
    setupFiles: ["./vitest.setup.tsx"],
    exclude: ["**/node_modules/**", "**/.output/**", "**/convex/_generated/**"],
    // This host runs four concurrent projects on 20 logical cores; never exceed 4.
    maxWorkers: 4,
    // Force exit after tests complete to prevent hanging
    pool: "forks",
    teardownTimeout: 1000,
    deps: {
      optimizer: {
        web: {
          include: ["react", "react-dom"],
        },
      },
    },
    coverage: {
      provider: "v8",
      include: ["src", "convex"],
      exclude: [...coverageConfigDefaults.exclude, "convex/_generated/**", "src/routeTree.gen.ts"],
      // Ratcheting floor, not a target. Measured actuals: 57.65% lines /
      // 43.84% functions before the CmdK track; 59.7% / 47.2% after it;
      // 61.79% / 49.73% after 20261212-add-pure-logic-tests (2026-12-12).
      // Floor sits below actuals with headroom. Raise these whenever a track
      // adds tests; never lower them to make a phase pass.
      thresholds: {
        lines: 59,
        functions: 47,
      },
    },
  },
});

export default config;
