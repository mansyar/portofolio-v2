# Add deterministic Q&A panel to pixel companion — Specification

> Requirements are stable. Once an `FR`, `NFR`, or `AC` ID is approved, do not
> renumber it. If a requirement is removed, mark it `Withdrawn` instead of
> deleting it.

## Overview

Add a deterministic Q&A chat panel to the pixel companion: activating the
hero companion opens a terminal-styled dialog panel where visitors type
(or tap suggested) questions about the portfolio and get robot-voiced
answers built from the site's live Convex data — projects, blog posts,
skills, experience, contact/socials. Matching is pure keyword-weighted
intent scoring over a curated intent set (no LLM, no external service).
Promoted from roadmap RM-16 (feature, medium), building on RM-11
(companion), RM-13 (contextual speech), RM-14 (variants), and RM-15
(seasonal palettes).

## Problem / Motivation

The companion can greet and react, but it cannot answer. Visitors who
want to know what has been built, what the stack is, or how to make
contact must hunt through sections. A deterministic panel turns the
robot into a guide over the site's own live content: predictable answers,
fully unit-testable, zero inference cost, and no hallucination surface —
every fact comes from the same public queries the pages themselves use.

## Goals & Success Metrics

- **Goal:** From the hero, a visitor can ask the companion common
  portfolio questions in plain words and receive accurate, linked answers
  from live data, with an honest fallback for anything outside the
  supported set.
- **Metric:** Matcher unit tests pin every intent, the drill-down, the
  tie-break, and the fallback; component tests pin open/seed/submit/
  close/reset behavior against mocked live queries.

## Scope

### In Scope

- Anchored dialog panel opened by hero-companion activation (autofocus
  input, Esc/close, focus return, polite live region for answers).
- Pure deterministic matcher: normalization, weighted intent phrases,
  fixed tie-break priority, project-title drill-down, fallback threshold.
- Intent answers templated from live queries (`projects.listFeatured`,
  `blog.listRecent`, `skills.listVisible`, `resume.getProfile` +
  `resume.getExperiences`, `settings.getPublic`) with link chips
  (case studies, blog posts, résumé, socials).
- Suggestion chips on open and after fallback; `thinking…` pending state;
  per-intent empty states; session-only history reset on reopen.
- Component + matcher tests; RM-13 hero-bubble tests revised to panel
  expectations (lost-variant bubble tests remain).

### Out of Scope

- LLM or any external inference/network API; free-form generation.
- Panel entry points other than the hero companion (lost variant keeps
  its bubble; footer stays silent; no mobile entry point in v1 — the
  companion renders at `lg+` only).
- Multi-turn memory/context, persisted history (localStorage), or
  cross-session personalization.
- Blog-post title drill-down, site search, contact-form submission from
  the panel, voice/audio.
- Seasonal speech lines or palette changes (RM-15 already shipped
  palettes; this track is visual-only-neutral to them).

## Functional Requirements

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-1 | Panel lifecycle: activating the **hero** companion opens the panel instead of the speech bubble. The button gains `aria-expanded`/`aria-controls`; the panel is `role="dialog"` with an accessible label, autofocuses its input on open, and Esc or its close control dismisses it and returns focus to the companion button. Closing unmounts the panel; reopening resets history to a single seed message — the RM-13 arrival greeting for the local hour (`morning, human.` / `afternoon, human.` / `evening, human.`) — plus suggestion chips | must |
| FR-2 | Deterministic matcher (pure function, no I/O): normalize input (lowercase, trim, strip punctuation, collapse whitespace), score curated weighted phrases per intent by substring match, highest score wins; ties break by fixed priority project-detail > projects > blog > skills > about > contact > greeting; a zero score yields the fallback intent. Project-detail detection: the normalized message contains a featured project's normalized title (or slug segments) as a substring | must |
| FR-3 | Live answers per intent: **projects** → short robot line + chips (≤3) to featured projects' case studies (`/projects/$slug`); **project-detail** → that project's summary line + its single case-study chip; **blog** → latest-3 `blog.listRecent` titles + chips (`/blog/$slug`); **skills** → visible skill categories with their skill names summarized in text; **about** → profile name/title/summary + most recent experience entry + résumé chip; **contact** → public settings socials/email rendered as chips/links; **greeting** → the arrival-greeting line for the current local hour | must |
| FR-4 | Rendering: user and robot bubbles in send order; robot answers are ≤3 lines of text followed by at most 3 link chips; while the intent's live data is pending the bubble shows `thinking…` (never a placeholder fact); suggestion chips (shown on open and after fallback) submit their text as a user question | must |
| FR-5 | Fallback: below-threshold/unmatched input answers with exactly `i only know a few tricks: projects, blog, skills, about, contact. try one of those?` and re-shows the suggestion chips | must |
| FR-6 | Empty states: when the intent's live data is empty (no featured projects, no posts, no visible skills, no profile), the robot answers an honest one-liner (e.g. `no featured projects yet. check back soon.`) instead of crashing or inventing facts | must |
| FR-7 | Non-regression: the lost variant's bubble + contextual engine (RM-13 precedence, lost pool), the footer silent cameo, palettes/season resolver (RM-15), walk/hop/idle timelines, and reduced-motion behavior are unchanged. Only the hero variant's activation behavior changes (bubble → panel) | must |
| FR-8 | Tests: matcher unit tests (representative phrasings per intent incl. greeting/projects/blog/skills/about/contact, project drill-down title match, tie-break case, case/punctuation normalization, below-threshold fallback); answer-builder tests (caps at 3 chips, empty-data one-liners); component tests (open seeds greeting+chips at mocked hour, input submit and chip submit render mocked-query answers, `thinking…` while pending, Esc/close + focus return, reopen resets history, lost bubble intact, footer still non-interactive) | must |

