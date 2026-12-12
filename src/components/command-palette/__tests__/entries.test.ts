import { describe, expect, it } from "vitest";
import { NAV_DESTINATIONS } from "../../../lib/nav-destinations";
import {
  buildPostEntries,
  buildProjectEntries,
  filterEntries,
  groupEntries,
  PAGE_ENTRIES,
  postToEntry,
  projectToEntry,
  type PaletteEntry,
} from "../entries";

const projects = [
  {
    title: "Portfolio Website",
    slug: "portfolio-website",
    shortDescription: "This very site, built with TanStack Start",
    techStack: ["TanStack Start", "Convex", "Tailwind CSS"],
  },
  {
    title: "Game Engine",
    slug: "game-engine",
    shortDescription: "A tiny TypeScript engine",
    techStack: ["TypeScript"],
  },
];

const posts = [
  {
    title: "Hello Convex",
    slug: "hello-convex",
    excerpt: "Realtime data without the plumbing",
  },
  {
    title: "Portfolio Website",
    slug: "about-this-site",
    excerpt: "How this site is built",
  },
];

const projectEntries = buildProjectEntries(projects);
const postEntries = buildPostEntries(posts);
const allEntries: PaletteEntry[] = [...PAGE_ENTRIES, ...projectEntries, ...postEntries];

function ids(entries: readonly PaletteEntry[]): string[] {
  return entries.map((entry) => entry.id);
}

describe("PAGE_ENTRIES", () => {
  it("contains the seven static pages in nav order", () => {
    expect(PAGE_ENTRIES).toHaveLength(7);
    expect(PAGE_ENTRIES.map((entry) => ({ title: entry.title, path: entry.path }))).toEqual(
      NAV_DESTINATIONS.map((destination) => ({
        title: destination.name,
        path: destination.path,
      }))
    );
  });

  it("marks every entry as a page with a unique id", () => {
    expect(PAGE_ENTRIES.every((entry) => entry.kind === "page")).toBe(true);
    expect(new Set(ids(PAGE_ENTRIES)).size).toBe(PAGE_ENTRIES.length);
  });

  it("gives every page palette keywords", () => {
    expect(PAGE_ENTRIES.every((entry) => entry.keywords.length > 0)).toBe(true);
    const contact = PAGE_ENTRIES.find((entry) => entry.path === "/contact");
    expect(contact?.keywords).toContain("email");
    const uses = PAGE_ENTRIES.find((entry) => entry.path === "/uses");
    expect(uses?.keywords).toContain("tools");
  });
});

describe("project/post entry builders", () => {
  it("maps a project to its detail route, excerpt, and tech keywords", () => {
    const entry = projectToEntry(projects[0]);
    expect(entry.kind).toBe("project");
    expect(entry.id).toBe("project:portfolio-website");
    expect(entry.path).toBe("/projects/portfolio-website");
    expect(entry.excerpt).toBe("This very site, built with TanStack Start");
    expect(entry.keywords).toEqual(["TanStack Start", "Convex", "Tailwind CSS"]);
    expect(entry.haystack).toContain("portfolio website");
    expect(entry.haystack).toContain("tanstack start");
    expect(entry.haystack).toContain("convex");
  });

  it("defaults a missing project excerpt and tech stack to empty", () => {
    const entry = projectToEntry({ title: "Bare", slug: "bare" });
    expect(entry.excerpt).toBe("");
    expect(entry.keywords).toEqual([]);
    expect(entry.haystack).toBe("bare");
  });

  it("maps a post to its detail route and excerpt", () => {
    const entry = postToEntry(posts[0]);
    expect(entry.kind).toBe("post");
    expect(entry.id).toBe("post:hello-convex");
    expect(entry.path).toBe("/blog/hello-convex");
    expect(entry.excerpt).toBe("Realtime data without the plumbing");
    expect(entry.haystack).toContain("hello convex");
    expect(entry.haystack).toContain("realtime data");
  });

  it("defaults a missing post excerpt to empty", () => {
    const entry = postToEntry({ title: "Bare Post", slug: "bare-post" });
    expect(entry.excerpt).toBe("");
    expect(entry.haystack).toBe("bare post");
  });

  it("builds entry lists preserving source order", () => {
    expect(ids(projectEntries)).toEqual(["project:portfolio-website", "project:game-engine"]);
    expect(ids(postEntries)).toEqual(["post:hello-convex", "post:about-this-site"]);
  });
});

