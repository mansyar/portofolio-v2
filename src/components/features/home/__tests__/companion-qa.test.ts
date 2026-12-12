import { describe, expect, it } from "vitest";
import {
  FALLBACK_TEXT,
  MAX_QA_LINKS,
  MAX_QA_LINES,
  SUGGESTION_CHIPS,
  answerQuestion,
  arrivalGreeting,
  buildAboutAnswer,
  buildAnswer,
  buildBlogAnswer,
  buildContactAnswer,
  buildFallbackAnswer,
  buildGreetingAnswer,
  buildProjectDetailAnswer,
  buildProjectsAnswer,
  buildSkillsAnswer,
  isEmptyQuestion,
  matchQuestion,
  normalizeQuestion,
  type CompanionQaSnapshot,
  type QaProjectSnapshot,
} from "../companion-qa";

const FEATURED_PROJECTS: QaProjectSnapshot[] = [
  {
    slug: "devlog-cms",
    title: "DevLog CMS",
    shortDescription: "a self-built blog engine with an admin panel.",
  },
  {
    slug: "portfolio-v2",
    title: "Portfolio v2",
    shortDescription: "this very site: tanstack start on convex.",
  },
  {
    slug: "pixel-companion-app",
    title: "Pixel Companion",
    shortDescription: "the sprite robot standing on this page.",
  },
];

describe("normalizeQuestion", () => {
  it("lowercases, strips punctuation, collapses whitespace, and trims", () => {
    expect(normalizeQuestion("  WHAT   Projects\tHAS he BUILT?!  ")).toBe(
      "what projects has he built"
    );
  });

  it("turns hyphenated words into separate tokens", () => {
    expect(normalizeQuestion("devlog-cms case-study")).toBe("devlog cms case study");
  });

  it("keeps accented letters inside a token", () => {
    expect(normalizeQuestion("Résumé!")).toBe("résumé");
  });

  it("normalizes punctuation-only input to empty", () => {
    expect(normalizeQuestion("  !!! ??? ")).toBe("");
    expect(isEmptyQuestion("   ")).toBe(true);
    expect(isEmptyQuestion("hello?")).toBe(false);
  });
});

describe("matchQuestion intents", () => {
  it.each([
    ["hello there", "greeting"],
    ["good morning, robot", "greeting"],
    ["hi", "greeting"],
    ["what projects has he built?", "projects"],
    ["show me his projects", "projects"],
    ["any case studies?", "projects"],
    ["what is on the blog?", "blog"],
    ["latest blog posts please", "blog"],
    ["what has he written lately?", "blog"],
    ["what are his skills?", "skills"],
    ["what is his tech stack?", "skills"],
    ["which technologies does he use?", "skills"],
    ["who is he?", "about"],
    ["tell me about ansyar", "about"],
    ["what is his experience?", "about"],
    ["show me his résumé", "about"],
    ["how do i contact him?", "contact"],
    ["what is his email?", "contact"],
    ["is he open to hire?", "contact"],
  ] as const)("matches %j to %s", (text, intent) => {
    expect(matchQuestion(text, FEATURED_PROJECTS).intent).toBe(intent);
  });

  it("matches case- and punctuation-insensitively", () => {
    expect(matchQuestion("  WHAT PROJECTS HAS HE BUILT?!  ", FEATURED_PROJECTS).intent).toBe(
      "projects"
    );
    expect(matchQuestion("BLOG???", FEATURED_PROJECTS).intent).toBe("blog");
  });

  it("yields the fallback intent below threshold", () => {
    const match = matchQuestion("what is the weather today?", FEATURED_PROJECTS);
    expect(match.intent).toBe("fallback");
    expect(FALLBACK_TEXT).toBe(
      "i only know a few tricks: projects, blog, skills, about, contact. try one of those?"
    );
  });

  it("maps empty and punctuation-only input to the fallback intent (defensive; UI guards first)", () => {
    expect(matchQuestion("", FEATURED_PROJECTS).intent).toBe("fallback");
    expect(matchQuestion("   ", FEATURED_PROJECTS).intent).toBe("fallback");
    expect(matchQuestion("!!!", FEATURED_PROJECTS).intent).toBe("fallback");
  });

  it("scores a very long unmatched input the same way, degrading to fallback", () => {
    const long = `quantum flux ${"capacitor ".repeat(50)}discombobulate`;
    expect(matchQuestion(long, FEATURED_PROJECTS).intent).toBe("fallback");
  });

  it("exposes the winning weighted score", () => {
    const match = matchQuestion("what projects has he built?", FEATURED_PROJECTS);
    expect(match.scores.projects).toBeGreaterThan(0);
    expect(match.scores.blog ?? 0).toBeLessThan(match.scores.projects ?? 0);
  });
});

