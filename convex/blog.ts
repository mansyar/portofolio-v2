import { query, mutation, internalMutation } from "./_generated/server";
import { v } from "convex/values";
import { requireAdmin } from "./lib/auth";
import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";

// Utility to calculate reading time
const calculateReadingTime = (content: string): number => {
  const wordsPerMinute = 200;
  const noHtml = content.replace(/<[^>]*>/g, "");
  const words = noHtml.trim().split(/\s+/).length;
  return Math.ceil(words / wordsPerMinute);
};

// Blog listing window. Nine matches the card grid on the index page, and the
// cap keeps a hand-edited `?pageSize=` from asking for an unbounded read.
const DEFAULT_PAGE_SIZE = 9;
const MAX_PAGE_SIZE = 50;

// The published set is read in batches so a page view never materialises every
// post (and every post body) in one array.
const LISTING_BATCH = 100;

// =============================================================================
// Public Queries
// =============================================================================

/**
 * Public listing for the blog index. Returns one page of published posts plus
 * `hasNext`, computed by a bounded walk: after skipping the offset it collects
 * at most `pageSize + 1` matches and stops at the probe, so no exact total is
 * ever computed over the whole published set. While a text `query` is active
 * the walk instead runs to the end of the published set so the response can
 * carry the exact `totalMatches` across all pages.
 *
 * Category and tag filters resolve their slug to an id and match on that id: a slug
 * that merely appears inside a post's own slug never matches. An unknown slug is an
 * empty result rather than a silent fall-through to every post.
 *
 * `query` is trimmed, lowercased, and split on whitespace; a post matches iff
 * every token is a substring of its title+excerpt+content haystack.
 */
export const listPublished = query({
  args: {
    page: v.optional(v.number()),
    pageSize: v.optional(v.number()),
    categorySlug: v.optional(v.string()),
    tagSlug: v.optional(v.string()),
    query: v.optional(v.string()),
  },
  handler: async (
    ctx,
    args
  ): Promise<{
    posts: Doc<"blogPosts">[];
    hasNext: boolean;
    totalMatches?: number;
  }> => {
    // Floor before clamping: a hand-edited `?page=1.5` must not produce a
    // fractional window or a fractional page number in the control.
    const pageSize = Math.min(
      Math.max(Math.floor(args.pageSize ?? DEFAULT_PAGE_SIZE), 1),
      MAX_PAGE_SIZE
    );
    const page = Math.max(Math.floor(args.page ?? 1), 1);
    const start = (page - 1) * pageSize;
    const empty = { posts: [] as Doc<"blogPosts">[], hasNext: false };

    // A whitespace-only query is no query: the trimmed-empty split yields no
    // tokens, so it takes the exact same path (and response shape) as absent.
    const tokens = (args.query?.trim().toLowerCase() ?? "")
      .split(/\s+/)
      .filter((token) => token.length > 0);
    const hasQuery = tokens.length > 0;

    let category: Doc<"blogCategories"> | null = null;
    if (args.categorySlug !== undefined) {
      const slug = args.categorySlug;
      category = await ctx.db
        .query("blogCategories")
        .withIndex("by_slug", (q) => q.eq("slug", slug))
        .first();
      // An unknown slug must not fall through to the unfiltered listing.
      if (!category) return hasQuery ? { ...empty, totalMatches: 0 } : empty;
    }

    let tag: Doc<"blogTags"> | null = null;
    if (args.tagSlug !== undefined) {
      const slug = args.tagSlug;
      tag = await ctx.db
        .query("blogTags")
        .withIndex("by_slug", (q) => q.eq("slug", slug))
        .first();
      if (!tag) return hasQuery ? { ...empty, totalMatches: 0 } : empty;
    }

    const now = Date.now();
    const posts: Doc<"blogPosts">[] = [];
    // Matches seen so far, in walk order. The first `start` are skipped; the
    // next `pageSize` fill the page; one more proves `hasNext` and stops the walk.
    let seen = 0;
    let hasNext = false;
    let cursor: string | null = null;

    for (;;) {
      // Rebuild the query each round: a paginate call consumes the builder.
      const batch = await ctx.db
        .query("blogPosts")
        .withIndex("by_published")
        .filter((q) => q.eq(q.field("status"), "published"))
        .order("desc")
        .paginate({ numItems: LISTING_BATCH, cursor });

      for (const post of batch.page) {
        // A published post stamped in the future is not visible yet, even if a
        // cron or a manual edit left the status ahead of its timestamp.
        if (post.publishedAt !== undefined && post.publishedAt > now) continue;
        if (category && post.categoryId !== category._id) continue;
        if (tag && !post.tagIds.includes(tag._id)) continue;
        if (hasQuery) {
          // Newline cannot appear inside a token (tokens are whitespace-split),
          // so joining with it keeps a token from matching across field edges.
          const haystack = `${post.title}\n${post.excerpt ?? ""}\n${post.content}`.toLowerCase();
          if (!tokens.every((token) => haystack.includes(token))) continue;
        }

        if (seen >= start && seen < start + pageSize) posts.push(post);
        else if (seen === start + pageSize) hasNext = true;
        seen += 1;
        // With a query the walk must run to the end for an exact total, so the
        // probe only stops it when no count is owed.
        if (hasNext && !hasQuery) break;
      }

      if ((hasNext && !hasQuery) || batch.isDone) break;
      cursor = batch.continueCursor;
    }

    return hasQuery ? { posts, hasNext, totalMatches: seen } : { posts, hasNext };
  },
});

