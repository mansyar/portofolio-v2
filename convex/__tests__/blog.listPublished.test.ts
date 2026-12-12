// @vitest-environment edge-runtime
import { describe, expect, it } from "vitest";
import { convexTest } from "convex-test";
import { api } from "../_generated/api";
import schema from "../schema";

// `convex-test` loads a function's module out of this map, so every Convex
// module has to be listed. The `_generated` directory is what lets the library
// work out the module root; the test files are excluded so they are not
// mistaken for Convex modules.
const modules = import.meta.glob(["../**/*.ts", "!../__tests__/**"]);

const BASE_TIME = 1_700_000_000_000;

type PostFixture = {
  slug: string;
  title?: string;
  excerpt?: string;
  content?: string;
  status: "draft" | "published";
  publishedAt?: number;
  categorySlug?: string;
  tagSlugs?: string[];
};

/** Seeds categories, tags, and posts. Returns nothing: `t.run` values must be
 * Convex-serialisable, and no assertion needs the generated ids. */
async function seed(t: ReturnType<typeof convexTest>, posts: PostFixture[]): Promise<void> {
  await t.run(async (ctx) => {
    const categoryIds = new Map<string, Awaited<ReturnType<typeof ctx.db.insert>>>();

    for (const post of posts) {
      if (post.categorySlug && !categoryIds.has(post.categorySlug)) {
        const id = await ctx.db.insert("blogCategories", {
          name: post.categorySlug,
          slug: post.categorySlug,
          displayOrder: categoryIds.size,
        });
        categoryIds.set(post.categorySlug, id);
      }
    }

    const tagIds = new Map<string, Awaited<ReturnType<typeof ctx.db.insert>>>();
    for (const post of posts) {
      for (const slug of post.tagSlugs ?? []) {
        if (tagIds.has(slug)) continue;
        const id = await ctx.db.insert("blogTags", { name: slug, slug });
        tagIds.set(slug, id);
      }
    }

    for (const post of posts) {
      await ctx.db.insert("blogPosts", {
        slug: post.slug,
        title: post.title ?? post.slug,
        excerpt: post.excerpt,
        content: post.content ?? "body",
        status: post.status,
        tagIds: (post.tagSlugs ?? []).map((slug) => {
          const id = tagIds.get(slug);
          if (id === undefined) throw new Error(`seed: unknown tag ${slug}`);
          return id;
        }),
        categoryId: post.categorySlug ? categoryIds.get(post.categorySlug) : undefined,
        publishedAt: post.publishedAt,
      });
    }
  });
}

