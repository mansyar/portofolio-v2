# Review — 20261210-rewrite-stored-old-domain-urls

## Verdict: PASS

Independent strict review (`conductor-reviewer`) of the full track diff
`d84c8ae..a511df6` against `spec.md` (FR-1..FR-6, AC-1..AC-6, NFR-1..NFR-3),
the style guides, and the phase/integrated verification evidence.

Requirements coverage at review: FR-1, FR-2, FR-3, FR-5, FR-6, NFR-1,
NFR-2, NFR-3 and AC-1..AC-6 **met**; FR-4 **partial** (fixture-seed gap, F1).

## Findings

| ID | Severity | Summary | Disposition |
| --- | --- | --- | --- |
| F1 | minor | Fixtures seeded clean values, not old-domain values, in `usesItems.imageUrl` and `siteSettings.key` — no rewrite proof for those two fields | **Fixed in fix round 1** (`6640d43`): new fifth test seeds both fields with old-domain values and asserts scan R1/R4 counts plus post-apply rewrites |
| F2 | minor | Port, protocol-relative, `http://`, uppercase-host and lookalike-host regex cases implemented but not fixture-covered | **Fixed in fix round 1** (`6640d43`): same test asserts port/scheme/protocol-relative preservation, uppercase-subdomain handling, and lookalikes (`xansyar-world.top`, `ansyar-world.top.evil.com`) untouched |

Style note (addressed): a comment on `rewriteStoredDomainUrls` now ties the
`requireAdmin` omission to the internal-only, dashboard-invoked rationale
(`6640d43`), matching the `seed.ts` internalMutation precedent.

Noted, not findings: the hand-amended `convex/_generated/api.d.ts` is correct
and safe (type-only registration; re-run `convex codegen` once
`CONVEX_DEPLOYMENT` is configured — expected no-op); full-table `collect()`
scans are necessary for an inventory over portfolio-scale tables;
`pnpm test:coverage` is not part of this track's plan verification commands
(merge-gate ratchet, pre-existing state).

## Verification after fix round 1

- `pnpm exec vitest run convex/__tests__/domainRewrite.test.ts` — 5/5 passed.
- `pnpm test` — full suite PASS (261 tests, exit 0).
- `pnpm type-check` — PASS. `pnpm format:check` — PASS (21 pre-existing
  warnings in untouched files only). One format error introduced by the fix
  was auto-fixed and re-verified before commit.

## Overrides

None. No findings were waived; both minor findings were fixed within the
single allowed fix round.