describe("matchQuestion project-detail detection", () => {
  it("matches a featured project by normalized title", () => {
    const match = matchQuestion("tell me about DevLog CMS", FEATURED_PROJECTS);
    expect(match.intent).toBe("project-detail");
    expect(match.project?.slug).toBe("devlog-cms");
  });

  it("matches a featured project by normalized slug form", () => {
    const match = matchQuestion("show me the pixel companion app", FEATURED_PROJECTS);
    expect(match.intent).toBe("project-detail");
    expect(match.project?.slug).toBe("pixel-companion-app");
  });

  it("matches a featured project by a single slug segment (F4)", () => {
    // Title differs from the slug, so only the "devlog" slug segment of
    // "devlog-cms" can match this query.
    const projects: QaProjectSnapshot[] = [
      { slug: "devlog-cms", title: "Dev Log CMS", shortDescription: "a blog engine." },
    ];
    const match = matchQuestion("devlog", projects);
    expect(match.intent).toBe("project-detail");
    expect(match.project?.slug).toBe("devlog-cms");
  });

  it("does not match a slug segment shorter than 4 characters (F4)", () => {
    const projects: QaProjectSnapshot[] = [
      { slug: "devlog-cms", title: "Dev Log CMS", shortDescription: "a blog engine." },
    ];
    const match = matchQuestion("cms", projects);
    expect(match.intent).not.toBe("project-detail");
    expect(match.project).toBeUndefined();
  });

  it("beats the generic projects intent when a project is named (AC-3)", () => {
    const match = matchQuestion("what projects include Portfolio v2?", FEATURED_PROJECTS);
    expect(match.intent).toBe("project-detail");
    expect(match.project?.slug).toBe("portfolio-v2");
    expect(match.scores["project-detail"]).toBeGreaterThan(match.scores.projects ?? 0);
  });

  it("prefers the longest matching title when titles overlap", () => {
    const overlapping: QaProjectSnapshot[] = [
      { slug: "portfolio", title: "Portfolio" },
      { slug: "portfolio-v2", title: "Portfolio v2" },
    ];
    const match = matchQuestion("portfolio v2", overlapping);
    expect(match.intent).toBe("project-detail");
    expect(match.project?.slug).toBe("portfolio-v2");
  });

  it("does not match project-detail without featured projects", () => {
    const match = matchQuestion("tell me about DevLog CMS", []);
    expect(match.intent).toBe("about");
    expect(match.project).toBeUndefined();
  });
});

describe("matchQuestion tie-breaks", () => {
  it("resolves an equal projects/blog score to projects (projects > blog)", () => {
    // "project" (3) vs "blog" (3): equal scores, fixed priority decides.
    const match = matchQuestion("blog project", FEATURED_PROJECTS);
    expect(match.scores.projects).toBe(match.scores.blog);
    expect(match.intent).toBe("projects");
  });

  it("resolves an equal blog/skills score to blog (blog > skills)", () => {
    // "post" (2) vs "skill" (2): equal scores, fixed priority decides.
    const match = matchQuestion("post skill", FEATURED_PROJECTS);
    expect(match.scores.blog).toBe(match.scores.skills);
    expect(match.intent).toBe("blog");
  });

  it("resolves an equal contact/greeting score to contact (contact > greeting)", () => {
    // "email" (3) vs "hello" (3): equal scores, fixed priority decides.
    const match = matchQuestion("hello email", FEATURED_PROJECTS);
    expect(match.scores.contact).toBe(match.scores.greeting);
    expect(match.intent).toBe("contact");
  });

  it("returns projects for the spec edge example 'blog projects'", () => {
    expect(matchQuestion("blog projects", FEATURED_PROJECTS).intent).toBe("projects");
  });
});

