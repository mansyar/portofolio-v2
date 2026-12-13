# Add minimal Playwright browser smoke tests — Implementation Plan

> **Branch:** `feat/20261213-add-playwright-browser-smoke-tests`
> **Base:** `main` @ `3b36a91b7f668a5c9ed81b7ce1ec3f44575925b0`
>
> Phase states are `pending`, `in_progress`, `verified`, `failed`, or `blocked`.
> Only the primary agent writes this file. Phase subagents report results and the
> primary records them.

## Phase 1: Playwright harness + home proof

- **Goal:** `@playwright/test` installed; Chromium-only config whose `webServer` builds + previews on a fixed strict port, retries 0, trace on failure; home smoke passes via `pnpm test:e2e`
- **Depends on:** none
- **Covers:** FR-1, FR-2 (home), AC-1, NFR-1, NFR-2
- **Touches:** `package.json`, `pnpm-lock.yaml`, `playwright.config.ts`, `e2e/smoke.spec.ts`
- **Verification:** `pnpm exec playwright install chromium && pnpm test:e2e`
- **Status:** verified

- [x] **P1.T1: Pin @playwright/test and add test:e2e script** — covers: FR-1
  - [x] **P1.T1.1:** add devDependency + script
  - [x] **P1.T1.2:** install Chromium locally and record evidence (download reliability decides the CI caching assumption)
- [x] **P1.T2: playwright.config.ts (Chromium only, build+preview webServer, strictPort, retries 0, trace retain-on-failure)** — covers: FR-1, NFR-1, NFR-2
- [x] **P1.T3: Home smoke spec (structural marker only)** — covers: FR-2

## Phase 2: Public surface + palette smoke coverage

- **Goal:** all public-page, header-nav, and Cmd+K specs pass deterministically
- **Depends on:** Phase 1
- **Covers:** FR-2, FR-3, FR-4, AC-2, AC-3, AC-4, NFR-1
- **Touches:** `e2e/public-pages.spec.ts`, `e2e/navigation.spec.ts`, `e2e/command-palette.spec.ts`, `e2e/smoke.spec.ts` (removed)
- **Verification:** `pnpm test:e2e`
- **Status:** verified

- [x] **P2.T1: Public page specs (about/projects/blog structural markers)** — covers: FR-2
- [x] **P2.T2: Header nav spec (clicks reach Projects and Blog)** — covers: FR-3
- [x] **P2.T3: Cmd+K spec (Control+K opens, filter to static entry, Enter navigates, Escape closes)** — covers: FR-4

## Phase 3: CI e2e job + full gates

- **Goal:** separate `e2e` job in `deploy.yml` mirroring the `test` job setup; every local gate green
- **Depends on:** Phase 2
- **Covers:** FR-5, FR-6, AC-5, AC-6, NFR-1, NFR-4
- **Touches:** `.github/workflows/deploy.yml`
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm test:e2e`
- **Status:** in_progress

- [ ] **P3.T1: Add e2e CI job (Chromium install, run suite, upload trace/screenshot on failure)** — covers: FR-5
- [ ] **P3.T2: Full gates + no-waitForTimeout audit over e2e/** — covers: FR-6, AC-6
