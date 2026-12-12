/**
 * Deterministic Q&A logic for the pixel companion panel (FR-2, FR-3, FR-5, FR-6).
 *
 * Pure functions of (question text, live-data snapshots): no I/O, no clock
 * reads except through an explicit timestamp parameter, so Phase 2 can feed
 * mocked Convex query results in tests. Matching is weighted word-boundary
 * phrase scoring over curated phrases per intent; ties resolve by the fixed
 * priority order below, and a zero score yields the fallback intent. Answer
 * builders then map the intent plus snapshots to ≤3 robot lines and ≤3 link
 * chips, with honest one-liners when a data source is empty.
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
  // Word-boundary matching (F2): padding both sides with spaces stops bare
  // short phrases ("hi", "work") from matching inside ordinary words
  // ("which", "framework"), while multi-word phrases still match intact.
  const padded = ` ${normalized} `;
  for (const intent of Object.keys(INTENT_PHRASES) as WeightedIntent[]) {
    for (const { phrase, weight } of INTENT_PHRASES[intent]) {
      if (padded.includes(` ${phrase} `)) {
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
  // Word-boundary matching (F2), same padding trick as the weighted phrases.
  const padded = ` ${normalized} `;
  let best: QaProjectSnapshot | undefined;
  let bestLength = 0;
  for (const project of featuredProjects) {
    // A slug's hyphen segments join with spaces under normalization, so the
    // normalized slug is matched as one phrase alongside the normalized title.
    // Individual slug segments of length >= 4 are candidates too (F4), so a
    // lone segment ("devlog" for "devlog-cms") drills down even when the
    // title differs from the slug; shorter segments are too generic to trust.
    const normalizedSlug = normalizeQuestion(project.slug);
    const slugSegments = normalizedSlug.split(" ").filter((segment) => segment.length >= 4);
    const candidates = [normalizeQuestion(project.title), normalizedSlug, ...slugSegments];
    for (const candidate of candidates) {
      if (candidate !== "" && candidate.length > bestLength && padded.includes(` ${candidate} `)) {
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

// ---------------------------------------------------------------------------
// Answer builders (FR-3, FR-5, FR-6)
//
// Snapshot fields are `undefined` while a query is still pending. Phase 2
// renders `thinking…` in that state and only calls these builders once data
// has settled, so an `undefined`/null/empty field here means settled-empty
// and yields the honest FR-6 one-liner — never a placeholder fact (FR-4).
// ---------------------------------------------------------------------------

export interface QaBlogPostSnapshot {
  slug: string;
  title: string;
}

export interface QaSkillSnapshot {
  name: string;
  category: string;
}

export interface QaProfileSnapshot {
  fullName: string;
  title?: string | undefined;
  summary?: string | undefined;
  email?: string | undefined;
  githubUrl?: string | undefined;
  linkedinUrl?: string | undefined;
  websiteUrl?: string | undefined;
}

export interface QaExperienceSnapshot {
  role: string;
  company: string;
}

/** Live-data snapshots the builders read; Convex query rows satisfy these shapes structurally. */
export interface CompanionQaSnapshot {
  featuredProjects?: readonly QaProjectSnapshot[] | undefined;
  recentPosts?: readonly QaBlogPostSnapshot[] | undefined;
  visibleSkills?: readonly QaSkillSnapshot[] | undefined;
  profile?: QaProfileSnapshot | null | undefined;
  experiences?: readonly QaExperienceSnapshot[] | undefined;
  publicSettings?: Readonly<Record<string, unknown>> | undefined;
}

export interface CompanionQaLink {
  label: string;
  href: string;
}

export interface CompanionQaAnswer {
  intent: CompanionQaIntent;
  /** Robot text, at most 3 lines (FR-4). */
  lines: string[];
  /** `lines` joined with newlines, for consumers that render plain text. */
  text: string;
  /** Link chips, at most 3 (FR-4). */
  links: CompanionQaLink[];
  project?: QaProjectSnapshot | undefined;
  /** True only for the fallback answer, where Phase 2 re-shows suggestion chips (FR-5). */
  showSuggestions: boolean;
}

