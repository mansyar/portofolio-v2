# Phase R1 verification — review fixes F1–F5

Track: `20261210-burn-down-tech-debt-issues` · Branch: `chore/20261210-burn-down-tech-debt-issues` · Base: `7b674c2`

Commits:

- `b70345faad38e967afa0595942dbb582baf87280` — R1.T1 pagination links + real utilities
- `53448b7a28bb7632c290f72b037d7512e365d289` — R1.T2 dark-token pins
- `4c8a3e6e948b35e0806ccbf583cbf55c9e18530a` — R1.T1 follow-up: inert disabled links (see Deviations)

## Finding resolutions

### F1 — Pagination theme utilities emitted no CSS

Bare utility names (`border-ink-20`, `bg-ubuntu-orange-filled`, …) matched no
Tailwind theme (the project has no `@theme` block), so the built CSS contained
no rules for them. Replaced with the codebase's arbitrary-var syntax in
`src/components/ui/pagination.tsx`:

- Current page (line 81): `border-(--color-ubuntu-orange-filled) bg-(--color-ubuntu-orange-filled)` + `text-white`
- Prev/next enabled (lines 19–20): `border-(--color-border) bg-(--color-surface) text-(--color-text-primary) hover:bg-(--color-surface)`
- Focus ring (line 17): `focus-visible:outline-(--color-ubuntu-orange)` with `outline-2`/`outline-offset-2`

Built-CSS grep (`.output/public/assets/main-*.css`, after `pnpm build`) proves
the rules now exist:

```css
.border-\(--color-ubuntu-orange-filled\){border-color:var(--color-ubuntu-orange-filled)}
.bg-\(--color-ubuntu-orange-filled\){background-color:var(--color-ubuntu-orange-filled)}
.focus-visible\:outline-\(--color-ubuntu-orange\):focus-visible{outline-color:var(--color-ubuntu-orange)}
```

### F2 — Header accents used the light-flipping orange on the dark pill (3.06:1)

`src/components/Header.tsx`: active-pill text (line 49) and logo `Terminal`
icon (line 30) now use `text-(--color-ubuntu-orange-dark)`, pinning the dark
value instead of `--color-ubuntu-orange`, which flips to a light value in the
light theme. The desktop-row test assertion in
`src/components/layout/__tests__/mobile-nav.test.tsx` (line 264) was updated to
the `-dark` token.

### F3 — Pagination prev/next were buttons, not links

`src/components/ui/pagination.tsx` now renders TanStack `Link`s to `/blog`
with `search={{ page: page ± 1, category, tag }}` (prev line 59, next line 87),
so hrefs are real (`/blog?page=2&category=devops&tag=react`), and
open-in-new-tab / copy-link / no-JS navigation work. `PaginationProps` dropped
`onPageChange` and gained optional `category`/`tag`; `BlogContent`
(`src/components/features/blog/BlogContent.tsx` lines 54–58) passes the active
filters through and no longer uses `useNavigate`. `aria-label="Previous page"` /
`"Next page"` and `aria-current="page"` are kept.

Disabled treatment: the unavailable direction renders a `Link` to the current
page with `aria-disabled="true"`, `tabIndex={-1}`, and a prevented click
(lines 68/71 and 96/99) — inert (not focusable, no navigation) while keeping the
visible control and accessible name stable. This is the treatment the reviewer
suggested (`aria-disabled` + `tabIndex` on links); Biome's a11y rules reject
the alternatives (aria-label on a bare span, href-less anchor).

Tests assert rendered hrefs with filters preserved and the inert-disabled
state (`src/components/ui/__tests__/pagination.test.tsx`;
`src/components/features/blog/__tests__/blog-content.test.tsx`), using
per-file forwarding `Link` mocks (the global router mock drops `search`).

### F4 — Contact Mail/MapPin icons used light-flipping tokens on dark circles

`src/routes/contact.tsx`: `Mail` (line 103) now `text-(--color-ubuntu-orange-dark)`;
`MapPin` (line 113) now `text-(--color-terminal-green-dark)`.

### F5 — Pagination targets were 40 px (`h-10`)

`src/components/ui/pagination.tsx`: base classes (line 17) and the current-page
span (line 81) now use `h-11` (44 px), meeting the WCAG 2.5.8 target size.

