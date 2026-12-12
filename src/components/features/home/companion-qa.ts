/**
 * Deterministic Q&A logic for the pixel companion panel (FR-2, FR-5).
 *
 * Pure functions of (question text, live-data snapshots): no I/O, no clock
 * reads except through an explicit timestamp parameter, so Phase 2 can feed
 * mocked Convex query results in tests. Matching is weighted substring
 * scoring over curated phrases per intent; ties resolve by the fixed
 * priority order below, and a zero score yields the fallback intent.
 */

/** Minimal project shape the matcher needs; Convex `listFeatured` rows satisfy it. */
export interface QaProjectSnapshot {
  slug: string;
  title: string;
  shortDescription?: string | undefined;
  fullDescription?: string | undefined;
}

export type CompanionQaIntent =
  | "greeting"
  | "projects"
  | "project-detail"
  | "blog"
  | "skills"
  | "about"
  | "contact"
  | "fallback";

type WeightedIntent = "greeting" | "projects" | "blog" | "skills" | "about" | "contact";

export interface CompanionQaMatch {
  intent: CompanionQaIntent;
  normalized: string;
  scores: Readonly<Partial<Record<CompanionQaIntent, number>>>;
  project?: QaProjectSnapshot | undefined;
}

/** Locked fallback copy (FR-5). Do not reword without updating the spec. */
export const FALLBACK_TEXT =
  "i only know a few tricks: projects, blog, skills, about, contact. try one of those?";

/** Suggestion chips shown on open and after a fallback answer (FR-1, FR-5). */
export const SUGGESTION_CHIPS = [
  "show me his projects",
  "show me the blog",
  "what are his skills?",
  "how do i contact him?",
] as const;

// Fixed tie-break priority (FR-2): earlier intents win an equal score.
const INTENT_PRIORITY: readonly CompanionQaIntent[] = [
  "project-detail",
  "projects",
  "blog",
  "skills",
  "about",
  "contact",
  "greeting",
];

// A matched project title/slug is an entity mention, not a keyword: it
// outranks every weighted phrase sum so drill-down always beats the generic
// projects intent (AC-3).
const PROJECT_DETAIL_SCORE = 100;

interface WeightedPhrase {
  phrase: string;
  weight: number;
}

const INTENT_PHRASES: Record<WeightedIntent, readonly WeightedPhrase[]> = {
  greeting: [
    { phrase: "hello", weight: 3 },
    { phrase: "hey", weight: 2 },
    { phrase: "hi there", weight: 3 },
    { phrase: "hi", weight: 2 },
    { phrase: "morning", weight: 3 },
    { phrase: "afternoon", weight: 3 },
    { phrase: "evening", weight: 3 },
    { phrase: "greetings", weight: 3 },
    { phrase: "good morning", weight: 2 },
    { phrase: "good afternoon", weight: 2 },
    { phrase: "good evening", weight: 2 },
  ],
  projects: [
    { phrase: "project", weight: 3 },
    { phrase: "projects", weight: 3 },
    { phrase: "built", weight: 2 },
    { phrase: "build", weight: 2 },
    { phrase: "case study", weight: 3 },
    { phrase: "case studies", weight: 3 },
    { phrase: "what has he built", weight: 2 },
  ],
  blog: [
    { phrase: "blog", weight: 3 },
    { phrase: "blog posts", weight: 2 },
    { phrase: "post", weight: 2 },
    { phrase: "posts", weight: 2 },
    { phrase: "article", weight: 2 },
    { phrase: "articles", weight: 2 },
    { phrase: "wrote", weight: 2 },
    { phrase: "written", weight: 2 },
    { phrase: "writing", weight: 2 },
    { phrase: "dev log", weight: 3 },
  ],
  skills: [
    { phrase: "skill", weight: 2 },
    { phrase: "skills", weight: 2 },
    { phrase: "stack", weight: 3 },
    { phrase: "tech stack", weight: 2 },
    { phrase: "technologies", weight: 3 },
    { phrase: "technology", weight: 3 },
    { phrase: "tools", weight: 2 },
    { phrase: "programming", weight: 2 },
  ],
  about: [
    { phrase: "about", weight: 3 },
    { phrase: "who is", weight: 3 },
    { phrase: "who", weight: 1 },
    { phrase: "resume", weight: 3 },
    { phrase: "résumé", weight: 3 },
    { phrase: "experience", weight: 3 },
    { phrase: "career", weight: 3 },
    { phrase: "bio", weight: 2 },
    { phrase: "worked", weight: 2 },
    { phrase: "work", weight: 1 },
    { phrase: "job", weight: 2 },
  ],
  contact: [
    { phrase: "contact", weight: 3 },
    { phrase: "contact him", weight: 2 },
    { phrase: "email", weight: 3 },
    { phrase: "get in touch", weight: 4 },
    { phrase: "reach him", weight: 3 },
    { phrase: "reach", weight: 2 },
    { phrase: "hire", weight: 2 },
    { phrase: "socials", weight: 3 },
    { phrase: "social", weight: 2 },
    { phrase: "linkedin", weight: 3 },
    { phrase: "github", weight: 3 },
    { phrase: "phone", weight: 2 },
  ],
};