export const MAX_QA_LINES = 3;
export const MAX_QA_LINKS = 3;
// The public resume content lives on the existing `/about` route
// (src/routes/about.tsx); there is no public `/resume` route (F1).
export const RESUME_HREF = "/about";

/**
 * Arrival greeting by local hour (hour < 12 morning, < 17 afternoon,
 * otherwise evening). This module is the single source (F3):
 * PixelCompanion.tsx imports and re-exports this helper, and this module
 * must not import the component (no import cycle).
 */
export function arrivalGreeting(timestamp: number): string {
  const hour = new Date(timestamp).getHours();
  if (hour < 12) {
    return "morning, human.";
  }
  if (hour < 17) {
    return "afternoon, human.";
  }
  return "evening, human.";
}

function makeAnswer(
  intent: CompanionQaIntent,
  lines: readonly string[],
  links: readonly CompanionQaLink[],
  extras: { project?: QaProjectSnapshot | undefined; showSuggestions?: boolean } = {}
): CompanionQaAnswer {
  const cappedLines = lines.filter((line) => line.trim() !== "").slice(0, MAX_QA_LINES);
  return {
    intent,
    lines: cappedLines,
    text: cappedLines.join("\n"),
    links: links.slice(0, MAX_QA_LINKS),
    project: extras.project,
    showSuggestions: extras.showSuggestions ?? false,
  };
}

export function buildGreetingAnswer(timestamp: number = Date.now()): CompanionQaAnswer {
  return makeAnswer("greeting", [arrivalGreeting(timestamp)], []);
}

export function buildFallbackAnswer(): CompanionQaAnswer {
  return makeAnswer("fallback", [FALLBACK_TEXT], [], { showSuggestions: true });
}

export function buildProjectsAnswer(snapshot: CompanionQaSnapshot = {}): CompanionQaAnswer {
  const projects = snapshot.featuredProjects ?? [];
  if (projects.length === 0) {
    return makeAnswer("projects", ["no featured projects yet. check back soon."], []);
  }
  return makeAnswer(
    "projects",
    ["featured builds, fresh from the workshop:", "tap a chip for the full case study."],
    projects.map((project) => ({
      label: project.title,
      href: `/projects/${project.slug}`,
    }))
  );
}

export function buildProjectDetailAnswer(
  project: QaProjectSnapshot | undefined
): CompanionQaAnswer {
  if (project === undefined) {
    return makeAnswer("project-detail", ["that build is not in my featured list yet."], []);
  }
  const summary =
    project.shortDescription?.trim() ||
    project.fullDescription?.trim() ||
    `no summary filed for ${project.title} yet.`;
  return makeAnswer(
    "project-detail",
    [`${project.title}: ${summary}`],
    [{ label: project.title, href: `/projects/${project.slug}` }],
    { project }
  );
}

export function buildBlogAnswer(snapshot: CompanionQaSnapshot = {}): CompanionQaAnswer {
  const posts = snapshot.recentPosts ?? [];
  if (posts.length === 0) {
    return makeAnswer("blog", ["no posts filed yet. the robot is waiting for inspiration."], []);
  }
  const top = posts.slice(0, MAX_QA_LINKS);
  return makeAnswer(
    "blog",
    ["fresh off the keyboard, human:", top.map((post) => post.title).join(", ")],
    top.map((post) => ({ label: post.title, href: `/blog/${post.slug}` }))
  );
}

export function buildSkillsAnswer(snapshot: CompanionQaSnapshot = {}): CompanionQaAnswer {
  const skills = snapshot.visibleSkills ?? [];
  if (skills.length === 0) {
    return makeAnswer("skills", ["no skill modules loaded yet. check back soon."], []);
  }
  const byCategory = new Map<string, string[]>();
  for (const skill of skills) {
    const names = byCategory.get(skill.category) ?? [];
    names.push(skill.name);
    byCategory.set(skill.category, names);
  }
  const segments = [...byCategory.entries()].map(
    ([category, names]) => `${category}: ${names.join(", ")}`
  );
  const lines = segments.slice(0, MAX_QA_LINES);
  if (segments.length > MAX_QA_LINES && lines.length > 0) {
    const lastIndex = lines.length - 1;
    lines[lastIndex] = `${lines[lastIndex]}; + ${segments.length - MAX_QA_LINES} more categories`;
  }
  return makeAnswer("skills", lines, []);
}

