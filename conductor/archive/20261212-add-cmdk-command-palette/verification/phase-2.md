# Phase 2 Verification — Palette UI, shortcut, and mounting

Track: `20261212-add-cmdk-command-palette`
Phase: 2 — Palette UI, Shortcut, and Mounting
Date: 2026-12-12
Branch: `feat/20261212-add-cmdk-command-palette`
Base: `6ee94504fdb4a4fae8dd42eef857d70d4005ce9c`
Head: `597b143` (`test(command-palette): add component tests for palette behaviour`)
Result: verified

## Tasks

| Task | Status | Summary |
| --- | --- | --- |
| P2.T1 | done | `CommandPaletteProvider` + `use-command-palette.ts`: open state, Cmd/Ctrl+K toggle with typing-guard (`isTypingTarget`: input/textarea/select/contentEditable, palette input excepted), `/admin` pathname guard (`isAdminPathname`) so the palette never mounts or fetches there, Escape close, route-change close (render-phase pathname tracking, `MobileNav` precedent), focus into input on open, Tab trap in dialog, focus restored to invoker on close. |
| P2.T2 | done | Modal dialog: labelled combobox input with `>` prompt, grouped listbox (`Pages` / `Projects` / `Blog posts`) with `role="option"` entries, visible active entry (`>` marker + orange left border + `aria-activedescendant`, not colour-only), ≥44px targets, Arrow/Home/End/Enter navigation with mouse parity (hover/click), scrollable list region (`max-h-[50vh] overflow-y-auto`), loading status line, load-error alert, and no-results copy naming the query plus next action. Terminal-register copy, token classes only, no raw hex, no animation (reduced-motion safe). |
| P2.T3 | done | Lazy data: queries run with `args: "skip"` until first open, then `api.projects.listVisible` (`{}`) and `api.blog.listPublished({ page: 1, pageSize: 50 })` subscribe once and stay cached in provider state for the session; Pages filter during loading; on load error the static Pages keep working and closing clears the opened flag so reopening retries. |
| P2.T4 | done | `CommandPaletteProvider` mounted in `src/routes/__root.tsx` beside `ToastProvider` (wrapping the layout div so it is an ancestor of `Header`); `Search` trigger buttons (`aria-label="Open command palette"`, `size-11`) in both the desktop and mobile header rows, hidden on admin paths. |
| P2.T5 | done | `command-palette.test.tsx` (15 tests): open via shortcut and both header buttons, typing-guard incl. contentEditable, toggle/Escape close (from input and from an entry), keyboard + click navigation closes, query-call counting proves no fetch before first open / cache reuse on second open / retry after error, focus trap + restore, route-change close, admin inertness (no trigger, no dialog, no fetch). |

## Files changed

- `src/components/command-palette/use-command-palette.ts` (new)
- `src/components/command-palette/CommandPalette.tsx` (new)
- `src/components/command-palette/__tests__/command-palette.test.tsx` (new)
- `src/components/Header.tsx` (palette trigger buttons in desktop + mobile rows)
- `src/routes/__root.tsx` (provider mount beside `ToastProvider`)
- `conductor/tracks/20261212-add-cmdk-command-palette/verification/phase-2.md` (this evidence)

Commits: `10431ea` feat(provider/dialog/hook), `b690fe3` feat(mount/triggers), `597b143` test(component tests).

## Verification commands

All commands run synchronously in the foreground in this worktree, each waited to exit.

| Layer | Command | Exit | Summary |
| --- | --- | --- | --- |
| Test | `pnpm test src/components/command-palette/__tests__/` | 0 | Test Files 3 passed (3), Tests 53 passed (53) — 38 Phase 1 + 15 Phase 2. (Run twice: before and after lint fixes; both pass.) |
| Type-check | `pnpm type-check` | 0 | `tsc --noEmit` clean (no output). |
| Lint | `pnpm lint` | 0 | 0 errors after fixes. First run exited 1 with 5 errors, all in Phase 2 files (semantic-element, exhaustive-deps, formatting, aria-props in test fixture); all fixed. Remaining output: 21 pre-existing warnings in unrelated files (`noArrayIndexKey`, `noNonNullAssertion`, `useOptionalChain`) and a Biome schema-version info notice. |
| Lint (scoped, diagnostic) | `pnpm exec biome check --max-diagnostics=100 <touched files>` | 0 | Clean on all five touched source/test files. |

## Acceptance criteria