describe("filterEntries", () => {
  it("lists only pages for an empty query", () => {
    const result = filterEntries(allEntries, "");
    expect(ids(result)).toEqual(ids(PAGE_ENTRIES));
    expect(result.every((entry) => entry.kind === "page")).toBe(true);
  });

  it("lists only pages for a whitespace-only query", () => {
    const result = filterEntries(allEntries, "  \t\n ");
    expect(ids(result)).toEqual(ids(PAGE_ENTRIES));
  });

  it("matches every token across title, excerpt, and keywords (AND)", () => {
    expect(ids(filterEntries(allEntries, "portfolio convex"))).toEqual([
      "project:portfolio-website",
    ]);
    expect(ids(filterEntries(allEntries, "portfolio vite"))).toEqual([]);
  });

  it("is independent of token order", () => {
    expect(ids(filterEntries(allEntries, "convex portfolio"))).toEqual(
      ids(filterEntries(allEntries, "portfolio convex"))
    );
  });

  it("is case-insensitive", () => {
    expect(ids(filterEntries(allEntries, "PORTFOLIO Convex"))).toEqual([
      "project:portfolio-website",
    ]);
  });

  it("treats repeated tokens and extra whitespace like the trimmed query", () => {
    expect(ids(filterEntries(allEntries, "  portfolio   portfolio\tconvex "))).toEqual(
      ids(filterEntries(allEntries, "portfolio convex"))
    );
  });

  it("matches page keywords, including multi-token keyword queries", () => {
    expect(ids(filterEntries(allEntries, "email"))).toEqual(["page:/contact"]);
    expect(ids(filterEntries(allEntries, "contact email"))).toEqual(["page:/contact"]);
    expect(ids(filterEntries(allEntries, "journal"))).toEqual(["page:/blog"]);
  });

  it("matches posts by title and excerpt", () => {
    expect(ids(filterEntries(allEntries, "realtime plumbing"))).toEqual(["post:hello-convex"]);
  });

  it("returns no entries when nothing matches", () => {
    expect(filterEntries(allEntries, "zzzznope")).toEqual([]);
  });
});

describe("groupEntries", () => {
  it("groups under Pages, Projects, and Blog posts in order", () => {
    const groups = groupEntries([...postEntries, ...projectEntries, ...PAGE_ENTRIES]);
    expect(groups.map((group) => group.label)).toEqual(["Pages", "Projects", "Blog posts"]);
    expect(groups.map((group) => group.id)).toEqual(["page", "project", "post"]);
    expect(groups[0].entries).toHaveLength(7);
    expect(groups[1].entries).toHaveLength(2);
    expect(groups[2].entries).toHaveLength(2);
  });

  it("omits empty groups", () => {
    const groups = groupEntries(postEntries);
    expect(groups).toHaveLength(1);
    expect(groups[0].label).toBe("Blog posts");
  });

  it("returns no groups for no entries", () => {
    expect(groupEntries([])).toEqual([]);
  });

  it("keeps identically titled entries in their own groups", () => {
    const groups = groupEntries(allEntries);
    const projectGroup = groups.find((group) => group.id === "project");
    const postGroup = groups.find((group) => group.id === "post");
    const project = projectGroup?.entries.find((entry) => entry.title === "Portfolio Website");
    const post = postGroup?.entries.find((entry) => entry.title === "Portfolio Website");
    expect(project?.path).toBe("/projects/portfolio-website");
    expect(post?.path).toBe("/blog/about-this-site");
    expect(project?.id).not.toBe(post?.id);
  });

  it("shows only the Pages group for the empty-query resting state", () => {
    const groups = groupEntries(filterEntries(allEntries, "   "));
    expect(groups).toHaveLength(1);
    expect(groups[0].label).toBe("Pages");
    expect(groups[0].entries).toHaveLength(7);
  });
});
