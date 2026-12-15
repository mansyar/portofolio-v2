import { NAV_DESTINATIONS } from "../../lib/nav-destinations";
import { matchesEntry, tokenize } from "./matcher";

/**
 * Pure entry model for the command palette: static pages, projects, and
 * blog posts represented uniformly so filtering/grouping stays free of any
 * React or data-fetching concerns. Phase 2 renders these entries and feeds
 * project/post results from the existing Convex queries into the builders.
 */

export type PaletteEntryKind = "page" | "project" | "post";

export interface PaletteEntry {
  id: string;
  kind: PaletteEntryKind;
  title: string;
  /** Route to navigate to when the entry is activated. */
  path: string;
  /** Short description shown beside the title; empty when none exists. */
  excerpt: string;
  keywords: readonly string[];
  /** Lowercased `\n`-joined title/excerpt/keywords, searched by the matcher. */
  haystack: string;
}

/** Minimal project shape the palette needs from `api.projects.listVisible`. */
export interface ProjectEntrySource {
  title: string;
  slug: string;
  shortDescription?: string;
  techStack?: readonly string[];
}

/** Minimal post shape the palette needs from `api.blog.listPublished`. */
export interface PostEntrySource {
  title: string;
  slug: string;
  excerpt?: string;
}

export interface PaletteGroup {
  id: PaletteEntryKind;
  label: string;
  entries: PaletteEntry[];
}

const GROUP_ORDER: readonly { id: PaletteEntryKind; label: string }[] = [
  { id: "page", label: "Pages" },
  { id: "project", label: "Projects" },
  { id: "post", label: "Blog posts" },
];

/** Extra palette-only search terms per static page, keyed by route path. */
const PAGE_KEYWORDS: Record<string, readonly string[]> = {
  "/": ["home", "main", "start", "landing", "index"],
  "/about": ["about", "profile", "bio", "introduction", "who am i"],
  "/resume": ["resume", "cv", "curriculum vitae", "work history", "employment"],
  "/skills": ["skills", "capabilities", "expertise", "technologies", "tech stack"],
  "/projects": ["projects", "work", "portfolio", "builds", "case studies"],
  "/blog": ["blog", "articles", "posts", "writing", "journal"],
  "/uses": ["uses", "tools", "setup", "gear", "equipment", "software"],
  "/contact": ["contact", "email", "message", "reach", "get in touch", "hire"],
};

/**
 * Build the lowercase haystack the matcher searches. Fields are joined with
 * `\n` (as in the server-side blog search) so a token can never match across
 * a field boundary by straddling two concatenated fields.
 */
function buildHaystack(title: string, excerpt: string, keywords: readonly string[]): string {
  return [title, excerpt, ...keywords]
    .filter((part) => part.length > 0)
    .join("\n")
    .toLowerCase();
}

function makeEntry(
  id: string,
  kind: PaletteEntryKind,
  title: string,
  path: string,
  excerpt: string,
  keywords: readonly string[]
): PaletteEntry {
  return {
    id,
    kind,
    title,
    path,
    excerpt,
    keywords,
    haystack: buildHaystack(title, excerpt, keywords),
  };
}

/** Static page entries derived from the shared nav destinations, in nav order. */
export const PAGE_ENTRIES: PaletteEntry[] = NAV_DESTINATIONS.map((destination) =>
  makeEntry(
    `page:${destination.path}`,
    "page",
    destination.name,
    destination.path,
    "",
    PAGE_KEYWORDS[destination.path] ?? []
  )
);

export function projectToEntry(project: ProjectEntrySource): PaletteEntry {
  return makeEntry(
    `project:${project.slug}`,
    "project",
    project.title,
    `/projects/${project.slug}`,
    project.shortDescription ?? "",
    project.techStack ?? []
  );
}

export function postToEntry(post: PostEntrySource): PaletteEntry {
  return makeEntry(
    `post:${post.slug}`,
    "post",
    post.title,
    `/blog/${post.slug}`,
    post.excerpt ?? "",
    []
  );
}

export function buildProjectEntries(projects: readonly ProjectEntrySource[]): PaletteEntry[] {
  return projects.map((project) => projectToEntry(project));
}

export function buildPostEntries(posts: readonly PostEntrySource[]): PaletteEntry[] {
  return posts.map((post) => postToEntry(post));
}

/**
 * Filter entries by a raw query. An empty or whitespace-only query lists
 * only the static pages (the palette's resting state); otherwise an entry
 * matches when every query token appears in its haystack.
 */
export function filterEntries(entries: readonly PaletteEntry[], query: string): PaletteEntry[] {
  const tokens = tokenize(query);
  if (tokens.length === 0) {
    return entries.filter((entry) => entry.kind === "page");
  }
  return entries.filter((entry) => matchesEntry(tokens, entry.haystack));
}

/**
 * Group entries under Pages / Projects / Blog posts headings, in that
 * order, omitting empty groups. Entries keep their input order within a
 * group, and identically titled entries of different kinds stay in their
 * own groups.
 */
export function groupEntries(entries: readonly PaletteEntry[]): PaletteGroup[] {
  return GROUP_ORDER.map((group) => ({
    id: group.id,
    label: group.label,
    entries: entries.filter((entry) => entry.kind === group.id),
  })).filter((group) => group.entries.length > 0);
}
