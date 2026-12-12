# Add Cmd+K Command Palette — Specification

> Requirements are stable. Once an `FR`, `NFR`, or `AC` ID is approved, do not
> renumber it. If a requirement is removed, mark it `Withdrawn` instead of
> deleting it.

## Overview

A public command palette (Phase 11-lite, drains roadmap RM-8) opened with
Cmd+K/Ctrl+K or a visible header button, offering grouped quick-navigation
over the static public pages, published projects, and published blog posts.
Matching reuses the RM-6 blog-search AND-token semantics on the client, and
project/post entries load lazily on first open so no public page pays for
them until the palette is invoked.

## Problem / Motivation

Seven public routes plus a growing set of projects and posts are reachable
only via header links and scrolling, and blog search works only on `/blog`.
Keyboard-first and returning visitors have no quick jump to a known page or
post, and a terminal-native interface conspicuously lacks its idiomatic
Cmd+K. If unsolved, navigation stays mouse-and-scroll only and the RM-6
search foundation remains confined to a single route.

## Goals & Success Metrics

- **Goal:** From anywhere on the public site, reach any page, project, or
  post in at most two actions (open palette, Enter/click).
- **Metric:** All acceptance criteria below pass under the existing gates
  (`pnpm typecheck`, `pnpm lint`, component/unit tests, `pnpm build`,
  `pnpm test:coverage` above the 40/30 floor) with no added payload on
  pages where the palette is never opened.

## Scope

### In Scope

- Palette component mounted on public pages only, plus a header trigger
  button (desktop row and mobile row) for discoverability and touch devices.
- Cmd+K (macOS) / Ctrl+K toggle; inert while typing in form fields;
  Escape closes; arrow keys + Enter operate the list; mouse hover/click
  select with parity.
- Entries: the seven static public pages (home, about, skills, projects,
  blog, uses, contact) with keywords; visible projects via the existing
  public project query; published posts via the existing public blog query.
- AND-token, case-insensitive matching over title/excerpt/keywords,
  mirroring RM-6 semantics; results grouped Pages / Projects / Blog posts.
- Empty query lists pages; lazy project/post load on first open with
  session caching; pages searchable immediately while content loads.
- Accessible dialog: labelled input, listbox/option semantics, focus
  trapped while open and restored on close, closes on route change,
  navigation via the router on selection.
- Terminal-register microcopy for the input placeholder and states.

### Out of Scope

- Admin palette, admin entries, or admin mount (deferred follow-up).
- `j`/`k` list navigation, `g`-chord go-to shortcuts, `/` shortcut.
- Fuzzy scoring or relevance ranking beyond RM-6 token semantics.
- Skill/uses item-level entries (their pages are the entries).
- Quick actions (e.g. download resume), recents/frecency history.
- Schema changes, a search-index table, or any change to `/blog?q=`.

