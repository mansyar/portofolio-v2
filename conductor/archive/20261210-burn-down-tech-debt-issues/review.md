# Review: Burn down open tech-debt issues and reconcile stale docs

- **Track:** `20261210-burn-down-tech-debt-issues`
- **Type:** `chore`
- **Branch:** `chore/20261210-burn-down-tech-debt-issues`
- **Range:** `3c9fd4ec4d0bbbff9a62cf2b167f94ce92e83e42..14537de`
- **Date:** `2026-12-10T02:53:09Z`
- **Verdict:** `BLOCK` (round 1) → `PASS WITH FINDINGS` (round 2, all findings resolved)

## Summary

The bounded-walk pagination logic, doc reconciliation, and branch hygiene are
sound, but the review found the rendered pagination control broken (bare
Tailwind theme utilities that generate no CSS — white-on-transparent current
page in light theme) and a diff-caused contrast regression where the light
orange token leaks onto fixed-dark surfaces at 3.06:1. Two High findings
block FR-3/FR-4 acceptance; three further findings (Medium/Low) are fixed in
the same fix round. Primary validated every finding in source, in the built
CSS, and by recomputed ratios before recording.

## Verification

| Layer | Command | Result | Evidence |
| --- | --- | --- | --- |
| test | `pnpm test` | pass | `verification/integrated.md` (61 files / 288 tests) |
| coverage | `pnpm test:coverage` | pass | lines 47.15 / functions 34.45 vs 40/30 floor |
| lint | `pnpm lint` | pass | 0 errors, 21 pre-existing warnings |
| typecheck | `pnpm type-check` | pass | primary-run at HEAD |
| build | `pnpm build` | pass | green; see F1 — Tailwind silently drops unknown utilities |

## Requirements

| ID | Implemented by | Verified by | Status |
| --- | --- | --- | --- |
| FR-1 | P3.T3 | `conductor/roadmap.md:39`, `verification/phase-3.md` | partial (tower-gate cleanup by spec design) |
| FR-2 | P1.T3 | `verification/phase-1.md` | covered |
| FR-3 | P2.T1, P2.T2 | `verification/phase-2.md` | partial (F2, F4) |
| FR-4 | P3.T1, P3.T2 | `convex/__tests__/blog.listPublished.test.ts`, `src/components/ui/__tests__/pagination.test.tsx` | partial (F1, F3) |
| FR-5 | P1.T1 | `verification/phase-1.md` | covered |
| FR-6 | P1.T2 | `src/components/layout/__tests__/mobile-nav.test.tsx` | covered |
| FR-7 | P1.T4 | `git branch -a` (reviewer-run) | covered |
| FR-8 | P3.T3 | `verification/integrated.md` | partial (PR-gate items pending) |
| NFR-1 | P1.T1, P2.T1, P3.T1 | `verification/integrated.md` | covered |
| NFR-2 | P2.T1, P2.T2 | `verification/phase-2.md` | partial (pair set incomplete — F2) |
| NFR-3 | P3.T1, P3.T2 | type-check green; grep `totalPages` in `src/` clean | covered |
| AC-1 | P3.T3 | `conductor/roadmap.md:39` | partial (tower gate) |
| AC-2 | P1.T3 | `verification/phase-1.md` | covered |
| AC-3 | P2.T1, P2.T2 | `verification/phase-2.md` | partial (F2) |
| AC-4 | P3.T1, P3.T2 | phase-3 tests | partial (F1, F3) |
| AC-5 | P1.T1 | `verification/phase-1.md` | covered |
| AC-6 | P1.T2 | `verification/phase-1.md` | covered |
| AC-7 | P1.T4 | `git branch -a` | covered |
| AC-8 | P3.T3 | `verification/integrated.md` | partial (PR gate) |

## Findings

### Critical

- none

### High