/**
 * Normalizes a question for scoring (FR-2): lowercase, every run of
 * non-letter/non-digit characters (punctuation, hyphens) becomes one space,
 * whitespace collapsed and trimmed. Accented letters are kept so "résumé"
 * survives as one token.
 */
export function normalizeQuestion(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** True when a submit carries no words; Phase 2 also guards this before calling (spec Edge Cases). */
export function isEmptyQuestion(text: string): boolean {
  return normalizeQuestion(text) === "";
}

function scoreWeightedIntents(normalized: string): Record<WeightedIntent, number> {
  const scores: Record<WeightedIntent, number> = {
    greeting: 0,
    projects: 0,
    blog: 0,
    skills: 0,
    about: 0,
    contact: 0,
  };
  for (const intent of Object.keys(INTENT_PHRASES) as WeightedIntent[]) {
    for (const { phrase, weight } of INTENT_PHRASES[intent]) {
      if (normalized.includes(phrase)) {
        scores[intent] += weight;
      }
    }
  }
  return scores;
}

function findFeaturedProject(
  normalized: string,
  featuredProjects: readonly QaProjectSnapshot[]
): QaProjectSnapshot | undefined {
  let best: QaProjectSnapshot | undefined;
  let bestLength = 0;
  for (const project of featuredProjects) {
    // A slug's hyphen segments join with spaces under normalization, so the
    // normalized slug is matched as one phrase alongside the normalized title.
    const candidates = [normalizeQuestion(project.title), normalizeQuestion(project.slug)];
    for (const candidate of candidates) {
      if (candidate !== "" && candidate.length > bestLength && normalized.includes(candidate)) {
        best = project;
        bestLength = candidate.length;
      }
    }
  }
  return best;
}

/**
 * Matches a question to an intent (FR-2). Empty/whitespace-only input scores
 * zero and therefore yields the fallback intent here as a defensive default;
 * the panel itself must ignore empty submits before calling (spec Edge
 * Cases), so this branch is unreachable from the UI.
 */
export function matchQuestion(
  text: string,
  featuredProjects: readonly QaProjectSnapshot[] | undefined = []
): CompanionQaMatch {
  const normalized = normalizeQuestion(text);
  const scores: Partial<Record<CompanionQaIntent, number>> = scoreWeightedIntents(normalized);

  const project = normalized === "" ? undefined : findFeaturedProject(normalized, featuredProjects);
  if (project !== undefined) {
    scores["project-detail"] = PROJECT_DETAIL_SCORE;
  }

  let intent: CompanionQaIntent = "fallback";
  let bestScore = 0;
  for (const candidate of INTENT_PRIORITY) {
    const score = scores[candidate] ?? 0;
    if (score > bestScore) {
      bestScore = score;
      intent = candidate;
    }
  }

  const match: CompanionQaMatch = { intent, normalized, scores, project };
  return match;
}
