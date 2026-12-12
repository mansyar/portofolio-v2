# Conductor Roadmap

<!-- next-rm-id: 24 -->

> Planned and future work. The roadmap stores **intent** — ordering, priority,
> and dependencies — not live state. `conductor-status` joins every entry whose
> `track` column is filled to that track's real metadata and registry state, so
> this file never has to be kept in sync by hand. Reorder rows within a bucket
> to set sequence. The roadmap is forward-looking: when a track completes, the
> completion commit removes its row — there is no Done bucket. Abandoned tracks
> move to `Dropped` with an `abandoned after <track-id>` reason. Use
> `conductor-roadmap` to add, refine, promote, or drop items; do not hand-edit
> the `id` or `track` columns.

## Now

| id | title | type | priority | depends_on | track | origin |
| --- | --- | --- | --- | --- | --- | --- |
| RM-8 | Add Cmd+K command palette and keyboard navigation (Phase 11-lite) | feature | low | — | [20261212-add-cmdk-command-palette](./archive/20261212-add-cmdk-command-palette/index.md) | user |

## Next

| id | title | type | priority | depends_on | track | origin |
| --- | --- | --- | --- | --- | --- | --- |
| RM-18 | Speed up test harness: node environment for Convex tests, ratchet coverage floor to current actuals | chore | high | — | — | user |
| RM-19 | Add tests for untested pure logic: sanitize, validation, hooks, heading-ids | chore | medium | — | — | user |
| RM-22 | Add minimal Playwright browser smoke tests or formally accept smoke-workflow-only coverage | feature | medium | — | — | user |

## Later

| id | title | type | priority | depends_on | track | origin |
| --- | --- | --- | --- | --- | --- | --- |
| RM-20 | Remove dead tests and harden determinism: delete helpers.test.ts, setSystemTime in freshness tests, shared fake-timer helper | chore | low | — | — | user |
| RM-21 | Consolidate a11y test harness and trim implementation-detail assertions (typing-effect, PixelCompanion, TerminalSession) | refactor | low | RM-20 | — | user |
| RM-23 | Deepen RichTextEditor and BlogPostForm test coverage | chore | low | — | — | user |

## Dropped

| id | title | reason |
| --- | --- | --- |
| RM-2 | Fill conductor agent shell allowlists and clear doctor errors | completed via 20261210-burn-down-tech-debt-issues |
| RM-6 | Add blog full-text search | completed via 20261212-add-blog-full-text-search |
