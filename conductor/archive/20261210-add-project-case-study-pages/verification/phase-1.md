# Phase 1 Verification — Case-study fields persist end-to-end

- Phase: 1 — Case-study fields persist end-to-end
- Track: 20261210-add-project-case-study-pages
- Date: 2026-12-10
- Branch: t3/conductor-implement-project-case-study-pages
- Base: e3ae0b0
- Commits: 7959341, 448c53f, 6fa5d8d
- Result: PASS

## Commands

Command (run in the foreground, in sequence on Windows PowerShell capturing each exit code):

```bash
pnpm type-check && pnpm lint && pnpm format:check && pnpm test
```

| Step | Command | Exit code | Summary |
| --- | --- | --- | --- |
| 1 | `pnpm type-check` | 0 | `tsc --noEmit` passed with no output |
| 2 | `pnpm lint` | 0 | Biome check of 200 files passed; 21 pre-existing warnings, no errors |
| 3 | `pnpm format:check` | 0 | Biome check passed; no formatting errors (same 21 pre-existing warnings) |
| 4 | `pnpm test` | 0 | Vitest: 59 test files passed, 266 tests passed |

Note: the first `pnpm lint` run failed only on formatting in the new
`convex/__tests__/projects.caseStudy.test.ts`. `pnpm format` was run (fixed
1 file), then the full chain above was re-run from `pnpm type-check` and
passed. This was one fix retry.

## Tasks

- P1.T1 Done — `role`, `timeline`, `metrics` added as `v.optional(v.string())`
  to the `projects` table in `convex/schema.ts` and to both `create` and
  `update` mutation args in `convex/projects.ts`, following the existing
  narrative-field pattern. Existing documents remain valid; no migration.
- P1.T2 Done — Role and Timeline text inputs and a Metrics (Markdown) textarea
  added to the narrative group in `ProjectForm.tsx` after Outcome, each with a
  visible associated `<label>`. `ProjectFormData` accepts the three fields,
  initialises them from existing project data, and submits trimmed values with
  empty/whitespace-only input mapped to `undefined`. The new-project route
  supplies empty-string defaults and the edit route maps the fields from the
  loaded project (`isVisible` gate untouched).
- P1.T3 Done — Added `convex/__tests__/projects.caseStudy.test.ts` (create
  round-trip via `bySlug`, omitted fields stored as undefined, update
  persistence, `bySlug` still gated by `isVisible`) and extended
  `ProjectForm.test.tsx` (labelled rendering after Outcome, edit-mode initial
  values, trimmed submit values, empty inputs omitted as `undefined`). No
  existing assertions weakened or deleted.

## Acceptance Criteria

| ID | Criterion | Evidence | Status |
| --- | --- | --- | --- |
| AC-1 | Mutation round-trip persists role/timeline/metrics; omitted stay undefined | `projects.caseStudy.test.ts` | PASS |
| AC-2 | Form: three labelled fields render, edit initials appear, submit payload carries them (empty → undefined) | `ProjectForm.test.tsx` | PASS |

## Manual checks

None — form and mutation round-trips are covered by the automated tests above;
no skill-library render round-trip was performed.

## Deviations

None. Within the touched edit route, the existing `challenge`/`approach`/
`outcome` fields were also mapped from the loaded project so the narrative
group round-trips on the edit page; this uses no file outside Touches.

## Blockers

None.

## Primary verification

Primary verified 2026-12-10: guard `ok: true` / `can_squash: true`;
independent spot re-run `pnpm vitest run convex/__tests__/projects.caseStudy.test.ts src/components/features/__tests__/ProjectForm.test.tsx` — 2 files, 8 tests passed, exit 0.