// F2: bare short phrases must not substring-match inside ordinary words.
describe("matchQuestion word-boundary matching", () => {
  it.each([["what is this?"], ["what is his favorite color?"]] as const)(
    "falls back for %j instead of matching 'hi' inside another word",
    (text) => {
      const match = matchQuestion(text, FEATURED_PROJECTS);
      expect(match.intent).toBe("fallback");
      expect(match.scores.greeting ?? 0).toBe(0);
    }
  );

  it("does not let 'hi'/'work' inside 'which'/'framework' steal the question", () => {
    const match = matchQuestion("which framework does he use?", FEATURED_PROJECTS);
    expect(match.intent).not.toBe("greeting");
    expect(match.scores.greeting ?? 0).toBe(0);
    // No curated phrase matches as whole words, so the fallback applies.
    expect(match.intent).toBe("fallback");
  });

  it.each([["hi"], ["hi there"], ["hey"]] as const)("still matches %j as a greeting", (text) => {
    expect(matchQuestion(text, FEATURED_PROJECTS).intent).toBe("greeting");
  });
});

describe("SUGGESTION_CHIPS", () => {
  it("has exactly four chips (AC-1 seed)", () => {
    expect(SUGGESTION_CHIPS).toHaveLength(4);
  });

  it.each([
    [SUGGESTION_CHIPS[0], "projects"],
    [SUGGESTION_CHIPS[1], "blog"],
    [SUGGESTION_CHIPS[2], "skills"],
    [SUGGESTION_CHIPS[3], "contact"],
  ] as const)("chip %j submits as a %s question", (chip, intent) => {
    expect(matchQuestion(chip, FEATURED_PROJECTS).intent).toBe(intent);
  });
});

// --- Answer builders (P1.T2) ------------------------------------------------

const MANY_PROJECTS: QaProjectSnapshot[] = [
  { slug: "p1", title: "Project One", shortDescription: "first build." },
  { slug: "p2", title: "Project Two", shortDescription: "second build." },
  { slug: "p3", title: "Project Three", shortDescription: "third build." },
  { slug: "p4", title: "Project Four", shortDescription: "fourth build." },
  { slug: "p5", title: "Project Five", shortDescription: "fifth build." },
];

const FULL_SNAPSHOT: CompanionQaSnapshot = {
  featuredProjects: MANY_PROJECTS,
  recentPosts: [
    { slug: "post-1", title: "Post One" },
    { slug: "post-2", title: "Post Two" },
    { slug: "post-3", title: "Post Three" },
    { slug: "post-4", title: "Post Four" },
    { slug: "post-5", title: "Post Five" },
  ],
  visibleSkills: [
    { name: "TypeScript", category: "frontend" },
    { name: "React", category: "frontend" },
    { name: "Node.js", category: "backend" },
    { name: "Docker", category: "devops" },
    { name: "Git", category: "tools" },
  ],
  profile: {
    fullName: "Muhammad Ansyar Rafi Putra",
    title: "Full-Stack Developer",
    summary: "builds sites and ships servers.",
    email: "hi@ansyar.dev",
    githubUrl: "https://github.com/ansyar",
    linkedinUrl: "https://linkedin.com/in/ansyar",
    websiteUrl: "https://ansyar.dev",
  },
  experiences: [
    { role: "Senior Developer", company: "Acme" },
    { role: "Developer", company: "OldCo" },
  ],
  publicSettings: {
    socialGitHub: "https://github.com/ansyar",
    socialLinkedIn: "https://linkedin.com/in/ansyar",
    socialTwitter: "@ansyardev",
    email: "hi@ansyar.dev",
  },
};

