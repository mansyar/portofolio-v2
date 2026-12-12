# Conductor Roadmap

<!-- next-rm-id: 17 -->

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

## Next

| id | title | type | priority | depends_on | track | origin |
| --- | --- | --- | --- | --- | --- | --- |

## Later

| id | title | type | priority | depends_on | track | origin |
| --- | --- | --- | --- | --- | --- | --- |
| RM-6 | Add blog full-text search | feature | medium | — | — | user |
| RM-12 | Add wrapper hop reaction to pixel companion | feature | medium | 20261211-add-pixel-companion-hero | [20261212-add-wrapper-hop-reaction](./tracks/20261212-add-wrapper-hop-reaction/index.md) | user |
| RM-16 | Add deterministic Q&A panel to pixel companion | feature | medium | 20261211-add-pixel-companion-hero | — | user |
| RM-8 | Add Cmd+K command palette and keyboard navigation (Phase 11-lite) | feature | low | — | — | user |
| RM-13 | Add contextual speech lines to pixel companion | feature | low | 20261211-add-pixel-companion-hero | — | user |
| RM-14 | Add pixel companion cameos (404 and footer) | feature | low | 20261211-add-pixel-companion-hero | — | user |
| RM-15 | Add seasonal palette variants for pixel companion | feature | low | 20261211-add-pixel-companion-hero | — | user |

## Dropped

| id | title | reason |
| --- | --- | --- |
| RM-2 | Fill conductor agent shell allowlists and clear doctor errors | completed via 20261210-burn-down-tech-debt-issues |
