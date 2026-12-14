import { defineConfig, devices } from "@playwright/test";

const PORT = 43173;
const BASE_URL = `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: "./e2e",
  retries: 0,
  use: {
    baseURL: BASE_URL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: "pnpm build && node .output/server/index.mjs",
    url: `${BASE_URL}/`,
    reuseExistingServer: false,
    timeout: 300_000,
    env: {
      PORT: String(PORT),
      // The app throws at import-time without VITE_CONVEX_URL, so default to a
      // dummy unreachable closed-local-port URL when no local env value is
      // present. E2e must not depend on production Convex availability: public
      // pages degrade gracefully without a backend (Phases 1–2), and port 9
      // fails fast and deterministically, never resolving to a real service.
      VITE_CONVEX_URL: process.env.VITE_CONVEX_URL ?? "http://127.0.0.1:9",
    },
  },
});