## Non-Functional Requirements

| ID | Requirement |
| --- | --- |
| NFR-1 | No LLM or external API; no new dependencies; no persistence (no localStorage/sessionStorage) |
| NFR-2 | Panel data loads lazily on first open via non-suspense queries; the hero never blocks or shifts on panel data |
| NFR-3 | Matcher and answer builders are pure functions of (text, live-data snapshots) — deterministic under test with mocked queries and clock |
| NFR-4 | Panel transitions respect `prefers-reduced-motion` (no animated open/close under reduced motion, consistent with existing companion rules) |

## Acceptance Criteria

| ID | Criterion | Verifies |
| --- | --- | --- |
| AC-1 | Opening the panel at a mocked morning hour seeds exactly `morning, human.` plus the four suggestion chips; input is focused | FR-1 |
| AC-2 | "what projects has he built?" renders the projects answer with ≤3 case-study chips built from mocked `listFeatured` data | FR-3, FR-4 |
| AC-3 | Naming a featured project returns that project's summary + single case-study chip and beats the generic projects intent | FR-2, FR-3 |
| AC-4 | Unmatched text returns the locked FR-5 fallback line and re-shows suggestion chips | FR-5 |
| AC-5 | Esc closes the panel and focus returns to the companion button; reopening shows only the greeting seed (history reset) | FR-1 |
| AC-6 | The 404 lost robot still shows contextual bubbles on activation; the footer cameo exposes no button/bubble; palettes still resolve by date | FR-7 |
| AC-7 | Empty mocked data per intent yields the FR-6 one-liners with no crash; pending data shows `thinking…` | FR-4, FR-6 |
| AC-8 | Full verification green including build; lost/footer/palette tests pass unmodified | FR-8 |

## Edge Cases

- Empty or whitespace-only submit is ignored (no bubble, no matcher call).
- A message matching several intents equally resolves by the FR-2 priority order (e.g. "blog projects" → projects).
- Very long inputs are normalized and scored the same way; no length cap errors (substring scoring degrades to fallback).
- Query errors/undefined data during pending render as `thinking…` only while loading; settled-empty data uses FR-6 one-liners.
- Closing the panel mid-`thinking…` unmounts cleanly (no setState after unmount from late query resolutions).

## Dependencies

- **Tracks:** `20261211-add-pixel-companion-hero` (RM-11),
  `20261212-add-contextual-speech-lines` (RM-13),
  `20261212-add-pixel-companion-cameos` (RM-14), and
  `20261212-add-seasonal-palette-variants` (RM-15) — complete and merged
  (RM-15 merged as PR #37, commit `d6a699e`, ancestor of this track's
  base); satisfied.
- **External:** existing public Convex queries listed in FR-3 (no new
  backend endpoints required).

## Open Questions & Assumptions

- **Assumption (owner-approved design):** hero activation opens the panel
  *instead of* the bubble — one interaction system per variant, reducing
  hero test churn to a deliberate revision (FR-7), with the bubble
  preserved where it still shines (the 404 lost robot).
- **Assumption:** fixed tie-break priority (FR-2) with project-detail
  first reads naturally; keyword weights are named constants tunable
  later without redesign.
- **Assumption:** résumé route path and settings social fields are read
  from the live route/query shapes at implementation time (impl verifies
  against `routeTree.gen.ts` / `settings.getPublic` return shape).
- **Assumption:** desktop-hero-only scope is acceptable for v1 because
  the companion itself only renders at `lg+` today; a mobile entry point
  can be its own follow-up.

## References

- Roadmap RM-16 (`conductor/roadmap.md`)
- `src/components/features/home/PixelCompanion.tsx` (hero/lost/footer dispatch, palette prop)
- `src/components/features/home/PixelCompanion.css` (stationary modifiers, timelines)
- `convex/projects.ts` (`listFeatured`), `convex/blog.ts` (`listRecent`),
  `convex/skills.ts` (`listVisible`), `convex/resume.ts` (`getProfile`,
  `getExperiences`), `convex/settings.ts` (`getPublic`)
