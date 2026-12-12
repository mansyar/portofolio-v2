# Phase 2 Verification — Assertion trims

- Track: 20261212-consolidate-a11y-tests (Consolidate a11y test harness and trim implementation-detail assertions)
- Phase: 2 — Assertion trims
- Date: 2026-12-12
- Branch: refactor/20261212-consolidate-a11y-tests
- Base commit: df7fef5 (Phase 1 verified)
- Head commits: bf5a26d (P2.T1); 3341d56 (P2.T2); 26c3419 (P2.T2 type fix)
- Result: verified

## Commands

| Layer | Command | Exit | Summary |
|---|---|---|---|
| Targeted (P2.T1) | `pnpm exec vitest run src/components/ui/__tests__/typing-effect.test.tsx` | 0 after fix | 15 tests passed. First run failed 1 test: the rewritten longest-phrase test advanced 700ms (only the first phrase "Al" typed); fixed to advance 2000ms through pause/erase to the full "Longest". |
| Targeted (P2.T2) | `pnpm exec vitest run src/components/features/home/__tests__/PixelCompanion.test.tsx src/components/features/home/__tests__/TerminalSession.test.tsx` | 0 after fix | 49 tests passed. First run failed 1 test: the conversation-reset replacement asserted the sent question text was absent, but the same words remain as a suggestion chip; fixed to assert exactly one occurrence (chip only, user bubble gone). |
| Type check | `pnpm type-check` (in verification chain) | 0 | `tsc --noEmit` clean on the passing run. An earlier chain attempt failed here: `visibleCommands` type predicate mismatch in TerminalSession.test.tsx; fixed with `flatMap` (commit 26c3419) and re-ran `pnpm type-check` alone (exit 0) before the full chain. |
| Lint | `pnpm lint` (in verification chain) | 0 | Biome check: 21 pre-existing warnings and 1 biome.json schema-version info note, unchanged from base (same counts as Phase 1 evidence). |
| Format | `pnpm format:check` (in verification chain) | 0 | No format errors. Re-run after writing this evidence file (see Notes). |
| Test | `pnpm test` (in verification chain) | 0 | Vitest: 79 test files passed, 677 tests passed (33.27s). Down 2 from 679: the deleted home-route source test (TypingEffect) and the deleted TerminalSession CSS-file test. |

Verification command run exactly as specified: `pnpm type-check && pnpm lint && pnpm format:check && pnpm test` (exit 0 on the final run).

## Acceptance criteria

| ID | Criterion | Evidence | Status |
|---|---|---|---|
| AC-3 | typing-effect/PixelCompanion/TerminalSession suites contain no CSS-var-value, class-string, or DOM-structure assertions; behavior replacements exist wherever a trimmed assertion was sole behavior coverage | Grep across the three suites finds no `getPropertyValue`, `--typing-*`, `data-text`, `classList`, `toHaveClass`, `className` assertions, `.typing-*` / `.pixel-companion*` / `.terminal-session*` / `.companion-chat__*` selectors, `firstElementChild`/`lastElementChild`/`parentElement`/`tagName`, or stylesheet/source-file reads. Remaining `querySelector` calls locate elements only by accessibility attributes (`[aria-live="polite"]`, `[aria-hidden="true"]`). Per-assertion trim/replacement inventory below. | Pass |

## Trimmed assertions and behavior replacements

### src/components/ui/__tests__/typing-effect.test.tsx (P2.T1, bf5a26d)

Helpers now read the component's visible text: `visibleText(container)` is the render container's text (typed portion plus trailing `_` cursor when shown); `typedText` strips that cursor. No element is located by class.