describe("arrivalGreeting (single-sourced in companion-qa; PixelCompanion re-exports it)", () => {
  const atHour = (hour: number) => new Date(2026, 0, 15, hour, 0, 0).getTime();

  it.each([
    [0, "morning, human."],
    [11, "morning, human."],
    [12, "afternoon, human."],
    [16, "afternoon, human."],
    [17, "evening, human."],
    [23, "evening, human."],
  ] as const)("hour %i -> %s", (hour, expected) => {
    expect(arrivalGreeting(atHour(hour))).toBe(expected);
  });

  it("builds a greeting answer reusing the arrival line", () => {
    const answer = buildGreetingAnswer(atHour(9));
    expect(answer.intent).toBe("greeting");
    expect(answer.lines).toEqual(["morning, human."]);
    expect(answer.links).toEqual([]);
  });
});

describe("buildProjectsAnswer", () => {
  it("caps case-study chips at 3 with title labels in list order", () => {
    const answer = buildProjectsAnswer(FULL_SNAPSHOT);
    expect(answer.intent).toBe("projects");
    expect(answer.links).toEqual([
      { label: "Project One", href: "/projects/p1" },
      { label: "Project Two", href: "/projects/p2" },
      { label: "Project Three", href: "/projects/p3" },
    ]);
    expect(answer.lines.length).toBeGreaterThan(0);
    expect(answer.text).toBe(answer.lines.join("\n"));
  });

  it("returns the honest one-liner when no featured projects exist (FR-6)", () => {
    for (const snapshot of [{}, { featuredProjects: [] }] as CompanionQaSnapshot[]) {
      const answer = buildProjectsAnswer(snapshot);
      expect(answer.lines).toEqual(["no featured projects yet. check back soon."]);
      expect(answer.links).toEqual([]);
    }
  });
});

describe("buildProjectDetailAnswer", () => {
  it("summarizes the matched project with a single case-study chip", () => {
    const project = FEATURED_PROJECTS[0];
    const answer = buildProjectDetailAnswer(project);
    expect(answer.intent).toBe("project-detail");
    expect(answer.project).toBe(project);
    expect(answer.links).toEqual([{ label: "DevLog CMS", href: "/projects/devlog-cms" }]);
    expect(answer.lines).toHaveLength(1);
    expect(answer.lines[0]).toContain("a self-built blog engine");
  });

  it("falls back to fullDescription, then to an honest no-summary line", () => {
    const longOnly = buildProjectDetailAnswer({
      slug: "x",
      title: "X Thing",
      fullDescription: "the long story.",
    });
    expect(longOnly.lines[0]).toContain("the long story.");

    const bare = buildProjectDetailAnswer({ slug: "y", title: "Y Thing" });
    expect(bare.lines).toEqual(["Y Thing: no summary filed for Y Thing yet."]);
    expect(bare.links).toEqual([{ label: "Y Thing", href: "/projects/y" }]);
  });

  it("says so plainly when called without a matched project", () => {
    const answer = buildProjectDetailAnswer(undefined);
    expect(answer.intent).toBe("project-detail");
    expect(answer.lines).toEqual(["that build is not in my featured list yet."]);
    expect(answer.links).toEqual([]);
  });
});

describe("buildBlogAnswer", () => {
  it("lists the latest 3 titles with post chips, capped", () => {
    const answer = buildBlogAnswer(FULL_SNAPSHOT);
    expect(answer.intent).toBe("blog");
    expect(answer.links).toEqual([
      { label: "Post One", href: "/blog/post-1" },
      { label: "Post Two", href: "/blog/post-2" },
      { label: "Post Three", href: "/blog/post-3" },
    ]);
    expect(answer.lines.join("\n")).toContain("Post One");
    expect(answer.lines.join("\n")).not.toContain("Post Four");
  });

  it("returns the honest one-liner when no posts exist (FR-6)", () => {
    const answer = buildBlogAnswer({ recentPosts: [] });
    expect(answer.lines).toEqual(["no posts filed yet. the robot is waiting for inspiration."]);
    expect(answer.links).toEqual([]);
  });
});

