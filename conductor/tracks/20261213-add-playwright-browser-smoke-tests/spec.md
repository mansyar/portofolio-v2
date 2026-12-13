# Add minimal Playwright browser smoke tests — Specification

> Requirements are stable. Once an `FR`, `NFR`, or `AC` ID is approved, do not
> renumber it. If a requirement is removed, mark it `Withdrawn` instead of
> deleting it.

## Overview

Add a minimal, deterministic Playwright smoke suite covering the public site and the Cmd+K palette, run against a production build served locally (build + preview), wired as a separate CI job. This closes the last gap from the test critique: no browser-level tests exist, so SSR/routing/browser-only failures (palette, navigation) can only be caught in production today.

## Problem / Motivation

The jsdom unit tests cannot exercise real browser behavior. The hourly smoke workflow only pings the deployed URL. A broken palette shortcut, hydration error, or routing regression would reach production undetected.

## Goals & Success Metrics

- **Goal:** Browser smoke coverage of the public surface, deterministic and fast.
- **Metric:** `pnpm test:e2e` green locally and in CI; zero `waitForTimeout`/sleeps; unit suite and coverage floors (55/42) untouched.

## Scope

### In Scope

- Playwright (Chromium only) config; `webServer` builds and previews the production bundle
- Smoke specs: home, about, projects, blog pages load with structural markers; header nav reaches Projects/Blog; Cmd+K palette opens via keyboard, filters to a static page entry, Enter navigates, Escape closes
- `pnpm test:e2e` script; separate CI e2e job (browser install in-job)

### Out of Scope

- Admin/auth flows, form submissions, visual snapshots, cross-browser matrix, deployed-URL testing, data seeding

## Functional Requirements

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-1 | Playwright + Chromium-only config whose `webServer` builds and previews the app; suite runs via `pnpm test:e2e` | must |
| FR-2 | Smoke specs assert home/about/projects/blog load (structural markers only, no data-content assertions) | must |
| FR-3 | Header navigation click reaches the Projects and Blog pages in a real browser | must |
| FR-4 | Cmd+K opens the palette (Control+K), typing filters to a static page entry, Enter navigates, Escape closes | must |
| FR-5 | Separate CI e2e job installs Chromium and runs the suite on PRs/pushes; failure artifacts (trace/screenshot) retained | must |
| FR-6 | Unit suite, type-check, lint, format, and 55/42 coverage floors unchanged | must |

## Non-Functional Requirements

| ID | Requirement |
| --- | --- |
| NFR-1 | Deterministic: auto-waiting assertions only — no `waitForTimeout`, sleeps, or real-timer waits; retries off |
| NFR-2 | Fast: Chromium only; suite (excluding build) completes in minutes, not tens of minutes |
| NFR-3 | No production code changes expected; app bugs the smoke exposes become recorded follow-ups (fix in-track only if trivial with the smoke spec as regression) |
| NFR-4 | Passes in CI without production data or secrets beyond the app's public env values |

## Acceptance Criteria

| ID | Criterion | Verifies |
| --- | --- | --- |
| AC-1 | `pnpm test:e2e` passes locally against the built+previewed app | FR-1 |
| AC-2 | All four public-page smoke specs pass | FR-2 |
| AC-3 | Header-nav clicks land on Projects and Blog | FR-3 |
| AC-4 | Palette keyboard flow (open → filter static entry → Enter navigates; Escape closes) passes | FR-4 |
| AC-5 | CI `e2e` job green on the PR; existing `test` job unchanged | FR-5 |
| AC-6 | `pnpm type-check && pnpm lint && pnpm format:check && pnpm test` green; no `waitForTimeout` in `e2e/` | FR-6, NFR-1 |

## Edge Cases

- Preview port already bound → fixed, uncommon port with `strictPort`
- Convex env absent/slow in CI → structural markers resolve from the app shell regardless of collection data
- Palette lazy data not yet loaded → asserted flow uses a static page entry, searchable immediately on open

## Dependencies

- **Tracks:** none
- **External:** Playwright npm package; Chromium download in CI

## Open Questions & Assumptions

- **Assumption:** CI runners can download Chromium (fallback: cache `~/.cache/ms-playwright` if downloads prove flaky — decided by evidence in Phase 1)
- **Assumption:** the production preview serves the app shell without production secrets

## References

- RM-22 (roadmap); test-suite critique (2026-12-12)
