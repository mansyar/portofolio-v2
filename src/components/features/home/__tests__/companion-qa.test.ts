import { describe, expect, it } from "vitest";
import {
  FALLBACK_TEXT,
  SUGGESTION_CHIPS,
  isEmptyQuestion,
  matchQuestion,
  normalizeQuestion,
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