describe("buildSkillsAnswer", () => {
  it("groups skill names under their categories, one category per line", () => {
    const answer = buildSkillsAnswer({
      visibleSkills: [
        { name: "TypeScript", category: "frontend" },
        { name: "React", category: "frontend" },
        { name: "Node.js", category: "backend" },
      ],
    });
    expect(answer.lines).toEqual(["frontend: TypeScript, React", "backend: Node.js"]);
    expect(answer.links).toEqual([]);
  });

  it("never exceeds 3 lines even with 4 categories, noting the remainder", () => {
    const answer = buildSkillsAnswer(FULL_SNAPSHOT);
    expect(answer.lines).toHaveLength(3);
    expect(answer.lines[2]).toContain("more categories");
  });

  it("returns the honest one-liner when no skills are visible (FR-6)", () => {
    const answer = buildSkillsAnswer({});
    expect(answer.lines).toEqual(["no skill modules loaded yet. check back soon."]);
    expect(answer.links).toEqual([]);
  });
});

describe("buildAboutAnswer", () => {
  it("introduces the human with title, summary, latest gig, and a résumé chip", () => {
    const answer = buildAboutAnswer(FULL_SNAPSHOT);
    expect(answer.intent).toBe("about");
    expect(answer.lines[0]).toContain("Muhammad Ansyar Rafi Putra");
    expect(answer.lines[0]).toContain("Full-Stack Developer");
    expect(answer.lines).toContain("builds sites and ships servers.");
    expect(answer.lines.join("\n")).toContain("Senior Developer");
    expect(answer.lines.join("\n")).toContain("Acme");
    expect(answer.links).toEqual([{ label: "résumé", href: "/about" }]);
  });

  it("still links the résumé with a bare profile (no summary, no experience)", () => {
    const answer = buildAboutAnswer({ profile: { fullName: "Ansyar" }, experiences: [] });
    expect(answer.lines).toEqual(["Ansyar"]);
    expect(answer.links).toEqual([{ label: "résumé", href: "/about" }]);
  });

  it("returns the honest one-liner when there is no profile (FR-6)", () => {
    for (const snapshot of [{}, { profile: null }] as CompanionQaSnapshot[]) {
      const answer = buildAboutAnswer(snapshot);
      expect(answer.lines).toEqual([
        "no profile filed yet. the robot does not know this human that well yet.",
      ]);
      expect(answer.links).toEqual([]);
    }
  });
});

describe("buildContactAnswer", () => {
  it("renders email and socials as chips, capped at 3", () => {
    const answer = buildContactAnswer(FULL_SNAPSHOT);
    expect(answer.intent).toBe("contact");
    expect(answer.links).toEqual([
      { label: "email", href: "mailto:hi@ansyar.dev" },
      { label: "github", href: "https://github.com/ansyar" },
      { label: "linkedin", href: "https://linkedin.com/in/ansyar" },
    ]);
  });

  it("turns a twitter handle setting into a twitter.com link", () => {
    const answer = buildContactAnswer({ publicSettings: { socialTwitter: "@ansyardev" } });
    expect(answer.links).toEqual([{ label: "twitter", href: "https://twitter.com/ansyardev" }]);
  });

  it("ignores non-string setting values", () => {
    const answer = buildContactAnswer({
      publicSettings: { socialGitHub: 42, socialLinkedIn: "https://linkedin.com/in/ansyar" },
    });
    expect(answer.links).toEqual([{ label: "linkedin", href: "https://linkedin.com/in/ansyar" }]);
  });

  it("falls back to profile URLs when settings are absent", () => {
    const answer = buildContactAnswer({
      profile: {
        fullName: "Ansyar",
        email: "hi@ansyar.dev",
        githubUrl: "https://github.com/ansyar",
      },
    });
    expect(answer.links).toEqual([
      { label: "email", href: "mailto:hi@ansyar.dev" },
      { label: "github", href: "https://github.com/ansyar" },
    ]);
  });

  it("returns the honest one-liner when no contact channels exist (FR-6)", () => {
    const answer = buildContactAnswer({ publicSettings: {}, profile: { fullName: "Ansyar" } });
    expect(answer.lines).toEqual(["no contact info filed yet. check back soon."]);
    expect(answer.links).toEqual([]);
  });
});

