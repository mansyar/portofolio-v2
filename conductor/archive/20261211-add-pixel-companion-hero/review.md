# Review: 20261211-add-pixel-companion-hero

- **Track:** 20261211-add-pixel-companion-hero
- **Type:** feature (hero pixel companion)
- **Branch:** `t3/implement-pixel-companion-hero`
- **Range:** `5583e37..5706ebc`
- **Date:** 2026-12-11
- **Verdict:** PASS
- **Round:** 1

## Summary

The track adds a px-authored terminal-robot companion to the hero: a
96×20 six-frame sprite sheet rendered at 3× with stepped CSS timelines
(idle blink folded into one 10s timeline, periodic walk with rest pauses,
independent bob), a native-button speech bubble cycling six lines with
`aria-live` + auto-hide, a reduced-motion block disabling all animation,
and five component tests. The read-only reviewer traced FR-1..FR-7 and
AC-1..AC-6 against spec, plan, evidence, and style guides, and returned
**PASS with zero findings** — no BLOCKER, WARNING, or SUGGESTION items, so
no Review Fixes phase was needed.

## Verification

Reused from `verification/integrated.md` (commit `5706ebc`): no code
changed between integrated verification and this review.

| Layer | Command | Result |
| --- | --- | --- |
| Coverage | `pnpm test:coverage` | exit 0; lines 50.89% / functions 36.96% (gate 40/30) |
| Typecheck | `pnpm type-check` | exit 0 |
| Lint | `pnpm lint` | exit 0 (21 pre-existing warnings) |
| Format | `pnpm format:check` | exit 0 |
| Tests | `pnpm test` | exit 0; 63 files / 315 tests |
| Build | `pnpm build` | exit 0 |
| Visual | Browser at 1280px / 800px | companion renders + walks + speaks at `lg`; column hidden below `lg`; no overflow |

## Findings

None.

## Reviewer coverage notes

Read-only review of spec, plan, all three verification files, style
guides, and the full diff `5583e37..5706ebc` (component, CSS, tests,
2-line route mount, PNG header confirming 96×20 RGBA8, visual read of the
sheet). Verified: FR/AC traceability; timer cleanup on unmount; speech
wrap-around; `aria-live`; native-button keyboard semantics;
SSR-deterministic initial render; stepped timeline math against sheet
geometry (288px background-size; walk frames `-96/-144/-192/-240px`;
`translateY(-100%)` in every walk keyframe; max 48px walk); sibling
placement inside the `hidden lg:block` relative wrapper outside the
`overflow-hidden` `TerminalWindow`; token-based colors/focus ring with no
raw hex, `any`, or default export; reduced-motion block disabling
walk-position, timeline, bob, and bubble transition. Did not run tests,
lint, build, formatters, browser, or screen-reader checks per the brief;
relied on the recorded verification evidence for runtime claims.

## Post-merge notes

- Merging to `main` deploys to production via `.github/workflows/deploy.yml`
  (project note). After merge, eyeball the live hero at desktop width.
- AC-4 rests on CSS inspection + DOM-hook tests (jsdom cannot evaluate
  `prefers-reduced-motion`); this is recorded in `verification/phase-2.md`
  and `verification/integrated.md`.