## Recomputed contrast ratios

Method: WCAG relative luminance (sRGB linearization, `L = 0.2126R + 0.7152G +
0.0722B`), ratio `(L1 + 0.05) / (L2 + 0.05)`. Token values from
`src/styles/variables.css`. "Before" values are the reviewer's recomputation
(`review.md`) for the light-flipping tokens; "after" values were recomputed
for this phase.

| Pair | Foreground | Background | Before | After |
| --- | --- | --- | --- | --- |
| Header active pill text (F2) | `--color-ubuntu-orange-dark` `#ea5927` | `--color-surface-dark` `#3d0a2e` | 3.06:1 (review) | **4.65:1** |
| Header logo `Terminal` icon (F2) | `--color-ubuntu-orange-dark` `#ea5927` | `--color-surface-dark` `#3d0a2e` | 3.06:1 (review) | **4.65:1** |
| Contact `Mail` icon (F4) | `--color-ubuntu-orange-dark` `#ea5927` | `--color-surface-dark` `#3d0a2e` | 3.06:1 (review) | **4.65:1** |
| Contact `MapPin` icon (F4) | `--color-terminal-green-dark` `#4e9a06` | `--color-surface-dark` `#3d0a2e` | 2.87:1 (review) | **4.64:1** |
| Current page (F1 context, unchanged token) | `#ffffff` | `--color-ubuntu-orange-filled` `#c03d10` | 5.36:1 | 5.36:1 |

All pinned pairs now pass WCAG AA for normal text (≥ 4.5:1). Built CSS also
contains the pin utilities: `.text-\(--color-ubuntu-orange-dark\){color:var(--color-ubuntu-orange-dark)}`
and `.text-\(--color-terminal-green-dark\){color:var(--color-terminal-green-dark)}`.

## Verification commands

Run synchronously in the foreground on branch `chore/20261210-burn-down-tech-debt-issues`:

```text
pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build
exit code: 0
```

First run of the chain exited 1 at `pnpm lint` (2 errors on the new disabled
span treatment only; 21 pre-existing warnings elsewhere are untouched). The
treatment was changed to inert links, targeted lint + tests re-run clean, and
the full chain above was re-run fresh to exit 0, including a production build
whose CSS is grepped above.

## Deviations

- One extra commit (`4c8a3e6…`) for the R1.T1 disabled-link lint fix instead of
  amending `b70345f…` (amend is forbidden by the brief); R1.T3 evidence remains
  last.
- Disabled prev/next treatment: final form is an inert `Link` to the current
  page (`aria-disabled`, `tabIndex={-1}`, prevented click), per the reviewer's
  register and Biome a11y rules, rather than a non-link span.
- 21 pre-existing Biome warnings outside the Touches allowlist were left
  untouched.

## Primary verification

- 2026-12-10, primary (orchestrator): phase guard — `ok: true`,
  `can_squash: true`, no unreported commits, no secret/state violations
  (outside-touches flags are the guard's parser missing the multi-line
  Touches list; every changed file is in the plan's R1 Touches).
- Independent rerun: `pnpm type-check && pnpm lint && pnpm format:check &&
  pnpm test && pnpm build` — exit 0 (61 files / 288 tests; 21 pre-existing
  lint warnings unchanged).
- Built-CSS proof (primary, fixed-string grep over `.output/public/assets`):
  `.bg-\(--color-ubuntu-orange-filled\){background-color:var(--color-ubuntu-orange-filled)}`,
  `.text-\(--color-ubuntu-orange-dark\){color:var(--color-ubuntu-orange-dark)}`,
  `.text-\(--color-terminal-green-dark\){color:var(--color-terminal-green-dark)}`
  all present — F1/F2/F4 CSS genuinely emitted. Ratios spot-recomputed by
  primary: pinned pairs 4.65:1 / 4.64:1, white-on-filled 5.36:1 — all AA.
- Deviations accepted: extra lint-fix commit instead of amend (brief forbade
  amend); inert-Link disabled treatment (reviewer's register; Biome a11y
  rejects span/href-less alternatives).
- Squash: the four R1 commits squash into a single fix commit per track
  config (`fix(conductor): Resolve review findings F1, F2, F3, F4, F5`).