describe("buildFallbackAnswer / caps invariant", () => {
  it("emits the locked fallback copy and asks for suggestions back", () => {
    const answer = buildFallbackAnswer();
    expect(answer.intent).toBe("fallback");
    expect(answer.lines).toEqual([FALLBACK_TEXT]);
    expect(answer.showSuggestions).toBe(true);
  });

  it("keeps every intent within 3 lines and 3 links on full data", () => {
    const answers = [
      buildProjectsAnswer(FULL_SNAPSHOT),
      buildBlogAnswer(FULL_SNAPSHOT),
      buildSkillsAnswer(FULL_SNAPSHOT),
      buildAboutAnswer(FULL_SNAPSHOT),
      buildContactAnswer(FULL_SNAPSHOT),
      buildProjectDetailAnswer(FEATURED_PROJECTS[0]),
      buildGreetingAnswer(),
      buildFallbackAnswer(),
    ];
    for (const answer of answers) {
      expect(answer.lines.length).toBeLessThanOrEqual(MAX_QA_LINES);
      expect(answer.links.length).toBeLessThanOrEqual(MAX_QA_LINKS);
      expect(answer.lines.length).toBeGreaterThan(0);
    }
  });
});

describe("answerQuestion / buildAnswer integration", () => {
  it("answers a projects question from live snapshots with case-study chips (AC-2 half)", () => {
    const answer = answerQuestion("what projects has he built?", FEATURED_PROJECTS_SNAPSHOT);
    expect(answer.intent).toBe("projects");
    expect(answer.links.map((link) => link.href)).toEqual([
      "/projects/devlog-cms",
      "/projects/portfolio-v2",
      "/projects/pixel-companion-app",
    ]);
  });

  it("answers a named-project question with the drill-down chip (AC-3)", () => {
    const answer = answerQuestion("tell me about DevLog CMS", FEATURED_PROJECTS_SNAPSHOT);
    expect(answer.intent).toBe("project-detail");
    expect(answer.project?.slug).toBe("devlog-cms");
    expect(answer.links).toEqual([{ label: "DevLog CMS", href: "/projects/devlog-cms" }]);
  });

  it("answers an unmatched question with the locked fallback (AC-7 half)", () => {
    const answer = answerQuestion("what is the weather today?", FULL_SNAPSHOT);
    expect(answer.intent).toBe("fallback");
    expect(answer.text).toBe(FALLBACK_TEXT);
    expect(answer.showSuggestions).toBe(true);
  });

  it("dispatches every matched intent through buildAnswer", () => {
    const cases: [string, string][] = [
      ["hello there", "greeting"],
      ["what projects has he built?", "projects"],
      ["tell me about DevLog CMS", "project-detail"],
      ["what is on the blog?", "blog"],
      ["what are his skills?", "skills"],
      ["who is he?", "about"],
      ["how do i contact him?", "contact"],
      ["what is the weather today?", "fallback"],
    ];
    for (const [text, intent] of cases) {
      const answer = buildAnswer(
        matchQuestion(text, FEATURED_PROJECTS),
        FEATURED_PROJECTS_SNAPSHOT,
        {
          now: new Date(2026, 0, 15, 9).getTime(),
        }
      );
      expect(answer.intent).toBe(intent);
    }
  });

  it("degrades to honest one-liners on fully empty snapshots (AC-7 half)", () => {
    const expectations: [string, string][] = [
      ["what projects has he built?", "projects"],
      ["what is on the blog?", "blog"],
      ["what are his skills?", "skills"],
      ["who is he?", "about"],
      ["how do i contact him?", "contact"],
    ];
    for (const [text, intent] of expectations) {
      const answer = answerQuestion(text, {});
      expect(answer.intent).toBe(intent);
      expect(answer.lines).toHaveLength(1);
      expect(answer.links).toEqual([]);
    }
  });
});

const FEATURED_PROJECTS_SNAPSHOT: CompanionQaSnapshot = {
  featuredProjects: FEATURED_PROJECTS,
  recentPosts: FULL_SNAPSHOT.recentPosts,
  visibleSkills: FULL_SNAPSHOT.visibleSkills,
  profile: FULL_SNAPSHOT.profile,
  experiences: FULL_SNAPSHOT.experiences,
  publicSettings: FULL_SNAPSHOT.publicSettings,
};
