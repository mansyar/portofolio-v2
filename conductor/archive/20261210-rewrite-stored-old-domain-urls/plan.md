# Rewrite stored ansyar-world.top URLs to ansyar.dev — Implementation Plan

> **Branch:** `t3/rewrite-old-domain-urls`
> **Base:** `main` @ `d84c8aeaec6717cf6674785e722bd5b1ffdecaff`
>
> Phase states are `pending`, `in_progress`, `verified`, `failed`, or `blocked`.
> Only the primary agent writes this file. Phase subagents report results and the
> primary records them.

## Phase 1: Scanner, rewrite function, fixture proof

- **Goal:** Dashboard-runnable scan/rewrite functions proven on seeded
  fixtures (exact counts, dry-run no-write, confirm guard, idempotent apply,
  re-scan zero) without touching production.
- **Depends on:** none
- **Covers:** FR-1, FR-2, FR-3, FR-4, AC-1, AC-2, AC-3, AC-4
- **Touches:** `convex/domainRewrite.ts`, `convex/__tests__/domainRewrite.test.ts`,
  `conductor/tracks/20261210-rewrite-stored-old-domain-urls/verification/phase-1.md`
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test`
- **Status:** verified

- [x] **P1.T1: Scanner internalQuery** — covers: FR-1 — inspect the schema first (confirm `siteSettings` shape, then cover all string values generically); implement `scanStoredDomainUrls` returning per-table/per-field counts with document ids/slugs and URL-scheme vs bare-host classification; strictly read-only
- [x] **P1.T2: Rewrite internalMutation** — covers: FR-2, FR-3 — implement `rewriteStoredDomainUrls` with rules R1 storage host, R2 any subdomain, R3 apex, R4 bare remainder (in that order); args `dryRun` (returns would-change counts, no writes) and `confirm` (exact value required to write); per-field change counts; patch only changed string fields, never delete
- [x] **P1.T3: Fixture tests** — covers: FR-4 — seed old-domain URLs across all in-scope fields (storage URLs, apex links, all four demo subdomains, analytics embed, bare mentions, HTML content); assert exact scan counts, dry-run DB unchanged, wrong/no confirm writes nothing, apply rewrites all, re-scan 0, second apply 0 changes

**Result:** verified
**Checkpoint:** 212ccdc
**Evidence:** conductor/tracks/20261210-rewrite-stored-old-domain-urls/verification/phase-1.md

## Phase 2: Runbook and final gate

- **Goal:** Owner can execute safely from the Convex dashboard post-merge,
  with exact steps, a dry-run gate, and a re-crawl-zero verification procedure.
- **Depends on:** Phase 1
- **Covers:** FR-5, FR-6, AC-5, AC-6
- **Touches:** `conductor/tracks/20261210-rewrite-stored-old-domain-urls/verification/phase-2.md`
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build`
- **Status:** verified

- [x] **P2.T1: Dashboard runbook** — covers: FR-5 — write `verification/phase-2.md`: backup/export precondition, storage-ID spot-check on the new host, exact function names/args/order (scan → report counts to tower → dryRun → apply), per-field expected-counts table format from the fixture run, post-run re-crawl-zero checklist over all sitemap pages, and HTTP resolution checks for each swapped demo/analytics host
- [x] **P2.T2: Final verification run** — covers: FR-6, AC-5 — run the full Phase 2 Verification command exactly as written (including build), record results plus the post-merge manual-exception note (owner dashboard execution + re-crawl) in `verification/phase-2.md`

**Result:** verified
**Checkpoint:** 491e360
**Evidence:** conductor/tracks/20261210-rewrite-stored-old-domain-urls/verification/phase-2.md

<!--
Review fixes are appended by `conductor-review` as:

## Phase R1: Review Fixes

- **Goal:** Resolve review findings ...
- **Depends on:** Phase 2
- **Covers:** review findings
- **Touches:** ...
- **Verification:** ...
- **Status:** pending

- [ ] **R1.T1: Resolve <finding ID>** — covers: <finding ID>
-->