// Public query to list recent published posts (for home page)
export const listRecent = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const limit = args.limit ?? 3;
    const posts = await ctx.db
      .query("blogPosts")
      .filter((q) => q.eq(q.field("status"), "published"))
      .collect();

    return posts.sort((a, b) => (b.publishedAt || 0) - (a.publishedAt || 0)).slice(0, limit);
  },
});

export const bySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    const post = await ctx.db
      .query("blogPosts")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .first();

    if (!post || post.status !== "published") {
      return null;
    }

    return post;
  },
});

export const getCategories = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("blogCategories").withIndex("by_order").collect();
  },
});

export const getTags = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("blogTags").collect();
  },
});

export const getRelated = query({
  args: {
    currentPostId: v.id("blogPosts"),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const limit = args.limit ?? 3;
    const currentPost = await ctx.db.get(args.currentPostId);
    if (!currentPost || !currentPost.categoryId) return [];

    const relatedPosts = await ctx.db
      .query("blogPosts")
      .withIndex("by_category", (q) => q.eq("categoryId", currentPost.categoryId!))
      .filter((q) =>
        q.and(q.eq(q.field("status"), "published"), q.neq(q.field("_id"), args.currentPostId))
      )
      .order("desc")
      .take(limit);

    return relatedPosts;
  },
});

export const getTagsWithCounts = query({
  args: {},
  handler: async (ctx) => {
    const posts = await ctx.db
      .query("blogPosts")
      .filter((q) => q.eq(q.field("status"), "published"))
      .collect();

    const tagCounts = new Map<string, number>();
    posts.forEach((post) => {
      post.tagIds.forEach((tagId) => {
        tagCounts.set(tagId.toString(), (tagCounts.get(tagId.toString()) || 0) + 1);
      });
    });

    const tags = await ctx.db.query("blogTags").collect();
    return tags
      .map((tag) => ({
        ...tag,
        count: tagCounts.get(tag._id.toString()) || 0,
      }))
      .filter((t) => t.count > 0);
  },
});

export const listForRss = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db
      .query("blogPosts")
      .filter((q) => q.eq(q.field("status"), "published"))
      .order("desc")
      .take(50);
  },
});

export const listAll = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return await ctx.db.query("blogPosts").order("desc").collect();
  },
});

export const getAdminPost = query({
  args: { id: v.id("blogPosts") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    return await ctx.db.get(args.id);
  },
});

// =============================================================================
// Admin Mutations
// =============================================================================

export const createCategory = mutation({
  args: {
    name: v.string(),
    slug: v.string(),
    description: v.optional(v.string()),
    displayOrder: v.number(),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const id = await ctx.db.insert("blogCategories", args);
    return id;
  },
});

export const updateCategory = mutation({
  args: {
    id: v.id("blogCategories"),
    name: v.string(),
    slug: v.string(),
    description: v.optional(v.string()),
    displayOrder: v.number(),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const { id, ...data } = args;
    await ctx.db.patch(id, data);
  },
});

export const deleteCategory = mutation({
  args: { id: v.id("blogCategories") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await ctx.db.delete(args.id);
  },
});

export const createPost = mutation({
  args: {
    slug: v.string(),
    title: v.string(),
    excerpt: v.optional(v.string()),
    content: v.string(),
    coverImageUrl: v.optional(v.string()),
    categoryId: v.optional(v.id("blogCategories")),
    tagIds: v.array(v.id("blogTags")),
    status: v.union(v.literal("draft"), v.literal("published")),
    publishedAt: v.optional(v.number()),
    scheduledAt: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const { email } = await requireAdmin(ctx);
    const readingTime = calculateReadingTime(args.content);
    const id = await ctx.db.insert("blogPosts", {
      ...args,
      readingTime,
      updatedAt: Date.now(),
    });

    await ctx.runMutation(internal.activity.log, {
      actorEmail: email,
      action: "create",
      entityType: "blogPost",
      entityId: id,
      entityTitle: args.title,
    });

    return id;
  },
});

