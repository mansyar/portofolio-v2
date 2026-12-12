# Phase 1 Verification — Sanitize & Validation Pure-Logic Tests

Track: `20261212-add-pure-logic-tests` · Phase 1 of 3
Branch: `chore/20261212-add-pure-logic-tests` (base `c48fc9d`)
Worktree: `C:\Users\Ansyar\.t3\worktrees\portofolio-v2\t3-9a7eb9ac-74730eeeda44fbb6`

## Deliverables

- `src/lib/__tests__/sanitize.test.ts` — pins the `sanitizeHtml` allow/block
  contract: allowed tags/attrs/schemes survive; `script`, `style`, `iframe`,
  `object`, `embed`, `form`, `input`, `select`, `textarea`, `button` removed
  with the probed content handling; event handlers, `style`/`data-*`/`srcset`/
  `ping` attrs stripped; `javascript:`/`vbscript:`/`data:` link targets and
  `javascript:` image sources stripped (incl. cased, spaced, and
  entity-encoded forms); entity decoding, whitespace preservation, and
  malformed/empty/nullish input handled without throwing.
- `convex/__tests__/validation.test.ts` — pins every export of
  `convex/lib/validation.ts` with accept and reject cases: exact
  `ALLOWED_MIME_TYPES` contents/order, `isAllowedMimeType` accept-all-listed /
  reject-unlisted / reject-near-miss (case, whitespace, parameters, `image/jpg`
  alias), the `MAX_FILE_SIZE` / `MAX_FILE_SIZE_MB` 10 MB cap consistency, and
  `formatFileSize` boundaries (0 B, 1023 B / 1 KB edge, MB at the cap, GB).

No production code was changed (spec FR-6 / AC-6: tests-only diff; no genuine
bug in the pinned contract was exposed).

## Commands run (exact, in the worktree above)

### Targeted suites

```
pnpm exec vitest run src/lib/__tests__/sanitize.test.ts convex/__tests__/validation.test.ts
→ Test Files  2 passed (2)
→ Tests       48 passed (48)
→ EXIT:0
```

### Full verification (briefed chain)

```
pnpm type-check && pnpm lint && pnpm format:check && pnpm test
```

Results (single chained run, `FINAL_EXIT:0`):

- `pnpm type-check` → `$ tsc --noEmit`, no diagnostics, exit 0.
- `pnpm lint` → `$ biome check .` → `Checked 227 files`, `Found 21 warnings.`,
  `Found 1 info.`, exit 0. All 21 warnings are pre-existing in untouched files
  (e.g. `convex/blog.ts`, `convex/projects.ts`, `noArrayIndexKey` in existing
  components/routes); none are in the new test files. The 1 info is the
  pre-existing biome.json schema-version notice (2.6.2 vs CLI 2.6.10).
- `pnpm format:check` → same `biome check .` run as lint (identical script),
  `Found 21 warnings. Found 1 info.`, exit 0.
- `pnpm test` → `Test Files  73 passed (73)`, `Tests  617 passed (617)`,
  Duration 94.91s, exit 0.

Scoped biome on the two new files was also clean:
`Checked 2 files in 40ms. No fixes applied.` (exit 0).

Retry loop: no failures in the new suites or the full chain; zero fix retries
were needed after the full run.

## Notes / findings for the primary

- The brief's validator list (slug/email/URL/tags/required strings) does not
  exist in `convex/lib/validation.ts`; the module exports only the upload
  contract above. Tests cover every actual export with at least one accept and
  one reject/boundary case (AC-2 applied to the real surface).
- Probe observation (deliberately not pinned, not fixed): DOMPurify permits a
  `data:text/html;base64,...` URI in `<img src>`. It is inert in image context
  (no script execution), while `data:` link targets are stripped and pinned,
  and `data:image/*` in `img src` is pinned as allowed. If defense-in-depth
  URI restriction on `img src` is wanted, that is a follow-up decision, not an
  FR-6 fix.
- `target="_blank"` links keep only the authored `rel` (DOMPurify adds none);
  modern browsers imply `noopener` for `target=_blank`. Not pinned either way.
- Out-of-domain `formatFileSize` inputs (negative, NaN, ≥1 TB) are unreachable
  from `ArrayBuffer.byteLength` callers; not pinned and no speculative guard
  was added.
- Recovery note: both suites were present untracked in the primary worktree
  from the prior discarded attempt. They were verified case-by-case against
  fresh probes, augmented with four cases (object/embed removal,
  select/textarea removal, entity decoding, `pre` whitespace), and landed as
  commits `24e705c` and `59a47dd`.

## Primary verification

- Independent primary run: `pnpm type-check && pnpm lint && pnpm format:check
  && pnpm test` → `FINAL_EXIT:0`; type-check clean; lint/format 21 pre-existing
  warnings + 1 info (unchanged, none in the new test files); `pnpm test` →
  Test Files 73 passed (73), Tests 617 passed (617), Duration 66.72s.
- `phase_guard.py --phase 1` (reported commits 24e705c, 59a47dd, 762ec94,
  cfd304d): `ok: true`, clean working tree, no state/secret violations,
  evidence file present.
- Diff vs phase base `c48fc9d`: exactly the three authorized files
  (`src/lib/__tests__/sanitize.test.ts`, `convex/__tests__/validation.test.ts`,
  this evidence file). No production code changed (FR-6 / AC-6).
- Squash decision: guard reported `can_squash: true`, but history is retained
  unsquashed — this file references `24e705c`/`59a47dd`, and the dual-attempt
  sandbox recovery is audit-relevant.
- Spec deviation recorded: the brief's validator list (slug/email/URL/tags)
  does not exist in `convex/lib/validation.ts`; the suite covers every actual
  export (MIME allowlist, size caps, `formatFileSize`) with accept/reject
  cases. To be judged at review.
- Finding carried forward (not pinned, no behavior change): DOMPurify retains
  `data:text/html` in `<img src>` (inert in image context). Recommend an issue
  or a decision at the Dependabot #25 (isomorphic-dompurify 2→4) review.