export function buildAboutAnswer(snapshot: CompanionQaSnapshot = {}): CompanionQaAnswer {
  const profile = snapshot.profile;
  if (profile === null || profile === undefined) {
    return makeAnswer(
      "about",
      ["no profile filed yet. the robot does not know this human that well yet."],
      []
    );
  }
  const lines = [`${profile.fullName}${profile.title ? ` — ${profile.title}` : ""}`];
  if (profile.summary?.trim()) {
    lines.push(profile.summary.trim());
  }
  const latest = snapshot.experiences?.[0];
  if (latest !== undefined) {
    lines.push(`latest gig: ${latest.role} at ${latest.company}.`);
  }
  return makeAnswer("about", lines, [{ label: "résumé", href: RESUME_HREF }]);
}

function stringSetting(
  settings: Readonly<Record<string, unknown>> | undefined,
  key: string
): string | undefined {
  const value = settings?.[key];
  return typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;
}

export function buildContactAnswer(snapshot: CompanionQaSnapshot = {}): CompanionQaAnswer {
  const settings = snapshot.publicSettings;
  const profile = snapshot.profile ?? undefined;

  const email =
    stringSetting(settings, "email") ??
    stringSetting(settings, "contactEmail") ??
    profile?.email?.trim();
  const github = stringSetting(settings, "socialGitHub") ?? profile?.githubUrl?.trim();
  const linkedin = stringSetting(settings, "socialLinkedIn") ?? profile?.linkedinUrl?.trim();
  const website = profile?.websiteUrl?.trim();
  const twitterRaw = stringSetting(settings, "socialTwitter");
  const twitter = twitterRaw
    ? twitterRaw.startsWith("http")
      ? twitterRaw
      : `https://twitter.com/${twitterRaw.replace(/^@/, "")}`
    : undefined;

  const links: CompanionQaLink[] = [];
  if (email) links.push({ label: "email", href: `mailto:${email}` });
  if (github) links.push({ label: "github", href: github });
  if (linkedin) links.push({ label: "linkedin", href: linkedin });
  if (website) links.push({ label: "website", href: website });
  if (twitter) links.push({ label: "twitter", href: twitter });

  if (links.length === 0) {
    return makeAnswer("contact", ["no contact info filed yet. check back soon."], []);
  }
  return makeAnswer(
    "contact",
    ["ways to reach this human:", `try: ${links.map((link) => link.label).join(", ")}.`],
    links
  );
}

export interface CompanionQaAnswerOptions {
  /** Timestamp for the greeting intent; defaults to now. */
  now?: number | undefined;
}

/** Builds the answer for an already-matched question (FR-3 dispatch). */
export function buildAnswer(
  match: CompanionQaMatch,
  snapshot: CompanionQaSnapshot = {},
  options: CompanionQaAnswerOptions = {}
): CompanionQaAnswer {
  switch (match.intent) {
    case "greeting":
      return buildGreetingAnswer(options.now);
    case "projects":
      return buildProjectsAnswer(snapshot);
    case "project-detail":
      return buildProjectDetailAnswer(match.project);
    case "blog":
      return buildBlogAnswer(snapshot);
    case "skills":
      return buildSkillsAnswer(snapshot);
    case "about":
      return buildAboutAnswer(snapshot);
    case "contact":
      return buildContactAnswer(snapshot);
    case "fallback":
      return buildFallbackAnswer();
  }
}

/** One-call convenience for Phase 2: match a question against the snapshot, then build its answer. */
export function answerQuestion(
  text: string,
  snapshot: CompanionQaSnapshot = {},
  options: CompanionQaAnswerOptions = {}
): CompanionQaAnswer {
  return buildAnswer(matchQuestion(text, snapshot.featuredProjects), snapshot, options);
}