| ID | Criterion | Evidence | Status |
| --- | --- | --- | --- |
| AC-1 | Opens via Cmd/Ctrl+K and header buttons (desktop + mobile) | `command-palette.test.tsx`: shortcut + both trigger buttons open the dialog; triggers in `Header.tsx` | Pass |
| AC-2 | Typing-guard (input/textarea/select/contentEditable), palette input excepted; Escape closes from input or any entry | Tests: shortcut ignored while typing in each field type; toggles from palette input; Escape from input and from an entry closes | Pass |
| AC-6 | Arrow/Home/End + Enter and click navigate via router then close; active entry visible, not colour-only | Tests: keyboard and click activation call `navigate` and close; active option has `>` marker, orange border, `aria-selected`, `aria-activedescendant` | Pass |
| AC-7 | No data fetch before first open; session cache; Pages filter while loading; failure leaves Pages working with retry on reopen | Tests: query-call counting (zero calls before open, one subscription reused on second open, new fetch after error + reopen); Pages searchable during pending state | Pass |
| AC-8 | Focus moves into input on open, Tab trapped, focus restored to invoker, route change closes | Tests: focus assertions for open/trap/restore; pathname-change rerender closes dialog | Pass |
| AC-9 | Admin (`/admin`) never mounts palette UI, fetches, or shows triggers | Tests: no trigger buttons, shortcut no-op, no dialog, no query calls on admin pathname; provider guard in `CommandPalette.tsx`/`Header.tsx` | Pass |

## Evidence paths

- `conductor/tracks/20261212-add-cmdk-command-palette/verification/phase-2.md` (this file)
- `src/components/command-palette/__tests__/command-palette.test.tsx` (automated evidence for AC-1/2/6/7/8/9)
- Commits `10431ea`, `b690fe3`, `597b143` on `feat/20261212-add-cmdk-command-palette`

## Deviations

- Verification substitution (per brief): the plan text says `pnpm typecheck`; the real script is `pnpm type-check`, which was used.
- Data layer uses Convex's object-form `useQuery_experimental` (`{ status: "pending" | "success" | "error" }`) instead of the codebase's positional `useQuery`, so load errors surface inside the dialog (Pages keep working, retry on reopen) without an error boundary. This follows the installed Convex docs (`docs/client/react/overview.mdx`, experimental query-result object); lazy loading uses `args: "skip"` until first open. First usage of this API in the codebase.
- The provider wraps the layout `<div>` in `__root.tsx` (rather than sitting as a pure sibling of `ToastProvider`) so it is a React-context ancestor of `Header`; it is still mounted beside `ToastProvider`. `useCommandPalette()` returns an inert fallback outside a provider so bare `Header` renders keep working.
- Provider + dialog live in the single touched file `CommandPalette.tsx` (~410 lines) instead of being split, to stay within `Touches`; extraction was judged not worth a deviation file.
- Group wrapper uses `<fieldset>` (implicit `group` role) instead of `div role="group"` per Biome `a11y/useSemanticElements`; labelled via the group heading's `id`.
- Test fixture uses a justified `biome-ignore` suppression for `role="textbox"` on the contentEditable div (the fixture must be a real contentEditable element), plus `tabIndex={0}`.
- Tests use `fireEvent` only: `@testing-library/user-event` is deliberately not a dependency (NFR-2 precedent in existing a11y tests).

## Notes

- Fix iterations stayed within the two-retry budget: one test rewrite (`user-event` → `fireEvent`, combobox-role query helper, fresh-element rerender for the route-change test, contentEditable fallback in `isTypingTarget` for jsdom), then one lint-fix pass (fieldset, reset-active-index moved into the input `onChange`, Biome formatting, fixture suppression). Final state: tests, type-check, and lint all exit 0 with no new findings in touched files.
- No files outside `Touches` were modified. No new dependencies. Named exports only in new modules; no `any`, no non-null assertions in new code; tokens before literals.
- The primary should re-run `pnpm test src/components/command-palette/__tests__/`, `pnpm type-check`, and `pnpm lint` at the phase gate.

## Primary verification (conductor-implement)

- Phase base: `6ee94504fdb4a4fae8dd42eef857d70d4005ce9c`; squashed checkpoint: `20dec093426359e827ee11ad13c83b37c50dd924` (`feat(command-palette): add palette UI, shortcut, and mounting`)
- Primary ran `pnpm exec vitest run src/components/command-palette/__tests__/` independently: Test Files 3 passed, Tests 53 passed, exit 0.
- Primary ran `pnpm type-check`: clean, exit 0.
- Primary ran `pnpm lint`: exit 0, 21 pre-existing warnings in unrelated files, none in touched files.
- `phase_guard.py --phase 2`: `ok: true`, `can_squash: true`, no state/secret violations, all changed files in Touches (plus this evidence file).
- Accepted deviations recorded above; the ~410-line single-file provider/dialog and first-use `useQuery_experimental` data layer are flagged for the mandatory review.