| Trimmed assertion(s) | Behavior replacement (or none needed) |
|---|---|
| `style.getPropertyValue("--typing-chars" / "--typing-duration" / "--typing-delay")` (3) in the single-text test | Replacement: `typedText` is `"Hello"` and `visibleText` is `"Hello_"` immediately, plus the existing "does not change over time" test. The CSS variables only drive the steps reveal animation; the visible end state (full text + cursor) is asserted. The exact variable values have no jsdom-visible equivalent. |
| `getAttribute("data-text")` longest-phrase values (6: single, single-entry, fallback, longest-phrase loop test, hero cycle, terminal cycle) | Replacement: typed/visible text in each test — `"Only_"`, `"Fallback_"`, the longest-phrase test now advances to and asserts the full `"Longest_"`, and the hero/terminal cycle tests assert the full phrase sequence including the longest phrase via `collectFullPhrases`. Reserved width itself is CSS (`::before` ghost from `attr(data-text)`): noted here explicitly that it has no jsdom behavior equivalent and is no longer pinned. |
| `classList.contains("typing-effect--loop")` (5) | Replacement: single/single-entry tests assert the text is unchanged after advancing 10,000ms (no looping); loop/longest/hero/terminal tests assert phrase cycling and wrap-around, which is the looping behavior. |
| `.typing-cursor` text `"_"` assertions, and `.typing-cursor` null assertions under reduced motion | Replacement: `visibleText` ends with `"_"` while typing; under reduced motion `visibleText` equals the exact static text with no trailing cursor, with `vi.getTimerCount()` 0 and no change after advancing, in both loop and single modes. |
| `.typing-effect` root and `.typing-text` locator queries | Replacement: container visible-text helpers above; assertions unchanged in meaning (typed text sequence/timing). |
| Whole home-route source test (`readFileSync("src/routes/index.tsx")` + 7 regex/`toContain` assertions pinning hero `TypingEffect` props, the `sr-only` list inside the `h1`, `useSuspenseQuery(convexQuery(api.projects.listFeatured))`, `TerminalSession` project mapping, the Suspense fallback `terminal-session__viewport` class, and absence of terminal `phrases` / `<CodeBlock`) | Deleted as source-structure pinning. Component behavior it referenced is covered by behavior tests in this suite: "cycles the hero roles in order and wraps to the first" (phrases, 100ms speed, 200ms start delay, wrap) and "cycles the terminal commands in order and wraps to the first", plus the TerminalSession suite's cycle test for the terminal command behavior. Explicitly: pinning the route's exact JSX text (sr-only list markup, Suspense fallback class) has no rendered-behavior equivalent in this suite and is intentionally no longer asserted. |

### src/components/features/home/__tests__/PixelCompanion.test.tsx (P2.T2, 3341d56)

The lost speech bubble is located by its accessibility contract (`[aria-live="polite"]`, helper `speechBubble`); assertions are on its visible text. Sprite/footer roots are located by `[aria-hidden="true"]` only to assert the decorative aria-hidden contract itself.

