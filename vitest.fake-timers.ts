import { vi } from "vitest";

/**
 * Shared fake-timer setup for the suite (spec FR-5, AC-5).
 *
 * Several suites repeated the same two calls — install fake timers, then
 * freeze the clock with `setSystemTime` — and paired them with a real-timer
 * restore in `afterEach`. Centralising the pair keeps freshness-style tests
 * off the wall clock (results must not depend on the run date) and guarantees
 * restore, so fake timers cannot leak into a later suite in the same worker.
 */
export function installFakeTimers(now?: Date | number): void {
  vi.useFakeTimers();
  if (now !== undefined) {
    vi.setSystemTime(now);
  }
}

/**
 * Restore real timers, discarding any still-pending fake timers first so a
 * scheduled callback cannot fire after teardown. Safe to call when fake
 * timers were never installed (per-test opt-in suites run this in
 * `afterEach` unconditionally).
 */
export function restoreRealTimers(): void {
  if (vi.isFakeTimers()) {
    vi.clearAllTimers();
  }
  vi.useRealTimers();
}
