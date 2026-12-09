# Conductor Roadmap

<!-- next-rm-id: 10 -->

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
| RM-2 | Fill conductor agent shell allowlists and clear doctor errors | chore | high | — | — | user |

## Next

| id | title | type | priority | depends_on | track | origin |
| --- | --- | --- | --- | --- | --- | --- |
| RM-3 | Add project case-study pages (PROGRESS Phase 10) | feature | high | RM-1 | — | user |
| RM-4 | Add content-freshness signals to the admin dashboard | feature | medium | — | — | user |
| RM-5 | Burn down open tech-debt issues and reconcile stale docs | chore | medium | — | — | user |
| RM-9 | Rewrite stored ansyar-world.top URLs (storage images, demo links, blog content) to ansyar.dev | bug | medium | 20261210-complete-ansyar-dev-domain-migration | [20261210-rewrite-stored-old-domain-urls](./tracks/20261210-rewrite-stored-old-domain-urls/index.md) | conductor-implement:20261210-complete-ansyar-dev-domain-migration |

## Later

| id | title | type | priority | depends_on | track | origin |
| --- | --- | --- | --- | --- | --- | --- |
| RM-6 | Add blog full-text search | feature | medium | — | — | user |
| RM-7 | Plan Vite 8 / Convex upgrades and add dependency-update automation | chore | medium | — | — | user |
| RM-8 | Add Cmd+K command palette and keyboard navigation (Phase 11-lite) | feature | low | — | — | user |

## Dropped

| id | title | reason |
| --- | --- | --- |