| Trimmed assertion(s) | Behavior replacement (or none needed) |
|---|---|
| `button.classList.contains("pixel-companion")`, `toHaveClass("pixel-companion")` (idle-hooks and reduced-motion tests), `button.className` exact `"pixel-companion"` (explicit-hero test) | None needed beyond the same tests' retained role/name assertions (`getByRole("button", { name: ... })`) and closed-state assertions (`aria-expanded="false"`, truthy `aria-controls`). The class is a CSS hook with no jsdom-visible behavior. |
| `toHaveClass("pixel-companion--lost")` / `--stationary`, and `toHaveClass("pixel-companion--lost")` in the ramadan palette test | Replacement: lost tests retain the exact accessible name, assert `aria-expanded` is absent (the lost button is not a disclosure), the bubble's `aria-live="polite"` with empty initial text, and no dialog; activation/speech behavior is asserted by the greeting/cycle/escalation tests. Stationary placement is CSS-only. |
| Sprite assertions: `toHaveClass("pixel-companion__sprite")`, wrapper `firstElementChild`/`lastElementChild` sprite, sprite-in-wrapper identity | Replacement: the button test asserts a decorative (`aria-hidden="true"`) element inside the button whose name is exactly the accessible name (sprite contributes nothing to AT). Sprite pixels are a CSS background with no jsdom equivalent. |
| Wrapper DOM-structure assertions: `wrapper?.parentElement` equals button (4 tests), `wrapper.querySelector(bubble/sprite)` identity/presence, `wrapper.firstElementChild` bubble / `lastElementChild` sprite, lost test bubble identity `toBe(bubble)` | Replacement: bubble presence/text is asserted through the `aria-live` bubble itself (empty before activation, greeting/lines after); hero has no live region until activation ("renders no panel or speech until activation": no dialog, no live region, no greeting text). Element ordering inside the button is CSS layout, not behavior. |
| `button.tagName` `"BUTTON"` (lost) and footer `mini.tagName` `"SPAN"` | None needed — covered elsewhere by `getByRole("button", ...)` in the same lost test, which only matches a real button element; the footer test asserts no button/img role exists. |
| `data-state` `"idle"` (idle-hooks, explicit-hero, lost tests) | Replacement: lost bubble text is `""` before activation; hero button is closed (`aria-expanded="false"`, no dialog). Idle/speaking data-state drives only CSS animation tracks. |
| `data-state` `"speaking"` (greeting-at-hour parameterized tests, speech-cycle loop) | Replacement: the bubble text assertions in the same tests (greeting per hour; each cycled line) — a non-empty live-region text is the speaking state made visible. |
| `.companion-chat__bubble--user` length 0 after reopen | Replacement: `screen.queryAllByText("show me his projects")` has length 1 after reopen — the words remain only as the suggestion chip, the user's own message is gone (asserted in the same test as the seed greeting, no "thinking…", and empty input). |
| Reduced-motion "DOM hooks" test: button/wrapper/sprite classes, sprite-in-wrapper identity, bubble absence by class, wrapper parentage | Replacement: rewritten as "keeps panel activation working independent of motion" — open shows the greeting with `aria-expanded="true"`, second activation closes with `"false"`. The test comment records that reduced-motion styling is CSS-only (jsdom cannot evaluate the media query; the component has no JS motion hook). |
| Footer cameo: `.pixel-companion--footer` locator, `SPAN` tag, inner sprite presence, inner `button`/bubble class queries, same-element identity after advancing 60s | Replacement: no button role, no img role, no live region, no greeting/button after advancing 60,000ms; the decorative root's `aria-hidden="true"` contract is retained via the aria locator. Sprite rendering is CSS background, no jsdom equivalent. |
| Per-instance bubble locators by class | Replacement: `speechBubble(container)` (aria-live locator) per rendered container; per-instance text assertions unchanged. |

Retained intentionally (not CSS/class/DOM detail): all `data-palette` assertions (explicit eid/base overrides, winter resolution, lost ramadan threading, footer winter/eid roots). `data-palette` is the sole jsdom-visible record that the palette prop/resolver threaded the correct palette to the root whose CSS sprite selectors key off it; deleting it would remove that behavior coverage with no visible alternative in jsdom. The `seasonForDate` resolver suite is untouched. `aria-expanded`/`aria-controls`/`aria-live`/`aria-hidden` assertions are accessibility behavior and are retained.

### src/components/features/home/__tests__/TerminalSession.test.tsx (P2.T2, 3341d56 + 26c3419)

Helpers now read the visible transcript: direct lines inside the aria-hidden viewport are committed pairs (command + output lines) and at most one prompt line (identified by its empty aria-hidden cursor). `promptText`, `committedCommand`, `outputLines`, `visibleCommands`, and `pairOutputLines` assert the text a viewer sees; the `74`-line `$` sign is stripped to expose the typed portion.