export const updatePost = mutation({
  args: {
    id: v.id("blogPosts"),
    slug: v.string(),
    title: v.string(),
    excerpt: v.optional(v.string()),
    content: v.string(),
    coverImageUrl: v.optional(v.string()),
    categoryId: v.optional(v.id("blogCategories")),
    tagIds: v.array(v.id("blogTags")),
    status: v.union(v.literal("draft"), v.literal("published")),
    publishedAt: v.optional(v.number()),
    scheduledAt: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const { email } = await requireAdmin(ctx);
    const { id, ...data } = args;
    const readingTime = calculateReadingTime(data.content);
    await ctx.db.patch(id, {
      ...data,
      readingTime,
      updatedAt: Date.now(),
    });

    await ctx.runMutation(internal.activity.log, {
      actorEmail: email,
      action: "update",
      entityType: "blogPost",
      entityId: id,
      entityTitle: args.title,
    });
  },
});

export const deletePost = mutation({
  args: { id: v.id("blogPosts") },
  handler: async (ctx, args) => {
    const { email } = await requireAdmin(ctx);
    const post = await ctx.db.get(args.id);
    await ctx.db.delete(args.id);

    await ctx.runMutation(internal.activity.log, {
      actorEmail: email,
      action: "delete",
      entityType: "blogPost",
      entityId: args.id,
      entityTitle: post?.title,
    });
  },
});

export const togglePublish = mutation({
  args: { id: v.id("blogPosts") },
  handler: async (ctx, args) => {
    const { email } = await requireAdmin(ctx);
    const post = await ctx.db.get(args.id);
    if (!post) throw new Error("Post not found");

    const newStatus = post.status === "draft" ? "published" : "draft";
    const publishedAt = newStatus === "published" ? Date.now() : post.publishedAt;

    await ctx.db.patch(args.id, {
      status: newStatus,
      publishedAt,
    });

    await ctx.runMutation(internal.activity.log, {
      actorEmail: email,
      action: newStatus === "published" ? "publish" : "unpublish",
      entityType: "blogPost",
      entityId: args.id,
      entityTitle: post.title,
    });
  },
});

export const createTag = mutation({
  args: {
    name: v.string(),
    slug: v.string(),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    return await ctx.db.insert("blogTags", args);
  },
});

export const updateTag = mutation({
  args: {
    id: v.id("blogTags"),
    name: v.string(),
    slug: v.string(),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const { id, ...data } = args;
    await ctx.db.patch(id, data);
  },
});

export const deleteTag = mutation({
  args: { id: v.id("blogTags") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await ctx.db.delete(args.id);
  },
});

export const removePostsBulk = mutation({
  args: { ids: v.array(v.id("blogPosts")) },
  handler: async (ctx, args) => {
    const { email } = await requireAdmin(ctx);
    for (const id of args.ids) {
      const post = await ctx.db.get(id);
      await ctx.db.delete(id);

      await ctx.runMutation(internal.activity.log, {
        actorEmail: email,
        action: "delete",
        entityType: "blogPost",
        entityId: id,
        entityTitle: post?.title,
        metadata: { bulk: true },
      });
    }
  },
});

export const toggleStatusBulk = mutation({
  args: {
    ids: v.array(v.id("blogPosts")),
    status: v.union(v.literal("draft"), v.literal("published")),
  },
  handler: async (ctx, args) => {
    const { email } = await requireAdmin(ctx);
    const publishedAt = args.status === "published" ? Date.now() : undefined;

    for (const id of args.ids) {
      const post = await ctx.db.get(id);
      if (post) {
        await ctx.db.patch(id, {
          status: args.status,
          publishedAt:
            args.status === "published" ? post.publishedAt || publishedAt : post.publishedAt,
        });

        await ctx.runMutation(internal.activity.log, {
          actorEmail: email,
          action: args.status === "published" ? "publish" : "unpublish",
          entityType: "blogPost",
          entityId: id,
          entityTitle: post.title,
          metadata: { bulk: true },
        });
      }
    }
  },
});

export const publishScheduled = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const scheduledPosts = await ctx.db
      .query("blogPosts")
      .filter((q) =>
        q.and(
          q.eq(q.field("status"), "draft"),
          q.neq(q.field("scheduledAt"), undefined),
          q.lte(q.field("scheduledAt"), now)
        )
      )
      .collect();

    for (const post of scheduledPosts) {
      await ctx.db.patch(post._id, {
        status: "published",
        publishedAt: post.scheduledAt || now,
        scheduledAt: undefined,
        updatedAt: now,
      });

      await ctx.runMutation(internal.activity.log, {
        actorEmail: "system@scheduler",
        action: "publish",
        entityType: "blogPost",
        entityId: post._id,
        entityTitle: post.title,
        metadata: { scheduled: true },
      });
    }
  },
});
