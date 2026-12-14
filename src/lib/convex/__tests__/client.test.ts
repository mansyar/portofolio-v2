import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("convex client", () => {
  it("throws loudly at import time when VITE_CONVEX_URL is missing", async () => {
    vi.stubEnv("VITE_CONVEX_URL", "");
    vi.resetModules();

    await expect(import("../client")).rejects.toThrow(
      "Missing VITE_CONVEX_URL environment variable. " +
        "Please set it to your self-hosted Convex backend URL."
    );
  });
});