| Trimmed assertion(s) | Behavior replacement (or none needed) |
|---|---|
| Class locators in helpers (`.terminal-session__prompt-text`, `__command-text`, `__output-line`) | Replacement: visible-transcript helpers above; every assertion keeps its original meaning (typed prefix, committed command, output lines, ls title lists, whoami lines). |
| `.terminal-session__cursor` presence (initial prompt, final prompt) | Replacement: `promptText` is `""` at both points (retained assertions), and the final-pause advance restarts the cycle (`"c"` typed again), which is the final-prompt behavior. Cursor blink is CSS animation on an empty span. |
| `.terminal-session__pair .table-row` count 7 (profile block) | Replacement: after the `cat me.ts` commit, the visible text contains the profile lines `name: "Muhammad Ansyar Rafi Putra";`, `role: "Full Stack Developer";` (pre-existing), `stack: ["React", "Convex", "DevOps"];`, and `status: "Online";`. The 7-row count was CodeBlock table structure; its content is now asserted line by line. |
| `.terminal-session--reduced` presence | Replacement: reduced-motion test asserts `visibleCommands` equals the three commands, `promptText` null, zero timers, and no change after 60,000ms. |
| Pair counts (`.terminal-session__pair` length 3, twice; zero-projects pair count) and ls-pair selection by class + `__output-line` queries (fewer/zero reduced tests) | Replacement: `visibleCommands(container)` equals `["cat me.ts", "ls projects", "whoami"]` (before and after advancing in reduced mode; and in the zero-projects reduced test), and `pairOutputLines(viewportChildren(container)[1])` equals the titles or `[]`. |
| `.terminal-session__viewport` class locator (a11y test) and `.sr-only` class locator | Replacement: viewport located as the outermost `[aria-hidden="true"]` region and asserted `aria-hidden="true"`; profile text located by `screen.getByText(STATIC_PROFILE_TEXT)`. The `closest('[aria-hidden="true"]')` null assertion is retained: it verifies the sr-only profile stays outside the hidden transcript, which is assistive-technology exposure behavior, not styling. |
| Whole CSS-file test (`readFileSync("TerminalSession.css")`: 9-line `calc(9 * 1.5em)` viewport height + overflow hidden, cursor blink animation + keyframes, output-line nowrap/ellipsis, reduced viewport height auto/visible, reduced-motion cursor `animation: none`, and the negative reduced-block viewport-height pin) | Deleted as stylesheet pinning. Behavior replacements: the animated cycle test (typing/committing/holding/final pause/restart), the reduced-motion static tests (all three commands and ls titles rendered, no timers, never changes), and the unmount timer tests. Explicitly: the 9-line viewport height, blink animation, nowrap ellipsis, and reduced height overrides are layout/animation details with no jsdom equivalent (jsdom neither lays out nor evaluates the stylesheet); they are no longer asserted anywhere in this suite. |

Retained intentionally: the timing-constants pin (`TYPE_MS` 50, `COMMIT_PAUSE_MS` 350, `HOLD_MS` 1600, `FINAL_PAUSE_MS` 3500). These are exported pacing constants (user-perceptible timing behavior, not CSS-var/class/DOM detail) and the cycle tests advance by them, so the pin is the only guard against silent pacing drift; AC-3's prohibited categories do not include exported constant values.

## Deviations

- No files outside the Phase 2 Touches were modified; component source, the a11y suites, and the Phase 1 harness are untouched (`git status` showed only the three named test files before the evidence file).
- Content-level deletions with no jsdom behavior equivalent are recorded explicitly rather than silently dropped: TypingEffect route-source pinning and reserved-width ghost, PixelCompanion CSS-state/class hooks (idle/walk/stationary/sprite), and TerminalSession stylesheet layout pins. Each is listed in its table above with the behavior that remains asserted.
- `pnpm format` was not used; edits were hand-formatted to Biome style (double quotes, semicolons, LF, line width 100, trailing commas es5, arrow parens always) and `pnpm format:check` passes in the chain.
- Two fix-up commits beyond the per-task commits were required by failing checks and are part of the named tasks: the longest-phrase advance correction is inside bf5a26d (made before committing); the TerminalSession `visibleCommands` typing fix is a separate commit 26c3419 after the type-check failure, and the PixelCompanion reset-assertion fix is inside 3341d56 (made before committing).

## Notes

- `format:check` was re-run after this evidence file was written; result recorded in the phase report (the evidence commit follows that re-run).
- Test count delta 679 → 677 is exactly the two deleted source/stylesheet pinning tests (home-route source test in typing-effect.test.tsx; CSS-file test in TerminalSession.test.tsx). No behavior test was deleted; several were strengthened (visible cursor text, longest phrase typed in full, profile lines by content, chip-only question occurrence after reset).
- The 21 lint warnings / 1 info are pre-existing at base and unchanged (same counts as Phase 1).

## Primary verification (orchestrator)

- Re-ran the chain independently at `d07b090`: type-check clean, lint/format clean (21 pre-existing warnings / 1 info, unchanged), Vitest 79 files / 677 tests passed.
- Manual guard checks (phase_guard.py absent from repo): tree clean; diff vs `df7fef5` is exactly the three named suites + this evidence file (all inside Phase 2 Touches); no conductor state files or secrets.
- Retained-assertion justifications (`data-palette`, timing constants, aria contracts) reviewed and accepted as documented; deleted source/stylesheet pinning tests recorded explicitly with remaining behavior coverage.
- Accepted: deviations as documented above.