describe("blog.listPublished", () => {
  it("returns one page of published posts ordered newest first with hasNext", async () => {
    const t = convexTest(schema, modules);
    await seed(
      t,
      Array.from({ length: 12 }, (_, index) => ({
        slug: `post-${index + 1}`,
        status: "published" as const,
        publishedAt: BASE_TIME + index * 1000,
      }))
    );
    await seed(t, [{ slug: "unpublished", status: "draft" }]);

    const first = await t.query(api.blog.listPublished, { page: 1, pageSize: 5 });
    expect(first.posts.map((post) => post.slug)).toEqual([
      "post-12",
      "post-11",
      "post-10",
      "post-9",
      "post-8",
    ]);
    expect(first.hasNext).toBe(true);
    expect(first).not.toHaveProperty("total");
    expect(first).not.toHaveProperty("totalPages");

    const last = await t.query(api.blog.listPublished, { page: 3, pageSize: 5 });
    expect(last.posts.map((post) => post.slug)).toEqual(["post-2", "post-1"]);
    // Partial final page: the +1 probe finds nothing more.
    expect(last.hasNext).toBe(false);
  });

  it("reports hasNext false on an exact-multiple final page", async () => {
    const t = convexTest(schema, modules);
    await seed(
      t,
      Array.from({ length: 10 }, (_, index) => ({
        slug: `post-${index + 1}`,
        status: "published" as const,
        publishedAt: BASE_TIME + index * 1000,
      }))
    );

    const first = await t.query(api.blog.listPublished, { page: 1, pageSize: 5 });
    expect(first.hasNext).toBe(true);

    const last = await t.query(api.blog.listPublished, { page: 2, pageSize: 5 });
    expect(last.posts.map((post) => post.slug)).toEqual([
      "post-5",
      "post-4",
      "post-3",
      "post-2",
      "post-1",
    ]);
    expect(last.hasNext).toBe(false);
  });

  it("probes hasNext against the filtered set, not the whole published set", async () => {
    const t = convexTest(schema, modules);
    await seed(t, [
      ...Array.from({ length: 6 }, (_, index) => ({
        slug: `tagged-${index + 1}`,
        status: "published" as const,
        publishedAt: BASE_TIME + index * 1000,
        tagSlugs: ["react"],
      })),
      ...Array.from({ length: 6 }, (_, index) => ({
        slug: `untagged-${index + 1}`,
        status: "published" as const,
        publishedAt: BASE_TIME + 10_000 + index * 1000,
      })),
    ]);

    // Six tagged posts: page 1 of 5 has a sixth tagged post behind it.
    const first = await t.query(api.blog.listPublished, { page: 1, pageSize: 5, tagSlug: "react" });
    expect(first.posts).toHaveLength(5);
    expect(first.hasNext).toBe(true);

    // The second tagged page holds exactly the one remaining tagged post.
    const last = await t.query(api.blog.listPublished, { page: 2, pageSize: 5, tagSlug: "react" });
    expect(last.posts.map((post) => post.slug)).toEqual(["tagged-1"]);
    expect(last.hasNext).toBe(false);

    // A filtered set whose size is an exact multiple of the page size ends cleanly,
    // even though unfiltered posts remain beyond it.
    const exact = await t.query(api.blog.listPublished, {
      page: 2,
      pageSize: 3,
      tagSlug: "react",
    });
    expect(exact.posts.map((post) => post.slug)).toEqual(["tagged-3", "tagged-2", "tagged-1"]);
    expect(exact.hasNext).toBe(false);
  });

  it("filters by tag membership, not by slug text", async () => {
    const t = convexTest(schema, modules);
    await seed(t, [
      // Tagged, but its slug says nothing about the tag.
      { slug: "shipping-fast", status: "published", publishedAt: BASE_TIME, tagSlugs: ["react"] },
      // Untagged, but its slug contains the tag's text.
      { slug: "reactive-ui", status: "published", publishedAt: BASE_TIME + 1000 },
      {
        slug: "docker-notes",
        status: "published",
        publishedAt: BASE_TIME + 2000,
        tagSlugs: ["docker"],
      },
    ]);

    const result = await t.query(api.blog.listPublished, { tagSlug: "react" });

    expect(result.posts.map((post) => post.slug)).toEqual(["shipping-fast"]);
    expect(result.hasNext).toBe(false);
  });

  it("filters by category id, not by slug text", async () => {
    const t = convexTest(schema, modules);
    await seed(t, [
      // Carries the devops category although its slug never mentions devops.
      {
        slug: "shipping-fast",
        status: "published",
        publishedAt: BASE_TIME,
        categorySlug: "devops",
      },
      // Its slug contains "devops" but it belongs to another category.
      {
        slug: "devops-notes",
        status: "published",
        publishedAt: BASE_TIME + 1000,
        categorySlug: "writing",
      },
    ]);

    const result = await t.query(api.blog.listPublished, { categorySlug: "devops" });

    expect(result.posts.map((post) => post.slug)).toEqual(["shipping-fast"]);
    expect(result.hasNext).toBe(false);
  });

  it("returns an empty page for an unknown category or tag slug", async () => {
    const t = convexTest(schema, modules);
    await seed(t, [{ slug: "post-1", status: "published", publishedAt: BASE_TIME }]);

    const unknownCategory = await t.query(api.blog.listPublished, { categorySlug: "nope" });
    expect(unknownCategory).toEqual({ posts: [], hasNext: false });

    const unknownTag = await t.query(api.blog.listPublished, { tagSlug: "nope" });
    expect(unknownTag).toEqual({ posts: [], hasNext: false });
  });

  it("returns an empty page past the end with hasNext false", async () => {
    const t = convexTest(schema, modules);
    await seed(t, [
      { slug: "post-1", status: "published", publishedAt: BASE_TIME },
      { slug: "post-2", status: "published", publishedAt: BASE_TIME + 1000 },
    ]);

    const result = await t.query(api.blog.listPublished, { page: 99, pageSize: 5 });

    expect(result.posts).toEqual([]);
    expect(result.hasNext).toBe(false);
  });

  it("floors a fractional page and page size instead of slicing between posts", async () => {
    const t = convexTest(schema, modules);
    await seed(
      t,
      Array.from({ length: 8 }, (_, index) => ({
        slug: `post-${index + 1}`,
        status: "published" as const,
        publishedAt: BASE_TIME + index * 1000,
      }))
    );

    const result = await t.query(api.blog.listPublished, { page: 1.5, pageSize: 3.7 });

    // Floored to page 1, size 3: the three newest posts, with a fourth behind them.
    expect(result.posts.map((post) => post.slug)).toEqual(["post-8", "post-7", "post-6"]);
    expect(result.hasNext).toBe(true);
  });

  it("excludes drafts and published posts dated in the future", async () => {
    const t = convexTest(schema, modules);
    await seed(t, [
      { slug: "live", status: "published", publishedAt: BASE_TIME },
      { slug: "draft", status: "draft" },
      {
        slug: "scheduled",
        status: "published",
        publishedAt: Date.now() + 60 * 60 * 1000,
      },
    ]);

    const result = await t.query(api.blog.listPublished, { pageSize: 10 });

    expect(result.posts.map((post) => post.slug)).toEqual(["live"]);
    expect(result.hasNext).toBe(false);
  });

  it("matches a term that appears only in the post body", async () => {
    const t = convexTest(schema, modules);
    await seed(t, [
      {
        slug: "body-match",
        title: "Weekly notes",
        excerpt: "miscellaneous",
        content: "a deep dive into convex deployment steps",
        status: "published",
        publishedAt: BASE_TIME,
      },
      {
        slug: "no-match",
        title: "Other notes",
        excerpt: "miscellaneous",
        content: "gardening thoughts for spring",
        status: "published",
        publishedAt: BASE_TIME + 1000,
      },
    ]);

    const result = await t.query(api.blog.listPublished, { query: "convex" });

    expect(result.posts.map((post) => post.slug)).toEqual(["body-match"]);
    expect(result.hasNext).toBe(false);
    expect(result.totalMatches).toBe(1);

    // Repeated tokens behave as the single-token match.
    const repeated = await t.query(api.blog.listPublished, { query: "convex convex" });
    expect(repeated.posts.map((post) => post.slug)).toEqual(["body-match"]);
    expect(repeated.totalMatches).toBe(1);
  });

  it("matches a term that appears only in the excerpt", async () => {
    const t = convexTest(schema, modules);
    await seed(t, [
      {
        slug: "excerpt-match",
        title: "Weekend baking",
        excerpt: "all about sourdough starters",
        content: "plain body text",
        status: "published",
        publishedAt: BASE_TIME,
      },
      {
        slug: "no-match",
        title: "Weekend walks",
        excerpt: "trails and hills",
        content: "plain body text",
        status: "published",
        publishedAt: BASE_TIME + 1000,
      },
    ]);

    const result = await t.query(api.blog.listPublished, { query: "sourdough" });

    expect(result.posts.map((post) => post.slug)).toEqual(["excerpt-match"]);
    expect(result.hasNext).toBe(false);
    expect(result.totalMatches).toBe(1);
  });

  it("requires every token, case-insensitively, across title, excerpt, and content", async () => {
    const t = convexTest(schema, modules);
    await seed(t, [
      {
        slug: "both-in-title-and-body",
        title: "Convex guide",
        content: "how to deploy a self hosted backend",
        status: "published",
        publishedAt: BASE_TIME,
      },
      {
        // `deploy` only in the excerpt: tokens may be satisfied by different fields.
        slug: "across-title-and-excerpt",
        title: "convex deep dive",
        excerpt: "notes on deploy pipelines",
        content: "unrelated body",
        status: "published",
        publishedAt: BASE_TIME + 1000,
      },
      {
        slug: "only-convex",
        title: "convex only",
        content: "nothing else relevant",
        status: "published",
        publishedAt: BASE_TIME + 2000,
      },
      {
        slug: "only-deploy",
        title: "shipping day",
        content: "time to deploy the site",
        status: "published",
        publishedAt: BASE_TIME + 3000,
      },
    ]);

    const result = await t.query(api.blog.listPublished, { query: "CONVEX deploy" });

    expect(result.posts.map((post) => post.slug)).toEqual([
      "across-title-and-excerpt",
      "both-in-title-and-body",
    ]);
    expect(result.hasNext).toBe(false);
    expect(result.totalMatches).toBe(2);
  });

  it("does not match a token split across field boundaries", async () => {
    const t = convexTest(schema, modules);
    await seed(t, [
      {
        // `con` ends the title and `vex` starts the body: joining the fields
        // without a separator would fabricate a `convex` match here.
        slug: "split-across-fields",
        title: "con",
        content: "vex deployment notes",
        status: "published",
        publishedAt: BASE_TIME,
      },
      {
        slug: "real-match",
        title: "Backend notes",
        content: "running convex locally",
        status: "published",
        publishedAt: BASE_TIME + 1000,
      },
    ]);

    const result = await t.query(api.blog.listPublished, { query: "convex" });

    expect(result.posts.map((post) => post.slug)).toEqual(["real-match"]);
    expect(result.totalMatches).toBe(1);
  });

  it("excludes drafts and future-dated posts under a query", async () => {
    const t = convexTest(schema, modules);
    await seed(t, [
      {
        slug: "live-match",
        title: "convex notes",
        content: "body",
        status: "published",
        publishedAt: BASE_TIME,
      },
      {
        slug: "draft-match",
        title: "convex",
        content: "convex body",
        status: "draft",
      },
      {
        slug: "future-match",
        title: "convex",
        content: "convex body",
        status: "published",
        publishedAt: Date.now() + 60 * 60 * 1000,
      },
    ]);

    const result = await t.query(api.blog.listPublished, { query: "convex" });

    expect(result.posts.map((post) => post.slug)).toEqual(["live-match"]);
    expect(result.hasNext).toBe(false);
    expect(result.totalMatches).toBe(1);
  });

  it("reports an exact totalMatches across pages, including beyond the end", async () => {
    const t = convexTest(schema, modules);
    await seed(
      t,
      Array.from({ length: 7 }, (_, index) => ({
        slug: `match-${index + 1}`,
        title: "Notes",
        content: "all about convex",
        status: "published" as const,
        publishedAt: BASE_TIME + index * 1000,
      }))
    );
    await seed(t, [
      {
        slug: "non-match",
        title: "Other",
        content: "gardening",
        status: "published",
        publishedAt: BASE_TIME + 10_000,
      },
    ]);

    const first = await t.query(api.blog.listPublished, { query: "convex", page: 1, pageSize: 3 });
    expect(first.posts.map((post) => post.slug)).toEqual(["match-7", "match-6", "match-5"]);
    expect(first.hasNext).toBe(true);
    expect(first.totalMatches).toBe(7);

    const second = await t.query(api.blog.listPublished, {
      query: "convex",
      page: 2,
      pageSize: 3,
    });
    expect(second.posts.map((post) => post.slug)).toEqual(["match-4", "match-3", "match-2"]);
    expect(second.hasNext).toBe(true);
    expect(second.totalMatches).toBe(7);

    const third = await t.query(api.blog.listPublished, { query: "convex", page: 3, pageSize: 3 });
    expect(third.posts.map((post) => post.slug)).toEqual(["match-1"]);
    expect(third.hasNext).toBe(false);
    expect(third.totalMatches).toBe(7);

    const beyond = await t.query(api.blog.listPublished, {
      query: "convex",
      page: 4,
      pageSize: 3,
    });
    expect(beyond.posts).toEqual([]);
    expect(beyond.hasNext).toBe(false);
    expect(beyond.totalMatches).toBe(7);
  });

  it("composes a query with category and tag filters", async () => {
    const t = convexTest(schema, modules);
    await seed(t, [
      {
        slug: "devops-convex",
        title: "convex deploy pipeline",
        content: "body",
        status: "published",
        publishedAt: BASE_TIME,
        categorySlug: "devops",
        tagSlugs: ["react"],
      },
      {
        slug: "writing-convex",
        title: "convex essay",
        content: "body",
        status: "published",
        publishedAt: BASE_TIME + 1000,
        categorySlug: "writing",
        tagSlugs: ["docker"],
      },
    ]);

    const byCategory = await t.query(api.blog.listPublished, {
      query: "convex",
      categorySlug: "devops",
    });
    expect(byCategory.posts.map((post) => post.slug)).toEqual(["devops-convex"]);
    expect(byCategory.totalMatches).toBe(1);

    const byTag = await t.query(api.blog.listPublished, { query: "convex", tagSlug: "docker" });
    expect(byTag.posts.map((post) => post.slug)).toEqual(["writing-convex"]);
    expect(byTag.totalMatches).toBe(1);
  });

  it("returns empty with totalMatches 0 for an unknown category or tag slug under a query", async () => {
    const t = convexTest(schema, modules);
    await seed(t, [
      {
        slug: "post-1",
        title: "convex notes",
        content: "body",
        status: "published",
        publishedAt: BASE_TIME,
      },
    ]);

    const unknownCategory = await t.query(api.blog.listPublished, {
      query: "convex",
      categorySlug: "nope",
    });
    expect(unknownCategory).toEqual({ posts: [], hasNext: false, totalMatches: 0 });

    const unknownTag = await t.query(api.blog.listPublished, {
      query: "convex",
      tagSlug: "nope",
    });
    expect(unknownTag).toEqual({ posts: [], hasNext: false, totalMatches: 0 });
  });

  it("treats a whitespace-only query exactly as no query", async () => {
    const t = convexTest(schema, modules);
    await seed(t, [
      { slug: "post-1", status: "published", publishedAt: BASE_TIME },
      { slug: "post-2", status: "published", publishedAt: BASE_TIME + 1000 },
    ]);

    const noQuery = await t.query(api.blog.listPublished, {});
    expect(noQuery).not.toHaveProperty("totalMatches");

    for (const query of ["", "   ", " \t\n "]) {
      const result = await t.query(api.blog.listPublished, { query });
      expect(result.posts.map((post) => post.slug)).toEqual(noQuery.posts.map((post) => post.slug));
      expect(result.hasNext).toBe(noQuery.hasNext);
      expect(result).not.toHaveProperty("totalMatches");
    }
  });

  it("does not match a token that appears only in a tag name", async () => {
    const t = convexTest(schema, modules);
    await seed(t, [
      {
        slug: "tagged-only",
        title: "Weekly notes",
        excerpt: "miscellaneous",
        content: "gardening thoughts for spring",
        status: "published",
        publishedAt: BASE_TIME,
        tagSlugs: ["convex"],
      },
    ]);

    const result = await t.query(api.blog.listPublished, { query: "convex" });

    expect(result).toEqual({ posts: [], hasNext: false, totalMatches: 0 });
  });

  it("returns empty with totalMatches 0 for a very long token, without throwing", async () => {
    const t = convexTest(schema, modules);
    await seed(t, [
      {
        slug: "post-1",
        title: "Weekly notes",
        content: "gardening thoughts for spring",
        status: "published",
        publishedAt: BASE_TIME,
      },
    ]);

    const result = await t.query(api.blog.listPublished, { query: "x".repeat(10000) });

    expect(result).toEqual({ posts: [], hasNext: false, totalMatches: 0 });
  });
});