- **F1 — Pagination uses nonexistent Tailwind theme utilities (no CSS generated)**
  - **File:** `src/components/ui/pagination.tsx:13-47`
  - **What:** Bare utilities `border-ink-20`, `text-ink`, `hover:bg-ink-5`, `bg-surface`, `bg-ubuntu-orange-filled`, `border-ubuntu-orange-filled`, `focus-visible:outline-ubuntu-orange` do not exist — no `@theme` block and no `--color-ink` token in `src/` (grep clean); codebase convention is arbitrary var syntax `bg-(--color-...)`. Tailwind v4 emits nothing for unknown utilities. Primary confirmed: `rg` over built `.output` CSS finds zero rules for these classes.
  - **Why:** Current-page span renders `text-white` with no fill/border — invisible white-on-white in light theme, white-on-page-bg in dark. Prev/Next lose intended border/background/hover colors. Test asserts className strings only, so CI stayed green. Fails AC-4's filled-token control.
  - **Fix:** Replace with arbitrary-var syntax: `bg-(--color-ubuntu-orange-filled) border-(--color-ubuntu-orange-filled)` current page; `border-(--color-border) bg-(--color-surface) text-(--color-text-primary) hover:bg-(--color-surface)` prev/next; `focus-visible:outline-(--color-ubuntu-orange)`. Update test assertions; add build-CSS grep to evidence.
  - **Requirement:** FR-4/AC-4
  - **Test gap:** Assert arbitrary-var class strings + grep built CSS for the filled utility rule.

