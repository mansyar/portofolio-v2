# Phase 1 verification — Contextual line selection and tests

Track: `20261212-add-contextual-speech-lines`
Phase: 1
Branch: `t3/contextual-speech-lines`
Phase base: `1db08efb20679569defe04f8bf5456a1133154ec`
Date: 2026-12-12

## Command

```bash
pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build
```

Overall exit code: `0` (all layers passed; chain ran to completion in the foreground).

## Per-layer evidence

| Layer | Command | Exit code | Result | Summary |
| --- | --- | --- | --- | --- |
| Type check | `pnpm type-check` (`tsc --noEmit`) | 0 | pass | No diagnostics. |
| Lint | `pnpm lint` (`biome check .`) | 0 | pass | 209 files checked; 21 warnings and 1 info, all pre-existing outside the touched files (e.g. `noArrayIndexKey`, `useOptionalChain`, non-null assertion in `convex/blog.ts`, and the `biome.json` schema-version info). The two touched files are clean when checked alone. |
| Format check | `pnpm format:check` (`biome check .`) | 0 | pass | Same Biome run as lint: 209 files checked, no formatting errors. |
| Tests | `pnpm test` (`vitest run`) | 0 | pass | 64 test files passed, 337 tests passed (39.38s). |
| Build | `pnpm build` (`vite build`) | 0 | pass | Client (3125 modules transformed), SSR (272 modules), and Nitro server builds completed; only pre-existing chunk-size / dynamic-import / route-file warnings. |

## Targeted component test (run before the full chain)

```bash
pnpm exec vitest run src/components/features/home/__tests__/PixelCompanion.test.tsx
```

Exit code `0`: 1 test file passed, 11 tests passed.

## Coverage notes

- Arrival greetings pinned for first activations at local hours 9, 13, and 19
  (`morning, human.` / `afternoon, human.` / `evening, human.`), plus a
  greeting again after an idle gap of exactly 4h.
- Spaced (10s) activations cycle the six generic lines verbatim in order and
  wrap; greetings and escalations are asserted not to advance the generic index.
- Rapid (<10s) activations escalate `boop.` → `boop boop.` → capped
  `okay, that's enough boops.` (4th and 5th activations), and a spaced gap
  resets the streak so the next rapid activation shows `boop.` again.
- Anchors preserved: 3.2s auto-hide and its restart on the latest activation,
  one hop per show (wrapper stays mounted inside the button across activations),
  and the reduced-motion DOM hooks (bubble `aria-live`, sprite `aria-hidden`),
  with the reduced-motion test's second sub-second click now expecting `boop.`.
- Fake-timer hygiene: `afterEach` restores real timers (`vi.useRealTimers()`)
  for every test in the file.
