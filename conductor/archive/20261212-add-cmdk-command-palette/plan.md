# Add Cmd+K Command Palette — Implementation Plan

> **Branch:** `feat/20261212-add-cmdk-command-palette`
> **Base:** `main` @ `df801da1ede0d740aeaabb50492989127f8e6723`
>
> Phase states are `pending`, `in_progress`, `verified`, `failed`, or `blocked`.
> Only the primary agent writes this file. Phase subagents report results and the
> primary records them.

## Phase 1: Palette Core — Matcher and Entries

- **Goal:** A pure, fully tested matching/entry core exists: AND-token matcher mirroring RM-6, static page entries, and project/post entry builders with grouping.
- **Depends on:** none
- **Covers:** FR-3, FR-4, FR-5, AC-3, AC-4, AC-5
- **Touches:** `src/lib/nav-destinations.ts`, `src/components/Header.tsx`, `src/components/command-palette/matcher.ts`, `src/components/command-palette/entries.ts`, `src/components/command-palette/__tests__/matcher.test.ts`, `src/components/command-palette/__tests__/entries.test.ts`
- **Verification:** `pnpm exec vitest run src/components/command-palette/__tests__/`
- **Status:** verified

- [x] **P1.T1: Extract shared nav destinations** — covers: FR-3
  - [x] **P1.T1.1: Move `NAV_DESTINATIONS` from `Header.tsx` to `src/lib/nav-destinations.ts` and import it in Header (behaviour unchanged)**
- [x] **P1.T2: AND-token matcher** — covers: FR-4, AC-4
  - [x] **P1.T2.1: `tokenize(query)` mirroring `convex/blog.ts:71` (trim, lowercase, split `/\s+/`, drop empties)**
  - [x] **P1.T2.2: `matchesEntry(tokens, haystack)` — every token substring-present, case-insensitive**
- [x] **P1.T3: Entry builders** — covers: FR-3, FR-5, AC-3, AC-5
  - [x] **P1.T3.1: `PAGE_ENTRIES` from nav destinations plus per-page keywords**
  - [x] **P1.T3.2: Project/post entry mapping from `listVisible` / `listPublished` result shapes (title, slug route, excerpt) with Pages/Projects/Posts grouping**
- [x] **P1.T4: Matcher and entry tests** — covers: AC-4, AC-5
  - [x] **P1.T4.1: Token cases — repeated tokens, extra whitespace, case, order-independence, whitespace-only = empty**

## Phase 2: Palette UI, Shortcut, and Mounting

- **Goal:** The palette is mounted on public pages and fully operable: shortcut + button triggers, lazy data, keyboard/mouse selection, accessible dialog behaviour.
- **Depends on:** Phase 1
- **Covers:** FR-1, FR-2, FR-6, FR-7, FR-8, AC-1, AC-2, AC-6, AC-7, AC-8
- **Touches:** `src/components/command-palette/CommandPalette.tsx`, `src/components/command-palette/use-command-palette.ts`, `src/components/command-palette/__tests__/command-palette.test.tsx`, `src/components/Header.tsx`, `src/routes/__root.tsx`
- **Verification:** `pnpm exec vitest run src/components/command-palette/__tests__/ && pnpm typecheck && pnpm lint`
- **Status:** verified

- [x] **P2.T1: Provider and shortcut hook** — covers: FR-1, FR-2, FR-8, AC-1, AC-2, AC-9
  - [x] **P2.T1.1: Open state + Cmd/Ctrl+K toggle with typing-guard (input/textarea/select/contentEditable; palette input excepted)**
  - [x] **P2.T1.2: `/admin` pathname guard — inert, no mount, no trigger**
  - [x] **P2.T1.3: Close on Escape and on route change; focus trap and restore to invoker**
- [x] **P2.T2: Dialog UI** — covers: FR-6, FR-8, AC-6, AC-8
  - [x] **P2.T2.1: Modal dialog with labelled input (`>` prompt), grouped listbox/options, visible active entry, ≥44px targets**
  - [x] **P2.T2.2: Arrow/Home/End + Enter navigation with mouse parity; scrollable list region**
  - [x] **P2.T2.3: Loading, no-results (named query + next action), and load-error states in terminal-register copy**
- [x] **P2.T3: Lazy data wiring** — covers: FR-7, AC-7
  - [x] **P2.T3.1: First open fetches `api.projects.listVisible` and `api.blog.listPublished({ page: 1, pageSize: 50 })`; session cache in provider state; Pages filter immediately**
- [x] **P2.T4: Mounting and triggers** — covers: FR-1, AC-1, AC-9
  - [x] **P2.T4.1: Provider mounted in `__root.tsx` beside `ToastProvider`; header trigger buttons in desktop and mobile rows (hidden on admin)**
- [x] **P2.T5: Component tests** — covers: AC-1, AC-2, AC-6, AC-7, AC-8, AC-9
  - [x] **P2.T5.1: Open via shortcut/button, typing-guard, toggle/Escape close, keyboard selection navigates and closes**
  - [x] **P2.T5.2: Query-call counting proves no fetch before first open and cache reuse; focus trap/restore; admin inert**

## Phase 3: Integration Verification

- **Goal:** Full gates green and manual walks recorded; PROGRESS Phase 11-lite updated.
- **Depends on:** Phase 2
- **Covers:** AC-9, NFR-1, NFR-2, NFR-3, NFR-4
- **Touches:** `docs/PROGRESS.md`, `conductor/tracks/20261212-add-cmdk-command-palette/verification/`
- **Verification:** `pnpm test:coverage && pnpm build && pnpm lint`
- **Status:** verified

- [x] **P3.T1: Full gate run** — covers: NFR-2, NFR-3 ← verified (phase-3.md)
  - [x] **P3.T1.1: `pnpm test:coverage` above the 40/30 floor, `pnpm build`, `pnpm typecheck`, lint with no new findings over baseline**
- [x] **P3.T2: Manual walks** — covers: NFR-1, NFR-4, AC-9 ← verified (phase-3.md)
  - [x] **P3.T2.1: Keyboard-only open→navigate→close; dark/light contrast; mobile button; admin inert; reduced-motion spot-check — recorded in `verification/phase-3.md`**
- [x] **P3.T3: PROGRESS update** — covers: NFR-4 ← verified (phase-3.md)
  - [x] **P3.T3.1: Mark Phase 11-lite shipped in `docs/PROGRESS.md` (remaining Phase 11 items stay listed)**