- **F2 — Light orange token leaks onto fixed-dark header pill (3.06:1)**
  - **File:** `src/components/Header.tsx:49`
  - **What:** Active pill pairs fixed-dark `bg-(--color-surface-dark)` (#3d0a2e) with theme-flipping `text-(--color-ubuntu-orange)`; light theme resolves to #c03d10 → 3.06:1 (primary recomputed). Before this track's light override the pair measured 4.49:1 — diff-caused regression missed by phase-2 evidence (never measured light-token-on-fixed-dark).
  - **Why:** Normal-size nav text below WCAG AA 4.5:1 in light theme; AC-3 "all pairs pass in both themes" unmet for this surface.
  - **Fix:** Pin pill text to `text-(--color-ubuntu-orange-dark)` (#ea5927 → 4.65:1 recomputed), same pinning pattern as footer/admin/markdown-pre. Pin logo icon (line 30) the same way for consistency.
  - **Requirement:** FR-3/AC-3
  - **Test gap:** Add light-orange-on-surface-dark pair to the regression evidence; optionally assert pinned class in mobile-nav test.

### Medium

- **F3 — Prev/Next regress from links to buttons (no href)**
  - **File:** `src/components/ui/pagination.tsx:26-51`
  - **What:** Old control rendered `<Link>` anchors (`/blog?page=N`); new control renders `<button onClick=navigate>`. No href: no open-in-new-tab, copy-link, status-bar preview, or no-JS/SSR navigation.
  - **Why:** Pagination is primary navigation; product guidelines treat URLs as the navigation model. `?page=N` works via JS navigation so AC-4 literally passes, but link affordances regressed.
  - **Fix:** Render TanStack `Link` with hrefs computed from current search (page±1 preserving category/tag); disabled states via `aria-disabled` + `tabIndex={-1}`.
  - **Requirement:** FR-4/AC-4
  - **Test gap:** Assert rendered `href` attributes in pagination tests.

### Low

- **F4 — Contact icon circles: light-theme accent tokens on fixed-dark (2.87:1 / 3.06:1)**
  - **File:** `src/routes/contact.tsx:102-113`
  - **What:** `bg-(--color-surface-dark)` circles with `text-(--color-ubuntu-orange)` Mail (3.06:1 light) and `text-(--color-terminal-green)` MapPin flipping to light #3a7404 (2.87:1; primary recomputed).
  - **Why:** Same fixed-dark token leak as F2; icons supplementary (adjacent text labels convey meaning), so legibility degradation, not unreadable text.
  - **Fix:** Pin to `text-(--color-ubuntu-orange-dark)` (4.65:1) and `text-(--color-terminal-green-dark)` (4.64:1).
  - **Requirement:** FR-3/AC-3
  - **Test gap:** none

- **F5 — Pagination controls 40px tall, below 44px touch-target guideline**
  - **File:** `src/components/ui/pagination.tsx:13`
  - **What:** `h-10` controls on primary mobile navigation.
  - **Why:** `conductor/product-guidelines.md` minimum touch target is 44px; width exceeds via `px-3` + label, height does not.
  - **Fix:** `h-10` → `h-11` in base classes and current-page span.
  - **Requirement:** FR-4
  - **Test gap:** none

## Overrides

- none

## Plan compliance

All 3 phases verified with checkpoints (`3a478f2`, `3b337af`, `a074ee6`) and
evidence files; no tasks dropped. Diff stays within the Touches union except
the three accepted deviations (P1.T2 header location, P2 TSX touches, P3
prefetch mock shape), all judged sound by reviewer and primary. `metadata.json`
progress counters are stale (0/9) — corrected at completion archival, noted
here as bookkeeping debt, not a code finding.

## Out of scope

Pre-existing pairs not caused by this diff (reviewer-noted, not findings):
`.btn-secondary:hover` text flip on `terminal-bg-dark`; markdown zebra
`surface-dark` rows; MobileNav hover blends; decorative traffic-light dots.
The reviewer's doc nit (AC-2/AC-6 label swap in `verification/integrated.md`)
was fixed by primary in the review commit.

## Debt

- none recorded; all five findings enter the Phase R1 fix round. If any fix
  proves disproportionate, the finding converts to a GitHub issue
  (`tech-debt`, `conductor`) per strict-mode rules.

## Doc sync

`none` — assessed 2026-12-10 after round 2. Greps of `README.md` and
`docs/PROGRESS.md` for pagination/contrast/coverage statements: no public
doc describes the changed internals (pagination control variant, bounded
query, contrast tokens); README's only coverage mention is the unchanged
`pnpm test:coverage` script row; PROGRESS header is track-agnostic
maintenance state (corrected in P1). No documented behavior changed, so no
README/PRD/PROGRESS sync was required.

## Round 2

- **Date:** `2026-12-10`
- **Range:** `7b674c2..6304b8f` (Phase R1 fix) plus primary trivial fixes
  (`1a8db28`)
- **Verdict:** `PASS WITH FINDINGS` — 0 Critical, 0 High, 0 Medium, 2 Low.
  F1–F4 confirmed resolved in Phase R1; F5's height fix confirmed with a
  residual width nit; one new Low (F6). Both Lows fixed by primary under the
  trivial-fix fast path (evidence:
  `verification/phase-R2.md`); no finding remains open, so the round-1
  BLOCK is fully resolved. Requirements: FR-4 covered after the F5/F6
  fixes; all other requirements covered (FR-1 partial by tower-gate spec
  design, as round 1).

### Low

- **F5 (residual) — Mobile prev/next 40px wide, below 44px guideline**
  - **File:** `src/components/ui/pagination.tsx:17`
  - **What:** Height fixed to 44px (`h-11`) in R1, but `min-w-10` plus
    `px-3` and a 16px icon with labels hidden below `sm` left controls
    44×40px on phones (passes WCAG 2.5.8; guideline miss only).
  - **Resolution:** `min-w-10` → `min-w-11` in `baseLinkClasses`; test
    asserts `min-w-11`; built-CSS grep confirms
    `.min-w-11{min-width:calc(var(--spacing) * 11)}` is emitted.

- **F6 — Disabled-click inertness untested**
  - **File:** `src/components/ui/__tests__/pagination.test.tsx`
  - **What:** Tests asserted `aria-disabled`/`tabindex`/`href` but never
    clicked a disabled control; deleting `preventDefault` would stay green.
  - **Resolution:** New test clicks both disabled controls and asserts the
    events are `defaultPrevented` (`fireEvent.click` returns `false`).

## History

| Round | Verdict | Critical | High | Medium | Low | Fixed |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | BLOCK | 0 | 2 | 1 | 2 | 0 |
| 2 | PASS WITH FINDINGS | 0 | 0 | 0 | 2 | 2 (F5 residual, F6 — primary trivial fix `1a8db28`; F1–F4 confirmed resolved in R1) |