## Functional Requirements

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-1 | Cmd+K/Ctrl+K toggles the palette on public pages, and a visible header button opens it; admin routes never mount it | must |
| FR-2 | The shortcut is ignored while typing in an input, textarea, select, or contentEditable element (the palette's own input excepted); Escape closes the palette | must |
| FR-3 | Results are grouped Pages / Projects / Blog posts from the seven static pages plus visible projects and published posts via existing public queries; drafts and future-dated posts never appear | must |
| FR-4 | Matching is AND-token and case-insensitive: every whitespace-separated token must appear in the entry's title/excerpt/keywords haystack (RM-6 semantics) | must |
| FR-5 | An empty or whitespace-only query lists the pages; a query with no matches shows a no-results state naming the query and the next action | must |
| FR-6 | Enter or click navigates via the router and closes the palette; the active entry is visibly indicated and mouse/keyboard selection reach parity | must |
| FR-7 | Projects/posts load lazily on first open and cache for the session; no query runs before first open, and pages remain searchable while content loads | must |
| FR-8 | While open, the palette is a modal dialog with a labelled input and listbox/option semantics; focus is trapped, restored on close, and the palette closes on route change | must |

## Non-Functional Requirements

| ID | Requirement |
| --- | --- |
| NFR-1 | WCAG 2.2 AA: visible focus, targets at least 44px, no colour-only active indication, and no behaviour that depends on animation under `prefers-reduced-motion` |
| NFR-2 | No public-bundle or no-JavaScript regression: palette data loads only on invocation, admin routes are unaffected, and public pages remain fully readable without JavaScript (progressive enhancement) |
| NFR-3 | No schema changes, no new dependencies (hand-built primitive per product guidelines), no secrets or environment surface changes |
| NFR-4 | Microcopy follows the terminal register: terse, sentence-case labels and states that name the fact plus the next action |

## Acceptance Criteria

| ID | Criterion | Verifies |
| --- | --- | --- |
| AC-1 | Cmd+K and Ctrl+K each open/toggle the palette on a public page; the header button opens it on desktop and mobile layouts | FR-1 |
| AC-2 | With focus in a form field, Cmd/Ctrl+K does not open the palette; inside the palette it toggles closed; Escape closes from the input and from any focused entry | FR-2 |
| AC-3 | Seeded visible project and published post appear under their groups; a seeded draft project and draft/future post never appear | FR-3 |
| AC-4 | Multi-token queries match only entries containing every token (case-insensitive, order-independent); repeated/extra whitespace tokens behave as the trimmed token set | FR-4 |
| AC-5 | Empty and whitespace-only queries list the seven pages; an unmatched query shows the named no-results state | FR-5 |
| AC-6 | Arrow keys move the active entry across groups, Enter navigates to the entry's route and closes, and click does the same; the active entry is visibly indicated | FR-6 |
| AC-7 | No project/post query fires before first open (asserted by query-call counting); pages filter during loading; a second open in the same session reuses the cache | FR-7 |
| AC-8 | Opening moves focus into the palette input, Tab stays trapped, closing restores focus to the invoker, and navigating by any other means closes the palette | FR-8 |
| AC-9 | On admin routes the palette never mounts, the shortcut does nothing, and no trigger button renders | FR-1, NFR-2 |

## Edge Cases

- Whitespace-only query is treated as empty, matching RM-6.
- Identical titles across types (a project and a post) are disambiguated by group headings and type labels, never merged.
- Lazy-load failure (network/Convex error) leaves Pages fully working and shows a fact-plus-next-action error state with retry on reopen.
- Long result lists scroll within the dialog rather than extending the page.
- Mobile/touch visitors use the header button; no keyboard is assumed.
- Rapid open/close toggling and route changes mid-load never leave a stale dialog or trapped focus.

## Dependencies

- **Tracks:** none blocking. RM-6 (blog full-text search semantics) and RM-16 (deterministic Q&A panel dialog patterns) are complete precedents, not prerequisites.
- **External:** none. Existing public queries `api.projects.listVisible` and `api.blog.listPublished` (first page, `pageSize` 50 = its `MAX_PAGE_SIZE`) supply the entries; no new backend surface.

## Open Questions & Assumptions

- **Assumption:** The posts index covers the first 50 published posts (the query's own cap); the current corpus is far below that, and paging the palette corpus is a recorded follow-up if it ever matters.
- **Assumption:** Static page keywords are a small hardcoded list co-located with the page entries; the seven routes are stable.
- **Assumption:** Admin palette, quick actions, recents, `j`/`k`, and `g`-chords are deferred follow-ups, each promotable from the roadmap on its own merit.

## References

- `docs/PROGRESS.md` Phase 11 (Cmd+K) and Phase 11-lite scoping
- `conductor/roadmap.md` RM-8
- `conductor/archive/20261212-add-blog-full-text-search/spec.md` (RM-6 matching semantics)
- `conductor/archive/20261212-add-deterministic-qa-panel/` (RM-16 dialog/panel precedent)
- `conductor/product-guidelines.md` (accessibility and terminal-register rules)
